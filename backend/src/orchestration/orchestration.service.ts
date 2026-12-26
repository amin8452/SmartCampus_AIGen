import { eligibility } from '../admissions/eligibility.js';
import { isProfileStatement, orientationFactsFromText, orientationFollowup, orientationPromptField, orientationRecap, selfIntroductionName } from './orientation-context.js';
import {
  ConversationStateStore,
  buildAntiRepeatFallback,
  extractSchoolScope,
  extractLevelHint,
  isStudyContinuationRequest,
  isShortDomainValue,
  isShortLevelValue,
  isShortSchoolSelection,
  normalizeTypos,
  type ConversationState,
} from './conversation-state.js';
import { Injectable, Logger } from '@nestjs/common';
import { requiresDocumentaryEvidence } from './relevance.js';
import { GUARD_REFUSAL, unsafeText } from './guardrails.js';
import { runReadAgent, type DecisionInput } from './agent-loop.js';
import {
  cataloguePlan,
  answerCatalogue,
  orientationLevelAllowed,
  documentaryRequest,
  requiresDocumentarySupplement,
  extractPendingSubject,
  academicYearOf,
} from './catalogue-agent.js';
import type { CataloguePlan } from './catalogue-agent.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AiService,
  type AiChatRequest,
  type AiChatResponse,
} from '../ai/ai.service.js';

const normalized = (s: string) =>
  s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const tokens = (s: string) =>
  new Set(
    normalized(s)
      .split(/[^\p{L}\p{N}]+/u)
      .filter(
        (x) =>
          (x.length >= 4 || ['bac', 'ia', 'iot', 'web', 'data'].includes(x)) &&
          !['pour', 'avec', 'dans', 'apres', 'faire', 'etre', 'avoir'].includes(
            x,
          ),
      ),
  );
export type OrientationProfile = {
  diplome?: string;
  niveau?: string;
  domaine?: string;
  objectifs?: string;
};

const orientationQuestion = (profile: OrientationProfile, greeting = false) => {
  const missing = (['diplome', 'niveau', 'domaine', 'objectifs'] as const)
    .filter((key) => !profile[key]?.trim());
  const labels: Record<(typeof missing)[number], string> = {
    diplome: 'votre diplôme actuel',
    niveau: 'votre niveau d’études',
    domaine: 'le domaine qui vous intéresse',
    objectifs: 'le métier ou l’objectif que vous visez',
  };
  if (missing.length === 1) {
    const question: Record<(typeof missing)[number], string> = {
      diplome: 'Quel diplôme avez-vous obtenu ?',
      niveau: 'À quel niveau d’études êtes-vous ?',
      domaine: 'Quel domaine vous attire ?',
      objectifs: 'Quel métier aimeriez-vous exercer ?',
    };
    const note = profile.domaine ? `J’ai noté votre intérêt pour ${profile.domaine}. ` : '';
    return `${greeting ? 'Bonjour ! ' : note}${question[missing[0]]}`;
  }
  const requested = missing.map((key) => labels[key]);
  const joined = requested.length === 2
    ? `${requested[0]} et ${requested[1]}`
    : `${requested.slice(0, -1).join(', ')} et ${requested.at(-1)}`;
  const opening = greeting
    ? 'Bonjour ! Pour vous proposer des filières adaptées, '
    : 'Pour compléter votre profil et vous proposer des filières adaptées, ';
  return `${opening}pouvez-vous m’indiquer ${joined} ? Vous pouvez répondre librement en un seul message.`;
};

