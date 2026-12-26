import { requiresDocumentaryEvidence, isTeachingLanguageQuestion, isSubjectListQuestion } from './relevance.ts';
import { extractLevelHint, extractSchoolScope, normalizeTypos } from './conversation-state.ts';
/** Deterministic read-only catalogue tool. No generated SQL or inferred amounts. */
export const norm = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const words = (s: string) => norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const has = (hay: string, needle: string) => Boolean(needle) && (` ${hay} `).includes(` ${needle} `);
export type CatalogueKind = 'list' | 'duration' | 'fees' | 'payment' | 'conditions' | 'programmes' | 'subjects' | 'specialities' | 'detail';
export type CataloguePlan = { kind: CatalogueKind; question: string; scope: string; year: number | null; period: string | null; school: string | null; schoolCodes: string[]; level: string | null; entryLevel: string | null; groupScope?: 'NAU' | null; postBacOnly?: boolean };
export type CatalogueForm = {
  id: number; nom: string; niveau: string | null; duree: string | null; description: string | null;
  etablissement: { code: string; nom: string };
  prerequis: { description: string }[];
  conditionsAdmission: { id: number; description: string }[];
  tarifs: { id: number; libelle: string; montant: { toString(): string }; modalitesPaiement: string | null }[];
  specialites: { id: number; nom: string; programmes: { id: number; nom: string; annee: number | null; programmeMatieres?: { semestre: number | null; matiere: { nom: string; credits: number | null } }[] }[] }[];
};
export type CatalogueAnswer = { response: string; found: boolean };
const schools = (s: string) => extractSchoolScope(s).schoolCodes;
/** Parse academic-year answers in natural French/English forms, including spaced ordinals. */
export function academicYearOf(s: string, allowBareValue = false): number | null {
  const t = norm(s).replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
  const named: Array<[number, string]> = [
    [1, 'premier(?:e)?|first'],
    [2, 'deuxieme|second(?:e)?'],
    [3, 'troisieme|third'],
    [4, 'quatrieme|fourth'],
    [5, 'cinquieme|fifth'],
    [6, 'sixieme|sixth'],
  ];
  const hasYearWord = /\b(?:annee|year)\b/.test(t);
  if (hasYearWord) {
    for (const [year, pattern] of named) {
      if (new RegExp('\\b(?:' + pattern + ')\\s+(?:annee|year)\\b').test(t)) return year;
    }
    // Accept "1ère année", "1 ère année", "1re année", "2ème année", and "2 e année".
    const ordinal = t.match(/\b([1-9])\s*(?:(?:er|ere|re|e|eme|st|nd|rd|th)\s*)?(?:annee|year)\b/);
    if (ordinal) return Number(ordinal[1]);
    const reversed = t.match(/\b(?:annee|year)\s*([1-9])\b/);
    if (reversed) return Number(reversed[1]);
  }
  if (allowBareValue) {
    const bareDigit = t.match(/^([1-9])(?:\s*(?:er|ere|re|e|eme|st|nd|rd|th))?$/);
    if (bareDigit) return Number(bareDigit[1]);
    for (const [year, pattern] of named) {
      if (new RegExp('^(?:' + pattern + ')$').test(t)) return year;
    }
  }
  return null;
}
const yearOf = (s: string): number | null => {
  const t = norm(s);
  const parsed = academicYearOf(s);
  if (parsed !== null) return parsed;
  const named = ['premier(?:e)?|first|1er|1ere', 'deuxieme|seconde?|second|2e|2eme', 'troisieme|third|3e|3eme', 'quatrieme|fourth|4e|4eme', 'cinquieme|fifth|5e|5eme', 'sixieme|sixth|6e|6eme'];
  for (let i=0;i<named.length;i++) if (new RegExp(`\\b(?:${named[i]})\\s+(?:annee|year)\\b`).test(t)) return i+1;
  const m = t.match(/\b(?:annee|year)\s*([1-9])\b|\b([1-9])\s+(?:annee|year)\b/);
  return m ? Number(m[1] || m[2]) : null;
};
const periodOf = (s: string) => norm(s).match(/\b(20\d{2})\s*[-–—/]\s*(20\d{2})\b/)?.slice(1).join('-') ?? null;
const kindOf = (t: string): CatalogueKind | null => {
  if (/\b(modalites? de paiement|paiement|echeancier|mensualites?|payment|installments?)\b/.test(t) || /الدفع|خلاص|التقسيط/.test(t)) return 'payment';
  if (/\b(tarifs?|frais|prix|cout|coute|scolarite|tuition|fees?|cost)\b/.test(t) || /مصاريف|رسوم|تكلفة|قداش/.test(t)) return 'fees';
  if (/\b(duree|duration|combien d.?annees|combien d.?ans|how many years|how long)\b/.test(t) || /مدة الدراسة|كم سنة/.test(t)) return 'duration';
  if (/\b(prerequis|conditions? d.?admission|conditions? d.?acces|admissibilite|admission requirements|entry requirements)\b/.test(t)) return 'conditions';
  if (isSubjectListQuestion(t)) return 'subjects';
  if (/\b(programmes?|plans? d.?etudes|curriculum|curricula)\b/.test(t)) return 'programmes';
  if (/\b(specialites?|specialisations?|specializations?|options?)\b/.test(t)) return 'specialities';
  if (/\b(formations?|licences?|masters?|masteres?|filieres?|degrees?|programs?)\b/.test(t) && /\b(quels?|quelles?|liste|lister|disponibles?|propos|offre|list|available|offered|what|savoir|connaitre|voir|montre|affiche|donne|trouver|cherche)\w*/.test(t)) return 'list';
  if (/\b(presente|presentation|description|informations? sur|parle.moi|tell me about|describe)\b/.test(t)) return 'detail';
  return null;
};
export function documentaryTopics(message:string): string[] {
  const q=words(message); const topics:string[]=[];
  if (isTeachingLanguageQuestion(message)) topics.push("langue d’enseignement");
  for (const [pattern,label] of [[/\b(?:logement|housing)\b/,"logement"],[/\b(?:reglement|regulations?)\b/,"règlement"],[/\b(?:transport|handicap|bibliotheque|visa)\b/,"services universitaires"],[/\b(?:bourses?|scholarships?)\b/,"bourses"],[/\b(?:stages?|internships?)\b/,"stage"],[/\b(?:debouches?|careers?)\b/,"débouchés"],[/\b(?:objectifs?|objectives?)\b/,"objectifs"]] as const) if(pattern.test(q))topics.push(label === "stage" && /\b(duree|duration|how long|combien de (?:mois|semaines|jours))\b/.test(q) ? "durée du stage" : label);
  return topics;
}
export function mixedDocumentary(message:string):boolean {
  const q=words(message);
  if (!/\b(et|and|aussi|ainsi que)\b/.test(q)||!documentaryTopics(message).length) return false;
  // Require an explicit independent structured attribute. A stage's duration is not cursus duration.
  return /\b(tarifs?|frais|prix|cout|tuition|fees?|paiement|conditions? d admission|prerequis|matieres?|modules?|subjects?|specialites?)\b/.test(q)
    || (isTeachingLanguageQuestion(message) && !/\b(stages?|internships?)\b/.test(q) && /\b(duree|duration)\b/.test(q));
}
export const requiresDocumentarySupplement=(message:string,plan:CataloguePlan|null)=>!!plan&&mixedDocumentary(message);
export function documentaryRequest<T extends {message:string;history:{role:'user'|'assistant';content:string}[]}>(request:T,plan:CataloguePlan|null):T {
  if(!requiresDocumentarySupplement(request.message,plan))return request;
  return {...request,message:'Et '+documentaryTopics(request.message).join(' et ')+' ?',history:[...request.history.slice(-98),{role:'user' as const,content:request.message}]};
}
export function extractPendingSubject(history: {role:string;content:string}[]): string | null {
  const last = history.at(-1);
  if (last?.role !== 'assistant') return null;
  const match = last.content.match(/Que souhaitez-vous savoir sur «\s*([^»]+?)\s*»\s*\?/i);
  return match?.[1]?.trim() || null;
}

export function cataloguePlan(message: string, history: {role:string;content:string}[] = []): CataloguePlan | null {
  const cleanedMessage = normalizeTypos(message);
  const q = norm(cleanedMessage);
  // Explicit document queries stay in the RAG; no stale plan may override this.
  if (/\b(selon (?:le|les) documents?|dans (?:le|les) documents?|according to the documents?)\b/.test(q)) return null;
  if (requiresDocumentaryEvidence(cleanedMessage) && !mixedDocumentary(cleanedMessage)) return null;
  if (documentaryTopics(cleanedMessage).length && !mixedDocumentary(cleanedMessage)) return null;
  const explicitScope = extractSchoolScope(cleanedMessage);
  const explicit = explicitScope.schoolCodes;
  const kind = kindOf(mixedDocumentary(cleanedMessage) ? q.replace(/\blangues? d['’ ]enseignement\b|\blanguage of instruction\b/g, "langue") : q);
  const levelHint = extractLevelHint(cleanedMessage);
  // If the assistant just asked "Que souhaitez-vous savoir sur « X » ?" and the user
  // replies with a catalogue attribute (e.g. "les frais", "les matières"), keep X as scope.
  const pendingSubject = extractPendingSubject(history);
  if (kind && pendingSubject) {
    const scope = `${cleanedMessage} ${pendingSubject}`;
    const mergedScope = explicit.length ? explicitScope : extractSchoolScope(scope);
    const schoolCodes = mergedScope.schoolCodes;
    return {kind, question:cleanedMessage, scope, year:yearOf(cleanedMessage), period:periodOf(cleanedMessage), school:schoolCodes.length===1 ? schoolCodes[0] : null, schoolCodes, groupScope:mergedScope.groupScope, level:levelHint.catalogLevel, entryLevel:levelHint.entryLevel, postBacOnly:levelHint.postBacOnly};
  }
  // If the assistant just asked which formation/year, treat a short reply as the
  // missing slot and reuse the original catalogue intent, question qualifiers and school scope.
  const shortReply = words(cleanedMessage).split(' ').filter(Boolean).length <= 8;
  const containsClarificationValue = academicYearOf(cleanedMessage, true) !== null || periodOf(cleanedMessage) !== null;
  if (!kind && (shortReply || containsClarificationValue)) {
    const clarificationIndex = history.map((turn, index) => turn.role === 'assistant' ? index : -1).filter(index => index >= 0).at(-1);
    const clarification = clarificationIndex === undefined ? '' : words(history[clarificationIndex].content);
    const isClarification = clarification && /\b(?:precisez|specify|please indicate|de quelle|quelle|quel|which)\b/.test(clarification)
      && /\b(?:formation|programme|annee|year|etablissement|school)\b/.test(clarification);
    if (isClarification) {
      const priorUser = history.slice(0, clarificationIndex).reverse().find(turn => turn.role === 'user')?.content;
      if (priorUser) {
        const original = cataloguePlan(priorUser, history.slice(0, clarificationIndex));
        if (original) {
          const asksForYear = /\b(?:annee|year)\b/.test(clarification);
          const clarifiedYear = academicYearOf(cleanedMessage, asksForYear);
          const clarifiedPeriod = periodOf(cleanedMessage);
          // A short unrelated reply must not be mistaken for the requested year.
          if (asksForYear && clarifiedYear === null && clarifiedPeriod === null) return null;
          const scope = `${cleanedMessage} ${original.scope}`;
          const inheritedScope = explicit.length ? explicitScope : extractSchoolScope(scope);
          const mergedQuestion = `${original.question} ${cleanedMessage}`;
          return {...original, question:mergedQuestion, scope, year:clarifiedYear ?? original.year,
            period:clarifiedPeriod ?? original.period,
            schoolCodes: inheritedScope.schoolCodes.length ? inheritedScope.schoolCodes : original.schoolCodes,
            school: inheritedScope.schoolCodes.length === 1 ? inheritedScope.schoolCodes[0] : (inheritedScope.groupScope ? null : original.school),
            groupScope: explicit.length ? explicitScope.groupScope : original.groupScope};
        }
      }
    }
  }
  // Only short follow-ups inherit the immediately preceding request. A new school resets scope.
  const last = [...history].reverse().find(m=>m.role==='user')?.content ?? '';
  const follow = /^(et\b|and\b|pour (?:la |l'|le )?\d|en (?:premiere|deuxieme|troisieme|quatrieme|cinquieme|sixieme) annee)/.test(q.trim());
  if (follow && yearOf(cleanedMessage) && !kindOf(q) && requiresDocumentaryEvidence(last)) return null;
  const resolvedKind = kind ?? (follow && yearOf(cleanedMessage) ? kindOf(norm(normalizeTypos(last))) : null);
  if (!resolvedKind) return null;
  const scope = follow && !explicit.length ? `${cleanedMessage} ${normalizeTypos(last)}` : cleanedMessage;
  const mergedScope = extractSchoolScope(scope);
  const schoolCodes = mergedScope.schoolCodes;
  return {kind:resolvedKind, question:cleanedMessage, scope, year:yearOf(cleanedMessage) ?? (follow && !explicit.length ? yearOf(last) : null), period:periodOf(cleanedMessage) ?? (follow && !explicit.length ? periodOf(last) : null), school:schoolCodes.length===1 ? schoolCodes[0] : null, schoolCodes, groupScope:mergedScope.groupScope, level:levelHint.catalogLevel, entryLevel:levelHint.entryLevel, postBacOnly:levelHint.postBacOnly};
}
function aliases(f: CatalogueForm) {
  const full = words(f.nom);
  const core = full.replace(/^(?:licence(?: nationale)?|master(?: of science msc)?|mastere(?: professionnel)?)\s+(?:en|in|of)?\s*/, '');
  return [full,core, ...(full.endsWith(' mba') ? ['mba'] : [])].filter(x=>x.length>=4 || x==='mba');
}
function source(f: CatalogueForm) {return `${f.nom} — ${f.etablissement.code}`;}
const no = (response: string): CatalogueAnswer => ({response,found:false});
const yes = (response: string): CatalogueAnswer => ({response:response+'\n\nSource : catalogue PostgreSQL publié de SmartCampus (données de référence, à confirmer auprès de l’établissement si nécessaire).',found:true});
function bounded(text: string[], max=10000) {
  const out:string[]=[]; let n=0;
  for(const line of text){if(n+line.length>max) break;out.push(line);n+=line.length+1;}
  return out.join('\n')+(out.length<text.length?`\n${text.length-out.length} lignes supplémentaires : précisez la formation, l’année ou le semestre.`:'');
}
const levels = (f:CatalogueForm, level:string|null) => !level || (level==='master'?['master','mastere','msc','mba'].includes(norm(f.niveau||'')):norm(f.niveau||'')===level);
const entryRequirements = (f:CatalogueForm) => [...f.prerequis.map(x=>x.description),...f.conditionsAdmission.map(x=>x.description)].join(' ');
function entryLevelMatch(f:CatalogueForm, entryLevel:string):'supported'|'other'|'unknown' {
  const requirements=words(entryRequirements(f));
  const level=words(entryLevel);
  const patterns:Record<string,RegExp>={
    'bac 2':/\b(?:bac 2|prepa|preparatoire|bts|dut|technicien superieur)\b/,
    'bac 3':/\b(?:licence|bachelor|bac 3)\b/,
    'bac 5':/\b(?:master|mastere|msc|bac 5|ingenieur)\b/,
    'prepa':/\b(?:prepa|preparatoire|classes preparatoires)\b/,
  };
  const pattern=patterns[level] ?? (level==='bac'?/\b(?:bac|baccalaureat|terminale)\b/:new RegExp(`\\b${level.replace(/\s+/g,'\\s+')}\\b`));
  if(pattern.test(requirements))return 'supported';
  if(!requirements.trim()||!/\b(?:bac(?: \d+)?|baccalaureat|prepa|preparatoire|bts|dut|licence|bachelor|master|mastere|msc|ingenieur|terminale)\b/.test(requirements))return 'unknown';
  return 'other';
}
const entryLevelLabel=(level:string) => level==='Bac+3'?'une licence (Bac+3)':level;
const paymentClauses = (s:string) => s.split(/\.\s+(?=[A-ZÉÈÀÎÇ])/).map(x=>x.trim().replace(/\.$/,'')).filter(x=>x && !/^(Source|Intitulé source|Année du cursus|Tarif TTC annuel|Échéancier affiché)/.test(x));
export function answerCatalogue(plan:CataloguePlan, published:CatalogueForm[]):CatalogueAnswer {
  if (plan.kind === "subjects" && !isSubjectListQuestion(plan.question) && !isSubjectListQuestion(plan.scope)) return no("Cette question nécessite une preuve adaptée à l’attribut demandé.");
  if (requiresDocumentaryEvidence(plan.question) && !mixedDocumentary(plan.question)) return no('Cette question nécessite une preuve documentaire explicite.');
  const scoped=published.filter(f=>!plan.schoolCodes.length || plan.schoolCodes.includes(f.etablissement.code.toUpperCase()));
  const scope=words(plan.scope), q=norm(plan.question);
  // Prefer exact titles over shared short aliases (e.g. Business Administration vs MBA).
  const full=scoped.filter(f=>has(scope,words(f.nom)));
  const namedSpeciality = (f:CatalogueForm) => ['programmes','subjects'].includes(plan.kind) && f.specialites.some(s=>words(s.nom).length>=4 && has(scope,words(s.nom)));
  const matched=full.length?full:scoped.filter(f=>aliases(f).some(a=>has(scope,a)) || namedSpeciality(f));
  const selected=matched.filter(f=>levels(f,plan.level));
  const matches=plan.level ? selected : matched;
  if(plan.kind==='list') {
    if(matched.length && !matches.length)return no('La formation nommée ne correspond pas au niveau demandé.');
    const domainCandidate=q.match(/\b(?:formations?|filieres?|licences?|masters?)\s+(?:en|de|d['’])\s*([\p{L} ]+?)(?=\s+(?:a|au|aux|chez|pour|sont|proposees|disponibles|en tant)\b|[?.,;]|$)/u)?.[1]?.trim();
    // "formations de niveau supérieur (mastère...)" describes the cycle,
    // not a subject area. Treating "niveau supérieur" as a domain hid valid
    // mastères whenever the NLU rewrote a licence-continuation request.
    const domain=domainCandidate && !/^(?:niveau|cycle|etudes)\b/.test(words(domainCandidate)) ? domainCandidate : null;
    const isGroupOrSchoolDomain=!domain || /^(l |la |le |groupe )?(iit|isa|isb|nau)$/.test(words(domain));
    const postBacOk=(f:CatalogueForm)=>!plan.postBacOnly || ['licence','cycle preparatoire','architecture'].includes(norm(f.niveau||''));
    const matchesScope=(f:CatalogueForm)=>levels(f,plan.level) && postBacOk(f) && (isGroupOrSchoolDomain || has(words(f.nom+' '+(f.description||'')),words(domain!)));
    const list=plan.entryLevel
      ? (matches.length?matches.filter(f=>entryLevelMatch(f,plan.entryLevel!)==='supported'):scoped.filter(f=>matchesScope(f)&&entryLevelMatch(f,plan.entryLevel!)==='supported'))
      : (matches.length?matches:scoped.filter(matchesScope));
    if(!list.length) {
      if(plan.entryLevel) {
        const unclassified=scoped.filter(f=>entryLevelMatch(f,plan.entryLevel!)==='unknown').length;
        const note=unclassified?` ${unclassified} fiche(s) ne précisent pas le niveau d'entrée dans leurs prérequis.`:'';
        return yes(`Le catalogue publié ne confirme pas de formation dont les prérequis correspondent à ${entryLevelLabel(plan.entryLevel)}.${note} L'admission doit être confirmée par l'établissement.`);
      }
      return no('Aucune formation publiée ne correspond à cette sélection.');
    }
    const targetLabel=plan.school?` à l’${plan.school}`:(plan.groupScope==='NAU'?' dans le groupe NAU (IIT, ISA, ISB)':'');
    const levelLabel=plan.postBacOnly?' accessibles après le Bac':'';
    const hint=plan.groupScope==='NAU'?'\nPrécisez une école (IIT, ISA ou ISB) si vous souhaitez filtrer les résultats.':'';
    const countLabel=`${list.length} formation${list.length===1?'':'s'} publiée${list.length===1?'':'s'}`;
    const entryLabel=plan.entryLevel?` dont les prérequis publiés mentionnent ${entryLevelLabel(plan.entryLevel)}`:'';
    const rows=list.map(f=>{
      const base=`- ${source(f)}${f.niveau?' ('+f.niveau+')':''}`;
      return plan.entryLevel?`${base} — ${entryRequirements(f).trim()}`:base;
    });
    const unclassified=plan.entryLevel?scoped.filter(f=>entryLevelMatch(f,plan.entryLevel!)==='unknown').length:0;
    const note=plan.entryLevel?`\nL'admission et l'équivalence de la spécialité du diplôme restent à confirmer par l'établissement.${unclassified?` ${unclassified} fiche(s) du catalogue ne précisent pas explicitement le niveau d'entrée.`:''}`:'';
    return yes(`${countLabel}${levelLabel}${targetLabel}${entryLabel} :\n`+bounded(rows)+note+hint);
  }
  if(['fees','payment'].includes(plan.kind) && !plan.period && /\b20\d{2}\b/.test(q)) return no('Précisez l’année universitaire complète (par exemple 2026-2027) afin de ne pas confondre les tarifs.');
  if(plan.kind==='payment' && !matches.length && plan.school) {
    const available=scoped.flatMap(f=>f.tarifs).filter(t=>!plan.period || periodOf(t.libelle)===plan.period);
    const withPayment=available.filter(t=>t.modalitesPaiement?.trim());
    if(!withPayment.length)return no('Aucune modalité de paiement publiée pour cette sélection. Précisez la formation.');
    const first=paymentClauses(withPayment[0].modalitesPaiement!);
    const shared=first.filter(x=>withPayment.every(t=>paymentClauses(t.modalitesPaiement!).includes(x)));
    if(!shared.length)return no('Les modalités varient selon la formation et le tarif. Précisez la formation, l’année et, si nécessaire, le régime national ou international.');
    const schedule=withPayment.every(t=>/10 tranches mensuelles/.test(t.modalitesPaiement!));
    return yes(`Modalités communes aux ${withPayment.length} tarifs renseignés (${plan.school}) :\n`+shared.map(x=>'- '+x+'.').join('\n')+(schedule?'\n- 10 tranches mensuelles sont indiquées ; leur montant dépend de la formation et de l’année.':'')+'\nPrécisez votre formation pour obtenir son échéancier. Ces conditions ne couvrent pas nécessairement les tarifs non renseignés.');
  }
  if(matches.length!==1) return no(matches.length?'Plusieurs formations correspondent : '+matches.map(source).join(' ; ')+'. Précisez laquelle.':'Précisez le nom de la formation et l’établissement (IIT, ISA ou ISB). Je ne peux pas attribuer une donnée à une formation non identifiée.');
  const f=matches[0], title=source(f);
  if(plan.kind==='duration')return f.duree?yes(`${title} : durée du cursus ${f.duree}.`):no(`${title} : durée non renseignée.`);
  if(plan.kind==='detail')return f.description?yes(`${title}\n${f.description}`):no(`${title} : description non renseignée.`);
  if(plan.kind==='conditions') {
    const lines=[...new Set([...f.conditionsAdmission.map(c=>c.description),...f.prerequis.map(p=>p.description)])];
    return lines.length?yes(`${title}\n${lines.map(x=>'- '+x).join('\n')}\nAdmission à confirmer par l’établissement.`):no(`${title} : conditions non renseignées.`);
  }
  if(plan.kind==='fees'||plan.kind==='payment') {
    let tariffs=f.tarifs.filter(t=>(!plan.year||yearOf(t.libelle)===plan.year)&&(!plan.period||periodOf(t.libelle)===plan.period));
    // Do not present indicative monthly tuition as a confirmed annual fee, or the inverse.
    const annual=/\b(annuel|annuelle|par an|annual|yearly|per year)\b/.test(q), monthly=/\b(mensuel|mensuelle|par mois|monthly|per month)\b/.test(q);
    if(/\b(national|nationale|tunisien|tunisienne)\b/.test(q)) tariffs=tariffs.filter(t=>/\bnational\b/.test(norm(t.libelle)));
    if(/\b(international|internationale|etranger|etrangere)\b/.test(q)) tariffs=tariffs.filter(t=>/\binternational\b/.test(norm(t.libelle)));
    if(plan.kind==='fees'&&annual)tariffs=tariffs.filter(t=>/\/an\b|annuel|par an/.test(norm(t.libelle)));
    if(plan.kind==='fees'&&monthly)tariffs=tariffs.filter(t=>/\/mois\b|mensuel|par mois/.test(norm(t.libelle)));
    if(!tariffs.length) {
      if (plan.period) {
        const unitScope = annual ? 'au tarif annuel' : monthly ? 'au tarif mensuel' : 'correspondant à la demande';
        const regimeScope = /\b(?:national|nationale|tunisien|tunisienne)\b/.test(q)
          ? ' pour le régime national'
          : /\b(?:international|internationale|etranger|etrangere)\b/.test(q)
            ? ' pour le régime international'
            : '';
        return yes(`${title}\nLe catalogue publié consulté ne contient pas de tarif ${unitScope}${regimeScope} pour l’année universitaire ${plan.period}. Le montant des frais pour cette période ne peut donc pas être confirmé à partir des données disponibles.`);
      }
      return no(`${title} : aucun tarif publié ne confirme le montant pour cette année/période ou unité. Aucun montant n’est estimé.`);
    }
    const lines=tariffs.map(t=>{
      const detail=t.modalitesPaiement||'';
      const origin=detail.match(/^Source\s*:\s*(.+?)(?=\. (?:Intitulé source|Montant affiché|Hypothèse)|$)/s)?.[1];
      const caveat=/devise.*confirmer/i.test(detail)?' (devise à confirmer)':'';
      return `- ${t.libelle} : ${t.montant.toString()}${plan.kind==='payment'?'\n'+(detail||'Modalités non renseignées.'):caveat+(origin?'\n  Référence tarifaire : '+origin:'')}`;
    });
    return yes(`${title}\n`+bounded(lines));
  }
  if(plan.kind==='specialities')return f.specialites.length?yes(`${title}\n`+bounded(f.specialites.map(s=>'- '+s.nom))):no(`${title} : spécialités non renseignées.`);
  const namedSpecs=f.specialites.filter(s=>words(s.nom).length>=4 && has(scope,words(s.nom)));
  const programmes=(namedSpecs.length?namedSpecs:f.specialites).flatMap(s=>s.programmes.map(p=>({s:s.nom,p}))).filter(({p})=>!plan.year||p.annee===plan.year);
  if(!programmes.length)return no(`${title} : aucun programme publié/renseigné pour cette année. Cela ne signifie pas que le cursus n’existe pas.`);
  if(plan.kind==='programmes')return yes(`${title}\n`+bounded(programmes.map(({s,p})=>`- ${s} — ${p.nom}${p.annee?' (année '+p.annee+')':''}`)));
  if(!plan.year && programmes.length>3)return no(`${title} : précisez l’année du cursus pour lister les matières.`);
  const sem=norm(plan.question).match(/\b(?:semestre|semester)\s*([1-9]\d?)\b/)?.[1];
  const lines=programmes.flatMap(({s,p})=>{const ms=(p.programmeMatieres??[]).filter(m=>!sem||m.semestre===Number(sem));return ms.length?[`${s} — ${p.nom} (année ${p.annee??'non renseignée'})`,...ms.map(m=>`- ${m.matiere.nom}${m.semestre?' (S'+m.semestre+')':''}${m.matiere.credits!==null?' — '+m.matiere.credits+' crédits':''}`)]:[]});
  return lines.length?yes(`${title}\n`+bounded(lines)):no(`${title} : aucune matière renseignée pour cette année ou ce semestre.`);
}

/** Level compatibility is a routing hint, never an admission decision. */
export function orientationLevelAllowed(profile:{diplome?:string;niveau?:string;objectifs?:string}, formationLevel:string|null): boolean {
  const l=norm(profile.niveau||''), d=norm(profile.diplome||''), o=norm(profile.objectifs||''), f=norm(formationLevel||'');
  const bacPlus=l.match(/\bbac\s*\+\s*(\d+)\b/);
  const entry=bacPlus?Number(bacPlus[1]):/\b(licence|bachelor)\b/.test(d)?3:/\b(master|mastere|ingenieur)\b/.test(d)?5:/\b(prepa|preparatoire)\b/.test(d)?2:/\b(bac|baccalaureat)\b/.test(l+' '+d)?0:null;
  const graduate=['master','mastere','msc','mba'];
  if(entry===null)return false; // Unknown level: request clarification, not a random shortlist.
  if(entry===0)return ['licence','cycle preparatoire','architecture'].includes(f);
  if(entry<3)return f==='licence'||(entry===2 && f==='ingenieur');
  if(/\b(ingenieur|engineering)\b/.test(o))return f==='ingenieur';
  if(/\b(master|mastere|msc|mba)\b/.test(o))return graduate.includes(f);
  if(/\blicence\b/.test(o))return f==='licence';
  return f==='ingenieur'||graduate.includes(f);
}