@Injectable()
export class OrchestrationService {
  private readonly logger = new Logger(OrchestrationService.name);
  private readonly stateStore = new ConversationStateStore();
  constructor(
    private readonly db: PrismaService,
    private readonly ai: AiService,
  ) {}
  config() {
    const permitted = [
      'rag',
      'catalogue',
      'orientation',
      'preinscription',
      'reservation',
      'equivalence',
      'interview',
    ];
    const requested = (process.env.AGENT_TOOLS ?? permitted.join(','))
      .split(',')
      .map((x) => x.trim());
    const sources = (process.env.AGENT_SOURCES ?? 'documents,catalogue')
      .split(',')
      .map((x) => x.trim())
      .filter((x) => ['documents', 'catalogue'].includes(x));
    return {
      tools: permitted.filter(
        (x) =>
          requested.includes(x) &&
          (x !== 'rag' || sources.includes('documents')) &&
          (x !== 'orientation' || requested.includes('catalogue')) &&
          (!['catalogue', 'orientation'].includes(x) ||
            sources.includes('catalogue')),
      ),
      sources,
      maxReadCalls: 2,
      maxDecisionCalls: 2,
      architecture: 'bounded_react_read_graph_with_human_confirmation',
      writePolicy: 'backend_JWT_role_owner_explicit_confirmation',
    };
  }
  private enabled(tool: string) {
    return this.config().tools.includes(tool);
  }
  async orientation(profile: OrientationProfile) {
    if (!this.enabled('orientation') || !this.enabled('catalogue'))
      return { status: 'disabled', recommendations: [] };
    const missing = (
      ['diplome', 'niveau', 'domaine', 'objectifs'] as const
    ).filter((k) => !profile[k]?.trim());
    if (missing.length)
      return {
        status: 'clarification',
        missing,
        question: 'Pour vous orienter, précisez : ' + missing.join(', ') + '.',
        recommendations: [],
      };

    const now = new Date(),
      validity = {
        AND: [
          {
            OR: [
              { dateDebutValidite: null },
              { dateDebutValidite: { lte: now } },
            ],
          },
          {
            OR: [{ dateFinValidite: null }, { dateFinValidite: { gte: now } }],
          },
        ],
      };
    const forms = await this.db.formation.findMany({
      where: { statut: 'PUBLIE' },
      include: {
        etablissement: true,
        prerequis: true,
        specialites: { select: { nom: true } },
        conditionsAdmission: {
          where: { statutPublication: 'PUBLIE', ...validity },
        },
        tarifs: { where: { statutPublication: 'PUBLIE', ...validity } },
      },
    });
    const interests = normalized(profile.domaine + ' ' + profile.objectifs);
    const goals = tokens(interests), academic = tokens(profile.diplome + ' ' + profile.niveau);
    const STOP_GOALS = new Set([
      'genie', 'ingenieur', 'cycle', 'poursuivre', 'devenir',
      'licence', 'master', 'mastere', 'science', 'sciences',
      'systeme', 'systemes', 'etude', 'etudes', 'domaine',
      'formation', 'formations', 'specialite', 'diplome',
    ]);
    // Related fields improve ranking, not eligibility. No institution or fixed formation ID.
    const related = [
      ...(/intelligence artificielle|\b(?:ia|ai)\b/.test(interests)
        ? ['informatique', 'logiciel', 'data', 'donnees', 'apprentissage'] : []),
      ...(/genie info|genie logiciel|logiciel|informatique|computer science|software/.test(interests)
        ? ['informatique', 'logiciel', 'developpement', 'software'] : []),
      ...(/reseaux?|cybersecurite|securite/.test(interests)
        ? ['reseaux', 'cybersecurite', 'securite', 'informatique'] : []),
      ...(/data|donnees|statistique/.test(interests)
        ? ['data', 'donnees', 'analyse', 'informatique'] : []),
    ];
    for (const word of related) goals.add(word);
    for (const stop of STOP_GOALS) goals.delete(stop);
    const ranked = forms
      .filter(f => orientationLevelAllowed(profile, f.niveau))
      .map((f) => {
        const specNames = ((f as { specialites?: { nom: string }[] }).specialites ?? []).map(s => s.nom);
        const titleTerms = tokens([f.nom, ...specNames].join(' '));
        const terms = tokens([f.nom, f.description || '', ...specNames].join(' '));
        const matched = [...goals].filter(
          (x) => terms.has(x) && !STOP_GOALS.has(x),
        );
        const prereq = f.prerequis.map((p) => p.description);
        const prereqTerms = tokens(
          [
            ...prereq,
            f.niveau || '',
            ...f.conditionsAdmission.map((c) => c.description),
          ].join(' '),
        );
        const academicMatch = [...academic].filter((x) => prereqTerms.has(x));
        const titleHits = matched.filter(x => titleTerms.has(x)).length;
        const descScore = matched.length * 2 + titleHits * 4 + Math.min(3, academicMatch.length);
        return {
          formationId: f.id,
          formation: f.nom,
          etablissement: f.etablissement.nom,
          niveau: f.niveau,
          score: descScore,
          matched,
          academicMatch,
          prerequis: prereq,
          conditions: f.conditionsAdmission.map((c) => ({
            id: c.id,
            description: c.description,
          })),
          tarifs: f.tarifs.map((t) => ({
            id: t.id,
            libelle: t.libelle,
            montant: t.montant.toString(),
          })),
          eligibility: academicMatch.length
            ? 'Éléments du profil retrouvés dans les conditions ou le niveau : ' +
              academicMatch.join(', ') +
              '. Admission à confirmer.'
            : 'Aucun prérequis reconnu dans votre profil. Faire vérifier les conditions par l’établissement.',
        };
      })
      .filter((x) => x.matched.length > 0)
      .sort(
        (a, b) =>
          b.score - a.score || b.academicMatch.length - a.academicMatch.length || a.formationId - b.formationId,
      )
      .slice(0, 3);
    return {
      status: ranked.length ? 'shortlist' : 'no_match',
      recommendations: ranked,
    };
  }
  private async readCatalogue(plan: CataloguePlan) {
    const now = new Date();
    const validity = {
      statutPublication: 'PUBLIE' as const,
      AND: [
        { OR: [{ dateDebutValidite: null }, { dateDebutValidite: { lte: now } }] },
        { OR: [{ dateFinValidite: null }, { dateFinValidite: { gte: now } }] },
      ],
    };
    const rows = await this.db.formation.findMany({
      where: { statut: 'PUBLIE', ...(plan.schoolCodes.length ? {etablissement: {code: {in: plan.schoolCodes}}} : {}) },
      orderBy: { id: 'asc' },
      select: {
        id: true, nom: true, niveau: true, duree: true, description: true,
        etablissement: { select: {code: true, nom: true} },
        prerequis: { select: {description: true} },
        conditionsAdmission: { where: validity, select: {id: true, description: true} },
        tarifs: { where: validity, orderBy: {id: 'asc'}, select: {id: true, libelle: true, montant: true, modalitesPaiement: true} },
        specialites: { select: {id: true, nom: true, programmes: {
          where: plan.year && ['subjects','programmes'].includes(plan.kind) ? {annee: plan.year} : {},
          orderBy: [{annee: 'asc'}, {id: 'asc'}],
          select: {
            id: true,
            nom: true,
            annee: true,
            programmeMatieres: {
              where: plan.kind === 'subjects'
                ? {}
                : {matiereId: {in: []}},
              orderBy: [
                {semestre: 'asc' as const},
                {matiereId: 'asc' as const},
              ],
              select: {
                semestre: true,
                matiere: {
                  select: {nom: true, credits: true},
                },
              },
            },
          },
        }}},
      },
    });
    return answerCatalogue(plan, rows);
  }
  private async publicAgent(request: AiChatRequest, plan: CataloguePlan | null): Promise<AiChatResponse> {
    const reply = (response: string, status: AiChatResponse['status'] = 'insufficient_evidence'): AiChatResponse =>
      ({ response, status, model: 'smartcampus-router', sources: [] });
    const tools: Partial<Record<'catalogue'|'rag', () => Promise<AiChatResponse>>> = {};
    if (plan && this.enabled('catalogue')) tools.catalogue = async () => {
      const r = await this.readCatalogue(plan);
      return reply(r.response, r.found ? 'answered' : 'insufficient_evidence');
    };
    const mixed = requiresDocumentarySupplement(request.message, plan);
    if (this.enabled('rag')) tools.rag = () => this.ai.generateResponse({
      ...documentaryRequest(request, plan),
      allow_general: request.allow_general ?? (!plan && !mixed && !requiresDocumentaryEvidence(request.message)),
    });
    if (plan && !mixed && !this.enabled('catalogue')) return reply('La consultation du catalogue est désactivée.');
    const preferred = plan ? 'catalogue' : 'rag';
    const result = await runReadAgent({question: request.message, tools, preferred,
      strictCatalogue: !!plan && plan.kind !== 'detail', allowSupplement: mixed, requiredSupplement: mixed,
      decide: async (input: DecisionInput) => {
        if (input.allowed.length === 1 && !input.canStop) return input.allowed[0];
        if (process.env.AGENT_LLM_ROUTING === '0') throw new Error('Routing LLM désactivé');
        return this.ai.chooseAgentAction(input);
      }});
    // Trace metadata only, no user text, documents, credentials or private profile.
    this.logger.log(JSON.stringify({
      event:'agent_run',
      conversation_id:request.conversation_id,
      plan_kind:plan?.kind ?? null,
      school_codes:plan?.schoolCodes ?? [],
      tools:result.observations.map(o=>({tool:o.tool,status:o.status})),
      fallback:result.fallback,
    }));
    if (mixed) {
      const cat = result.observations.find(o=>o.tool==='catalogue');
      const doc = result.observations.find(o=>o.tool==='rag');
      const catOk = cat?.status === 'answered', ragOk = doc?.status === 'answered';
      return {response: (cat?.value?.response ?? 'Information structurée indisponible.')+'\n\nComplément documentaire ou catalogue indexé :\n'+(doc?.value?.response ?? 'Information complémentaire indisponible.')+
        (!catOk || !ragOk ? '\n\nRéponse partielle : une partie de votre demande reste non confirmée.' : ''),
        model: doc?.value?.model ?? cat?.value?.model ?? 'smartcampus-router',
        status: catOk && ragOk ? 'answered' : 'insufficient_evidence', sources: ragOk ? doc!.value!.sources : []};
    }
    if (!result.chosen.length) {
      const abstention=result.observations.find(o=>o.value)?.value;
      return abstention ?? reply('Aucun outil autorisé ne peut confirmer cette information. Réessayez ou précisez votre question.');
    }
    if (result.chosen.length === 1) return result.chosen[0];
    // Emit exact trusted tool observations; structured source numbering remains that of the single RAG result.
    const catalogue=result.observations.find(o=>o.tool==='catalogue'&&o.status==='answered')?.value;
    const rag=result.observations.find(o=>o.tool==='rag'&&o.status==='answered')?.value;
    if(!catalogue || !rag) return result.chosen[0];
    return {...rag, response: catalogue.response+'\n\nComplément documentaire (en cas de divergence, le catalogue publié prévaut pour les faits structurés) :\n'+rag.response};
  }

  async dispatch(
    request: AiChatRequest,
    userId?: number,
  ): Promise<AiChatResponse> {
    const blocked = (): AiChatResponse => ({response: GUARD_REFUSAL, model: 'smartcampus-guardrail', status: 'insufficient_evidence', sources: []});
    if (unsafeText(request.message)) {
      this.logger.warn('guardrail: input blocked');
      return blocked();
    }
    const clean = {...request, history: request.history.filter(m => !unsafeText(m.content))};
    const result = await this.dispatchAllowed(clean, userId);
    if (unsafeText(result.response) || result.sources.some(s => unsafeText(s.excerpt) || unsafeText(s.title) || unsafeText(s.establishment ?? ''))) {
      this.logger.warn('guardrail: output blocked');
      return blocked();
    }
    return result;
  }
  private recordFallback(state: ConversationState, response: string, key: string): AiChatResponse {
    const antiRepeat = buildAntiRepeatFallback(state, response, key);
    state.lastFallbackKey = antiRepeat.key;
    state.fallbackCount += 1;
    return { response: antiRepeat.response, model: 'smartcampus-router', status: 'insufficient_evidence', sources: [] };
  }
  private resetFallback(state: ConversationState): void {
    state.fallbackCount = 0;
    state.lastFallbackKey = null;
  }
  private formatOrientationRecommendations(
    recommendations: Awaited<ReturnType<OrchestrationService['orientation']>>['recommendations'],
    profile: OrientationProfile,
    userId?: number,
    explicitChoice = false,
  ): string {
    const top = recommendations[0];
    const lead = explicitChoice
      ? `Premier choix selon les critères du profil : ${top.formation} — ${top.etablissement}. Admission à confirmer.\n\n`
      : `Votre profil correspond surtout à **${top.formation}** — ${top.etablissement}${top.niveau ? ` (${top.niveau})` : ''}. Admission à confirmer.\n\n`;
    const body = recommendations
      .map((f) => {
        const reqLines = [...new Set([...f.prerequis, ...f.conditions.map(c => c.description)])];
        // Drop near-duplicate generic conditions when a more specific prerequisite already mentions licence/prepa.
        const deduped = reqLines.filter((line, idx) =>
          !reqLines.some((other, oidx) => oidx !== idx && other.length > line.length && normalized(other).includes(normalized(line).replace(/\.$/, ''))),
        );
        return (
          `${f.formation} — ${f.etablissement}\n` +
          `Correspondance avec votre domaine (${profile.domaine}) ; ${f.eligibility}\n` +
          deduped.join(' ') +
          (f.tarifs.length ? '\n' + f.tarifs.map(t => `${t.libelle} : ${t.montant}`).join(' • ') : '')
        );
      })
      .join('\n\n');
    return (
      lead +
      body +
      '\n' +
      orientationRecap(profile) +
      '\nSource : catalogue PostgreSQL publié. Ces indications ne constituent pas une admission. ' +
      (userId ? 'Confirmez vos informations dans Mes démarches.' : 'Créez un compte candidat pour accéder à vos démarches.')
    );
  }
  private async dispatchAllowed(
    request: AiChatRequest,
    userId?: number,
  ): Promise<AiChatResponse> {
    const state = this.stateStore.get(request.conversation_id);
    const cleanedMessage = normalizeTypos(request.message);
    const msg = normalized(cleanedMessage);
    const reply = (response: string): AiChatResponse => ({
      response,
      model: 'smartcampus-router',
      status: 'answered',
      sources: [],
    });
    const finish = (res: AiChatResponse, fallbackKey?: string): AiChatResponse => {
      if (res.status === 'insufficient_evidence' && res.model !== 'smartcampus-guardrail') {
        const key = fallbackKey ?? `abstention:${normalized(res.response).slice(0, 60)}`;
        // Preserve Qwen's own natural, contextual guidance instead of replacing
        // it with a robotic bullet-list fallback menu.
        const isQwenGuidance = !res.model.startsWith('smartcampus-') && res.response.length > 40;
        if (isQwenGuidance) {
          state.lastFallbackKey = key;
          state.fallbackCount += 1;
          this.stateStore.set(request.conversation_id, state);
          return res;
        }
        const updated = this.recordFallback(state, res.response, key);
        this.stateStore.set(request.conversation_id, state);
        return { ...res, response: updated.response };
      }
      if (res.status === 'answered') this.resetFallback(state);
      this.stateStore.set(request.conversation_id, state);
      return res;
    };
    // Only read-only functions run from free text. Actions are proposed in the signed workflow.
    if (/\b(annuler|arreter|stop)\b/.test(msg))
      return reply(
        'Démarche interrompue dans le chat. Les dossiers déjà confirmés restent inchangés.',
      );
    const previousReply = request.history.at(-1);
    if (/^(oui|ok|je confirme|yes|confirm)[\s!.]*$/.test(msg.trim()) && previousReply?.role==='assistant' && previousReply.content.includes('Aucun changement n’a été effectué')) return reply('La confirmation dans le chat ne déclenche aucune écriture. Ouvrez « Mes démarches » pour vérifier et confirmer l’action.');
    const isInfoRequest =
      /\b(frais d['’ ]?inscription|informations?|renseignements?|conditions?|documents? necessaires?|tarifs?|prix|couts?|quelles?|quels?|comment|pourquoi)\b/.test(
        msg,
      );
    const isAction =
      !isInfoRequest &&
      /\b(preinscri(?:re|ption)|inscri(?:re|ption)|reserve[r]?|rendez.?vous|equivalence|entretien)\b/.test(
        msg,
      ) &&
      /\b(je veux|souhaite|confirme|reserve|inscris|deposer|creer|prendre|effectuer|n7eb|nheb)\b/.test(
        msg,
      );
    if (isAction) {
      const tool = /equivalence/.test(msg)
        ? 'equivalence'
        : /entretien/.test(msg)
          ? 'interview'
          : /reserve|rendez.?vous/.test(msg)
            ? 'reservation'
            : 'preinscription';
      if (!this.enabled(tool))
        return reply('Cette démarche est actuellement désactivée.');
      if (!userId) return reply('Connectez-vous pour accéder à vos démarches.');
      const candidate = await this.db.candidat.findFirst({ where: { userId, statut: 'ACTIF' }, select: {id: true} });
      if (!candidate) return reply('Cette démarche est réservée aux candidats actifs.');
      const cases = await this.db.preinscription.findMany({
        where: {
          candidat: { userId, statut: 'ACTIF' },
          statut: { not: 'ANNULEE' },
        },
        include: { formation: true, rendezVous: true },
        orderBy: { id: 'desc' },
        take: 5,
      });
      const active =
        cases.find((x) =>
          normalized(request.message).includes(normalized(x.formation.nom)),
        ) || cases[0];
      const panel =
        'Ouvrez « Mes démarches » dans le chat pour vérifier et confirmer. Aucun changement n’a été effectué.';
      if (tool === 'reservation') {
        const submitted = cases.find(
          (x) =>
            ['SOUMISE', 'ACCEPTEE', 'EN_COURS'].includes(x.statut) &&
            (!active || x.id === active.id),
        );
        if (!submitted)
          return reply(
            'Il faut d’abord soumettre la préinscription correspondante. ' +
              panel,
          );
        if(eligibility(await this.db.entretien.findUnique({where:{preinscriptionId:submitted.id}}))!=='ELIGIBLE') return reply('Passez le test préalable et attendez un résultat éligible avant de proposer un créneau. '+panel);
        const slots = await this.db.availabilitySlot.findMany({
          where: {
            responsable: {
              etablissementId: submitted.formation.etablissementId,
            },
            booked: false,
            dateHeure: { gt: new Date() },
          },
          take: 3,
          orderBy: { dateHeure: 'asc' },
        });
        return reply(
          submitted.formation.nom +
            ' — ' +
            (slots.length
              ? 'Créneaux (Tunis) : ' +
                slots
                  .map((x) =>
                    x.dateHeure.toLocaleString('fr-FR', {
                      timeZone: 'Africa/Tunis',
                    }),
                  )
                  .join(', ')
              : 'Aucun créneau disponible.') +
            ' ' +
            panel,
        );
      }
      if (tool === 'interview')
        return reply(
          (active && ['SOUMISE','EN_COURS','ACCEPTEE'].includes(active.statut)
            ? 'Ouvrez le dossier soumis pour commencer ou reprendre le test préalable. Le résultat conditionne le rendez-vous final.'
            : 'Soumettez d’abord une préinscription.') +
            ' ' +
            panel,
        );
      if (tool === 'equivalence')
        return reply(
          (active
            ? 'Sélectionnez votre dossier, déposez vos relevés et corrigez les matières détectées.'
            : 'Créez d’abord un brouillon pour la formation souhaitée.') +
            ' ' +
            panel,
        );
      return reply(
        'Renseignez votre diplôme, votre niveau et la formation choisie. ' +
          (active
            ? 'Dernier dossier : ' +
              active.formation.nom +
              ' (' +
              active.statut +
              '). '
            : '') +
          panel,
      );
    }
    // Let Qwen handle thanks, goodbyes, greetings, introductions, and free-form
    // questions naturally instead of returning canned templates.

    // Let Qwen interpret every ordinary turn before any catalogue or document
    // routing. The deterministic paths below execute only after this semantic
    // interpretation has resolved the user's intent and conversational context.
    const understanding = await this.ai.understandTurn({
      conversationId: request.conversation_id,
      message: cleanedMessage,
      history: request.history,
      state: {
        activeIntent: state.activeIntent,
        schoolCodes: state.schoolCodes,
        groupScope: state.groupScope,
        formation: state.formation,
        lastCatalogueKind: state.lastCatalogueKind,
        year: state.year,
        period: state.period,
        profile: state.profile,
        pending: state.pending,
      },
    });
    if (understanding) {
      const explicitSchool = extractSchoolScope(cleanedMessage);
      const resolvedSchools = understanding.schoolCodes.length
        ? understanding.schoolCodes
        : explicitSchool.schoolCodes;
      if (resolvedSchools.length) state.schoolCodes = [...resolvedSchools];
      if (understanding.groupScope === 'NAU') state.groupScope = 'NAU';
      else if (resolvedSchools.length) state.groupScope = null;
      if (understanding.formation) state.formation = understanding.formation;
      if (understanding.year) state.year = understanding.year;
      if (understanding.period) state.period = understanding.period;
      if (understanding.diploma) state.profile.diplome = understanding.diploma;
      if (understanding.level) state.profile.niveau = understanding.level;
      if (understanding.domain) state.profile.domaine = understanding.domain;
      if (understanding.goal) state.profile.objectifs = understanding.goal;
      if (['catalogue', 'document', 'mixed', 'orientation'].includes(understanding.intent)) {
        state.activeIntent = understanding.intent;
      }
      this.logger.log(JSON.stringify({
        event:'nlu_turn',
        conversation_id:request.conversation_id,
        intent:understanding.intent,
        confidence:understanding.confidence,
        school_codes:state.schoolCodes,
        needs_clarification:false,
        standalone_query_length:understanding.standaloneQuery.length,
      }));
    }
    const interpretedMessage = understanding?.standaloneQuery || cleanedMessage;
    const interpretedIntent = understanding?.intent ?? null;
    const interpretedRequest: AiChatRequest = understanding
      ? {
          ...request,
          message: interpretedMessage,
          allow_general: ['greeting', 'general', 'topic_opening', 'unknown'].includes(understanding.intent),
          // A school or study-topic opening can be a useful catalogue request.
          // Keep the no-retrieval route for actual social turns only; official
          // questions must reach their evidence-backed tools.
          conversation_only: understanding.intent === 'greeting',
        }
      : request;

    // 1. Resolve structured pending clarifications directly from ConversationState (or history after restart).
    const lastAssistant = request.history.at(-1)?.role === 'assistant' ? request.history.at(-1)!.content : '';
    const historyOrientationRetry = lastAssistant.includes('Aucun parcours publié ne correspond à ce niveau et à ces objectifs');
    const pendingRetry = state.pending?.kind === 'orientation_retry' || historyOrientationRetry;
    if (pendingRetry) {
      const levelVal = isShortLevelValue(cleanedMessage);
      const domainVal = !levelVal ? isShortDomainValue(cleanedMessage) : null;
      const kvPair = normalized(cleanedMessage).match(/^(diplome|niveau|domaine|objectifs?)\s*[:=]\s*(.+)$/);
      if (levelVal || domainVal || kvPair) {
        const profile: OrientationProfile = { ...state.profile };
        if (!Object.keys(profile).length) {
          // Recover visible recap from history if server restarted.
          const lines = lastAssistant.split('\n');
          const idx = lines.lastIndexOf('Profil utilisé :');
          if (idx >= 0) {
            const labels = ['Diplôme', 'Niveau', 'Domaine', 'Objectif'];
            const keys = ['diplome', 'niveau', 'domaine', 'objectifs'] as const;
            keys.forEach((k, j) => {
              const line = lines[idx + j + 1];
              if (line?.startsWith(labels[j] + ': ')) profile[k] = line.slice(labels[j].length + 2).trim();
            });
          }
        }
        if (levelVal) profile.niveau = levelVal;
        if (domainVal) profile.domaine = domainVal;
        if (kvPair) {
          const target = kvPair[1] === 'objectif' ? 'objectifs' : (kvPair[1] as keyof OrientationProfile);
          profile[target] = kvPair[2].trim().slice(0, 500);
        }
        state.profile = { ...profile };
        if (this.enabled('orientation') && this.enabled('catalogue')) {
          const missingKey = (['diplome', 'niveau', 'domaine', 'objectifs'] as const).find(k => !profile[k]);
          if (missingKey) {
            state.pending = { kind: 'orientation_slot', slot: missingKey, originalIntent: 'orientation' };
            return finish(reply(orientationQuestion(profile)));
          }
          const retryResult = await this.orientation(profile);
          if (!retryResult.recommendations.length) {
            state.pending = { kind: 'orientation_retry', slot: 'niveau', originalIntent: 'orientation' };
            return finish(
              reply(
                'Aucun parcours publié ne correspond à ce niveau et à ces objectifs. Précisez votre diplôme et votre niveau (Bac, Bac+2, Bac+3…), ou essayez un domaine plus large.\n' +
                  orientationRecap(profile),
              ),
            );
          }
          state.pending = null;
          state.activeIntent = 'orientation';
          return finish(reply(this.formatOrientationRecommendations(retryResult.recommendations, profile, userId)));
        }
      }
    }

    // Resolve school narrowing after a NAU group listing ("je parle de l'iit sfax").
    const pendingSchoolChoice = state.pending?.kind === 'school_choice'
      || (lastAssistant.includes('Précisez une école (IIT, ISA ou ISB)') && state.schoolCodes.length > 1);
    if (pendingSchoolChoice) {
      const chosenSchools = isShortSchoolSelection(cleanedMessage);
      if (chosenSchools.length) {
        const baseQuestion = state.pending?.originalQuestion
          ?? request.history.slice(0, -1).reverse().find(m => m.role === 'user')?.content
          ?? 'Quelles sont les formations disponibles ?';
        const narrowed = cataloguePlan(baseQuestion, []);
        if (narrowed) {
          narrowed.schoolCodes = chosenSchools;
          narrowed.school = chosenSchools.length === 1 ? chosenSchools[0] : null;
          narrowed.groupScope = chosenSchools.length > 1 ? 'NAU' : null;
          state.schoolCodes = chosenSchools;
          state.groupScope = narrowed.groupScope ?? null;
          state.pending = narrowed.groupScope ? state.pending : null;
          state.activeIntent = 'catalogue';
          return finish(await this.publicAgent(request, narrowed));
        }
      }
    }

    const followup = orientationFollowup(cleanedMessage, request.history);
    const previousOrientationPrompt = state.pending?.kind === 'orientation_slot'
      || (request.history.at(-1)?.role === 'assistant'
        && orientationPromptField(request.history.at(-1)!.content) !== null);
    const canBuildCataloguePlan = !understanding ||
      ['catalogue', 'mixed', 'followup', 'clarification_reply', 'orientation', 'action', 'topic_opening'].includes(understanding.intent);
    // Parse the user's actual words first. Small local models can return a
    // stale standalone query from the previous turn; that must not replace a
    // clear current request (for example, conditions after a mastère list).
    // A documentary classification can still be wrong for a deictic catalogue
    // follow-up such as "conditions for this formation". Use the exact turn in
    // that case, while keeping unrelated general questions out of the catalogue.
    const currentFormationReference = Boolean(state.formation &&
      /\b(?:cette|ce|cet|same|this|that)\s+(?:meme\s+)?(?:formation|mastere|mast[eè]re|filiere|programme)\b/.test(normalized(cleanedMessage)));
    let contextualPlan = cataloguePlan(cleanedMessage, request.history);
    const previousAssistantText = request.history.at(-1)?.role === 'assistant'
      ? normalized(request.history.at(-1)!.content)
      : '';
    const waitingForYear = (state.pending?.kind === 'catalogue_slot' && state.pending.slot === 'year')
      || (/\b(?:precisez|quelle|quel|which|specify)\b/.test(previousAssistantText)
        && /\b(?:annee|year)\b/.test(previousAssistantText));
    // Let Qwen resolve a natural-language year answer when the raw wording is
    // too unusual for the local parser, while retaining the previous catalogue
    // request and its evidence scope.
    if (waitingForYear && understanding?.year && !/[?؟]/.test(cleanedMessage)) {
      const modelResolvedPlan = cataloguePlan(String(understanding.year) + ' année', request.history);
      if (modelResolvedPlan && (!contextualPlan || contextualPlan.year === null)) {
        contextualPlan = modelResolvedPlan;
      }
    }
    const directPlanAllowed = !understanding ||
      ['catalogue', 'mixed', 'followup', 'clarification_reply', 'orientation', 'action', 'topic_opening'].includes(understanding.intent) ||
      extractSchoolScope(cleanedMessage).schoolCodes.length > 0 ||
      state.activeIntent === 'catalogue' || currentFormationReference || Boolean(contextualPlan);
    const directPlan = directPlanAllowed ? contextualPlan : null;
    let interpretedPlan = canBuildCataloguePlan ? cataloguePlan(interpretedMessage, request.history) : null;
    const currentLevel = extractLevelHint(cleanedMessage);
    const broadContinuation = isStudyContinuationRequest(cleanedMessage)
      && Boolean(currentLevel.entryLevel)
      && !currentLevel.catalogLevel;
    const selectedSchoolCodes = extractSchoolScope(cleanedMessage).schoolCodes.length
      ? extractSchoolScope(cleanedMessage).schoolCodes
      : state.schoolCodes;
    const selectedGroup = extractSchoolScope(cleanedMessage).groupScope ?? state.groupScope;
    const entryDescription = currentLevel.entryLevel === 'Bac+3'
      ? 'une licence'
      : currentLevel.entryLevel;
    const schoolSubject = selectedGroup === 'NAU' || selectedSchoolCodes.length > 1
      ? 'le groupe NAU'
      : selectedSchoolCodes.length === 1
        ? `l'${selectedSchoolCodes[0]}`
        : null;
    const continuationQuery = schoolSubject
      ? `Quelles formations ${schoolSubject} propose-t-il après ${entryDescription} ?`
      : `Quelles formations sont proposées après ${entryDescription} ?`;
    const continuationPlan = broadContinuation
      ? cataloguePlan(continuationQuery, [])
      : null;
    const directPlanForTurn = broadContinuation && directPlan?.kind === 'specialities' ? null : directPlan;
    const explicitPlan = broadContinuation && !directPlanForTurn
      ? continuationPlan ?? interpretedPlan
      : directPlanForTurn ?? interpretedPlan;
    if (!directPlan && interpretedPlan?.kind === 'list') {
      // Preserve the actual entry qualification and avoid letting a model
      // rewrite narrow a broad continuation request to a single study cycle.
      if (currentLevel.entryLevel && !currentLevel.catalogLevel) {
        interpretedPlan.level = null;
        interpretedPlan.entryLevel = currentLevel.entryLevel;
      } else if (currentLevel.catalogLevel) {
        interpretedPlan.level = currentLevel.catalogLevel;
        interpretedPlan.entryLevel = currentLevel.entryLevel;
      }
    }
    const asksNewQuestion = /[?؟]/.test(cleanedMessage)
      || /\b(?:qu est ce que|c est quoi|explique|explique moi|comment|pourquoi|combien|qui est|quelle est|quelles sont|quel est|what is|what are|explain|how|why|who is|compare|define)\b/.test(normalized(cleanedMessage));
    const pendingOrientation = Boolean(previousOrientationPrompt
      && (!understanding || ['orientation', 'clarification_reply', 'followup'].includes(understanding.intent))
      && !explicitPlan
      && !requiresDocumentaryEvidence(cleanedMessage)
      && !asksNewQuestion
      && !extractSchoolScope(cleanedMessage).schoolCodes.length);
    const shortSchoolSelection = !explicitPlan ? isShortSchoolSelection(cleanedMessage) : [];
    if (shortSchoolSelection.length === 1) {
      // Extract the entity into conversation state; let the NLU decide what
      // the user means and formulate any clarification from the conversation.
      state.schoolCodes = shortSchoolSelection;
      state.groupScope = null;
      if (state.pending?.kind !== 'catalogue_slot') state.activeIntent = 'catalogue';
    }
    const historySchool = [...request.history.slice(-12)].reverse()
      .filter(turn => turn.role === 'user')
      .map(turn => extractSchoolScope(turn.content))
      .find(scope => scope.groupScope || scope.schoolCodes.length);
    const schoolContext = state.activeIntent === 'catalogue' && state.schoolCodes.length === 1
      ? state.schoolCodes[0]
      : historySchool && !historySchool.groupScope && historySchool.schoolCodes.length === 1
        ? historySchool.schoolCodes[0]
        : null;
    if (schoolContext && !pendingOrientation) {
      // Keep resolved context available to the NLU and catalogue query builder.
      state.schoolCodes = [schoolContext];
      state.groupScope = null;
      if (!state.activeIntent) state.activeIntent = 'catalogue';
    }
    if (previousOrientationPrompt && !pendingOrientation) state.pending = null;
    const pendingSubject = state.pending?.kind === 'subject_intent' && state.pending.subject
      ? state.pending.subject
      : extractPendingSubject(request.history);
    const shortReply = normalized(cleanedMessage).trim().split(/\s+/).filter(Boolean).length <= 6
      && !/\b(?:iit|isa|isb|nau)\b/.test(normalized(cleanedMessage));
    const attachesPendingSubject = Boolean(
      !understanding &&
      pendingSubject && !followup && !pendingOrientation && shortReply
      && (requiresDocumentaryEvidence(cleanedMessage)
        || /^(?:et|and|le|la|les|l|du|de|des|sa|ses|son|tarifs?|frais|prix|duree|langue|horaires?|conditions?|matieres?|modules?|programmes?|stages?|bourses?|logement|reglement)\b/.test(normalized(cleanedMessage).trim())),
    );
    const effectiveRequest = attachesPendingSubject
      ? { ...interpretedRequest, message: `${interpretedMessage} (${pendingSubject})` }
      : interpretedRequest;
    // A grounded catalogue plan takes precedence over stale orientation or
    // follow-up state. Those flags must not divert fees/admission/list queries.
    let plan = explicitPlan;

    // Handle bare year refinement (e.g. "2ème année") on an active catalogue topic.
    if (
      !plan &&
      !followup &&
      !pendingOrientation &&
      state.activeIntent === 'catalogue' &&
      state.lastCatalogueKind &&
      state.schoolCodes.length === 1
    ) {
      const yearValue = academicYearOf(cleanedMessage, true)
        ?? (waitingForYear ? understanding?.year ?? null : null);
      if (yearValue) {
        const y = yearValue;
          const baseName = state.formation ? `${state.formation} ${state.schoolCodes[0]}` : state.schoolCodes[0];
          const kw = state.lastCatalogueKind === 'subjects' ? 'matières' : state.lastCatalogueKind === 'fees' ? 'tarif' : state.lastCatalogueKind === 'programmes' ? 'programme' : null;
          if (kw) {
            plan = {
              kind: state.lastCatalogueKind as CataloguePlan['kind'],
              question: `${kw} ${y}ème année ${baseName}`,
              scope: `${cleanedMessage} ${baseName}`,
              year: y,
              period: state.period,
              school: state.schoolCodes[0],
              schoolCodes: [...state.schoolCodes],
              groupScope: null,
              level: null,
              entryLevel: null,
            };
        }
      }
    }

    // Multi-turn catalogue continuity beyond 1 turn using ConversationState.
    if (
      plan &&
      !plan.schoolCodes.length &&
      state.schoolCodes.length === 1 &&
      !['list'].includes(plan.kind) &&
      !extractSchoolScope(cleanedMessage).schoolCodes.length
    ) {
      plan.schoolCodes = [...state.schoolCodes];
      plan.school = state.schoolCodes[0];
      if (state.formation && !normalized(plan.scope).includes(normalized(state.formation))) {
        plan.scope = `${plan.scope} ${state.formation} ${plan.school}`;
      }
    }

    const needsEvidenceRoute = understanding
      ? ['catalogue', 'document', 'mixed', 'action'].includes(understanding.intent)
      : requiresDocumentaryEvidence(cleanedMessage);
    if (!needsEvidenceRoute && !followup && !pendingOrientation && understanding?.intent === 'action' && !plan) {
      this.logger.log(JSON.stringify({event:'nlu_action_not_executable',conversation_id:request.conversation_id}));
    }
    if (!followup && !pendingOrientation && needsEvidenceRoute && !plan) {
      if (!this.enabled('rag')) return finish({ ...reply('La recherche documentaire est désactivée.'), status: 'insufficient_evidence' });
      const ragRes = await this.publicAgent(effectiveRequest, null);
      if (ragRes.status === 'answered') {
        state.activeIntent = 'document';
        state.pending = null;
      }
      return finish(ragRes, 'document:abstention');
    }
    const isOrientation = understanding
      ? understanding.intent === 'orientation'
      : /\b(orientation|orienter|choisir|conseille|recommande|tansahni|tansa7ni|recommend)\b/.test(msg)
        || /توجيه|اختيار تخصص/.test(msg)
        || isProfileStatement(cleanedMessage);
    if (plan) {
      // A catalogue request or a resolved clarification starts a fresh evidence
      // attempt; an earlier abstention must not replace its specific answer
      // with the generic anti-repeat menu.
      this.resetFallback(state);
      const res = await this.publicAgent(effectiveRequest, plan);
      state.activeIntent = 'catalogue';
      state.lastCatalogueKind = plan.kind;
      if (plan.schoolCodes.length) state.schoolCodes = [...plan.schoolCodes];
      state.groupScope = plan.groupScope ?? null;
      if (plan.year) state.year = plan.year;
      if (plan.period) state.period = plan.period;
      const titleMatch = res.response.match(/^([^\n—]+?)\s+—\s+(IIT|ISA|ISB)\b/m);
      if (titleMatch && plan.kind !== 'list') state.formation = titleMatch[1].trim();
      if (plan.kind === 'list') {
        const listedFormations = [...res.response.matchAll(/^\s*[-*]\s+(.+?)\s+—\s+(IIT|ISA|ISB)\b/gm)];
        if (listedFormations.length === 1) state.formation = listedFormations[0][1].trim();
      }
      if (res.status === 'answered') {
        state.pending = plan.groupScope === 'NAU'
          ? { kind: 'school_choice', slot: 'school', originalIntent: 'catalogue', originalQuestion: plan.question }
          : null;
        return finish(res, `catalogue:${plan.kind}`);
      }
      if (/precisez (?:la formation|le nom de la formation|laquelle|l annee|l etablissement|annee universitaire)/i.test(normalized(res.response))) {
        const clarificationText = normalized(res.response);
        const clarificationSlot = /annee universitaire|periode/.test(clarificationText)
          ? 'period'
          : /\b(?:annee|year)\b/.test(clarificationText)
            ? 'year'
          : /etablissement/.test(normalized(res.response)) && !plan.schoolCodes.length
            ? 'school'
            : 'formation';
        state.pending = { kind: 'catalogue_slot', slot: clarificationSlot, originalIntent: 'catalogue', originalQuestion: plan.question };
      }
      return finish(res, `catalogue:${plan.kind}`);
    }
    // A model clarification is a fallback only after checking whether the
    // original user turn already maps to a catalogue request.
    if (understanding?.needsClarification && understanding.clarificationQuestion) {
      state.pending = null;
      return finish(reply(understanding.clarificationQuestion));
    }
    // Use structured catalogue orientation only when we already have a complete
    // 4-field profile (or the user is explicitly continuing an active orientation
    // prompt with concrete facts). All other greetings, introductions, and partial
    // profile messages go directly to Qwen for a natural, intelligent response.
    const fields = ['diplome', 'niveau', 'domaine', 'objectifs'] as const;
    const continuing = Boolean(previousOrientationPrompt && pendingOrientation);
    if (
      continuing || followup ||
      (isOrientation && !/\b(tarifs?|prix|conditions|frais)\b/.test(msg))
    ) {
      if (this.enabled('orientation') && this.enabled('catalogue')) {
        const saved = userId
          ? await this.db.profilAcademique.findUnique({ where: { userId } })
          : null;
        const profile: OrientationProfile = {
          diplome: saved?.diplome ?? state.profile.diplome ?? '',
          niveau: saved?.niveauEtude ?? state.profile.niveau ?? '',
          domaine: saved?.domaine ?? state.profile.domaine ?? '',
          objectifs: saved?.objectifs ?? state.profile.objectifs ?? '',
        };
        if (understanding?.diploma) profile.diplome = understanding.diploma;
        if (understanding?.level) profile.niveau = understanding.level;
        if (understanding?.domain) profile.domaine = understanding.domain;
        if (understanding?.goal) profile.objectifs = understanding.goal;
        const currentFacts = orientationFactsFromText(cleanedMessage);
        for (const key of fields) {
          if (currentFacts[key]) profile[key] = currentFacts[key];
        }
        if (followup) Object.assign(profile, followup);
        for (const pair of cleanedMessage.split(/[,;\n]/)) {
          const m = normalized(pair).match(
            /(diplome|niveau|domaine|objectifs?)\s*[:=]\s*(.+)/,
          );
          if (m)
            profile[
              m[1] === 'objectif'
                ? 'objectifs'
                : (m[1] as keyof OrientationProfile)
            ] = m[2].trim().slice(0, 500);
        }
        const hasNewFacts = Object.keys(currentFacts).length > 0 || Boolean(followup);
        const isComplete = fields.every((k) => Boolean(profile[k]?.trim()));
        if (isComplete && (hasNewFacts || isOrientation)) {
          state.profile = { ...profile };
          state.activeIntent = 'orientation';
          const result = await this.orientation(profile);
          if (result.recommendations.length) {
            state.pending = null;
            return finish(
              reply(
                this.formatOrientationRecommendations(
                  result.recommendations,
                  profile,
                  userId,
                  Boolean(followup && /\b(parmi|laquelle|lequel|plus adaptee?|meilleur)\b/.test(msg)),
                ),
              ),
            );
          }
          state.pending = { kind: 'orientation_retry', slot: 'niveau', originalIntent: 'orientation' };
          return finish(
            reply(
              'Aucun parcours publié ne correspond à ce niveau et à ces objectifs. Précisez votre diplôme et votre niveau (Bac, Bac+2, Bac+3…), ou essayez un domaine plus large.\n' +
                orientationRecap(profile),
            ),
          );
        }
        if (hasNewFacts) {
          state.profile = { ...profile };
        }
        if (!isComplete && understanding?.intent === 'orientation') {
          const clarification = await this.ai.generateResponse({
            ...effectiveRequest,
            allow_general: true,
            conversation_only: true,
          });
          state.pending = { kind: 'orientation_slot', slot: fields.find(k => !profile[k]) ?? 'diplome', originalIntent: 'orientation' };
          return finish(clarification);
        }
      }
    }

    // All remaining free-form, conversational, general, partial-profile, and
    // documentary turns go straight to Qwen (single /api/v1/chat call with RAG
    // + intelligent guided fallback) for fast, natural, contextual replies.
    if (!this.enabled('rag')) {
      return finish({
        ...reply('La recherche documentaire est désactivée.'),
        status: 'insufficient_evidence',
      });
    }
    const finalRes = await this.publicAgent(effectiveRequest, null);
    if (finalRes.status === 'answered') state.pending = null;
    return finish(finalRes, 'rag:abstention');
  }
}
