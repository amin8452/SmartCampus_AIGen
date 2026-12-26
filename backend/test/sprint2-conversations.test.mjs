import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';

const base = existsSync(new URL('../dist/orchestration/orchestration.service.js', import.meta.url))
  ? '../dist/orchestration/'
  : '../dist/src/orchestration/';
const { OrchestrationService } = await import(base + 'orchestration.service.js');

const seed = readFileSync(new URL('../prisma/seed.ts', import.meta.url), 'utf8');
const start = seed.indexOf('const catalogue: Record<string, FormationSeed[]> = ');
assert.ok(start >= 0);
const jsonStart = seed.indexOf('{', start), jsonEnd = seed.indexOf('\n};', jsonStart) + 2;
const data = JSON.parse(seed.slice(jsonStart, jsonEnd));
let id = 0, tariffId = 0, progId = 0;
const forms = Object.entries(data).flatMap(([code, fs]) => fs.map(f => ({
  id: ++id, nom: f.nom, niveau: f.niveau ?? null, duree: f.duree ?? null, description: f.description ?? null,
  etablissement: { code, nom: code }, prerequis: f.prerequis ? [{ description: f.prerequis }] : [],
  conditionsAdmission: f.admission ? [{ id, description: f.admission }] : [],
  tarifs: (f.tarifs ?? (f.tarif ? [f.tarif] : [])).map(t => ({ ...t, id: ++tariffId, modalitesPaiement: t.modalitesPaiement ?? null })),
  specialites: (f.specialites ?? []).map((s, i) => ({
    id: i + 1, nom: s.nom,
    programmes: (s.programmes ?? []).map(p => ({
      id: ++progId, nom: p.nom, annee: p.annee ?? null,
      programmeMatieres: (p.matieres ?? []).map(m => ({ semestre: m.semestre ?? null, matiere: { nom: m.nom, credits: m.credits ?? null } })),
    })),
  })),
})));

function fixture({ ragStatus = 'answered', ragText = 'RAG MOCK', nlu } = {}) {
  const ragCalls = [];
  const nluCalls = [];
  const db = {
    formation: {
      findMany: async args => forms.filter(f => !args.where.etablissement || args.where.etablissement.code.in.includes(f.etablissement.code)),
    },
    candidat: { findFirst: async () => null },
    preinscription: { findMany: async () => [] },
    profilAcademique: { findUnique: async () => null },
  };
  const ai = {
    generateResponse: async r => {
      ragCalls.push(r);
      return { response: ragText, model: 'qwen3:1.7b', status: ragStatus, sources: [] };
    },
    understandTurn: nlu ? async input => { nluCalls.push(input); return nlu(input); } : undefined,
  };
  return { svc: new OrchestrationService(db, ai), ragCalls, nluCalls };
}

async function runConversation(svc, messages, conversationId = 1) {
  const history = [];
  const turns = [];
  for (const message of messages) {
    const res = await svc.dispatch({ conversation_id: conversationId, message, history: [...history] });
    turns.push({ user: message, assistant: res.response, status: res.status });
    history.push({ role: 'user', content: message }, { role: 'assistant', content: res.response });
  }
  return turns;
}

test('Scenario 1: NAU typo + bachelier listing -> narrow to IIT Sfax (zero fallback)', async () => {
  const { svc, ragCalls } = fixture();
  const turns = await runConversation(svc, [
    'onjour je veux savoir les fillieres de NAU en tant que bachelier',
    "je parle de l'iit sfax",
  ]);
  assert.equal(turns[0].status, 'answered');
  assert.match(turns[0].assistant, /accessibles après le Bac/);
  assert.match(turns[0].assistant, /groupe NAU/);
  assert.match(turns[0].assistant, /Précisez une école \(IIT, ISA ou ISB\)/);

  assert.equal(turns[1].status, 'answered');
  assert.match(turns[1].assistant, /à IIT/);
  assert.doesNotMatch(turns[1].assistant, /— ISB/);
  assert.doesNotMatch(turns[1].assistant, /— ISA/);
  assert.equal(ragCalls.length, 0);
});

test('Scenario 2: genie logiciel graduate recommends Genie Informatique, NOT Genie Civil/Industriel', async () => {
  const { svc } = fixture();
  const turns = await runConversation(svc, [
    'Je suis jeune diplômé en génie logiciel',
    'licence',
    'Bac+3',
    'Devenir  ingenieur',
  ]);
  assert.match(turns[0].assistant, /génie logiciel/i);
  assert.match(turns[1].assistant, /niveau/i);
  assert.match(turns[2].assistant, /objectif/i);
  const final = turns[3].assistant;
  assert.match(final, /Votre profil correspond surtout à \*\*Génie Informatique\*\*/);
  assert.doesNotMatch(final, /Génie Civil —/);
  assert.doesNotMatch(final, /Génie Industriel —/);
  assert.doesNotMatch(final, /Intérêts : genie\./);
  assert.match(final, /Domaine: génie logiciel/i);
  assert.match(final, /Niveau: Bac\+3/);
});

test('Scenario 3: orientation no_match exposes profile and understands bare "bac+3" retry', async () => {
  const { svc } = fixture();
  const turns = await runConversation(svc, [
    'Je souhaite une orientation universitaire',
    'Bac',
    'Bac',
    'informatique',
    'etre ingenieur',
  ]);
  // With Bac + informatique + etre ingenieur, if no_match happens it must show profile;
  // here check the explicit no_match -> "bac+3" recovery using an unknown initial level.
  assert.ok(turns.length === 5);

  const retryTurns = await runConversation(svc, [
    'Je souhaite une orientation universitaire',
    'Diplôme étranger',
    'en cours',
    'informatique',
    'etre ingenieur',
    'bac+3',
  ], 2);
  assert.match(retryTurns[4].assistant, /Aucun parcours publié ne correspond/);
  assert.match(retryTurns[4].assistant, /Profil utilisé :/);
  assert.match(retryTurns[5].assistant, /Génie Informatique/);
  assert.doesNotMatch(retryTurns[5].assistant, /Que souhaitez-vous savoir sur « bac\+3 »/);
});

test('Scenario 4: consecutive abstentions never repeat the exact same fallback text', async () => {
  const { svc } = fixture({
    ragStatus: 'insufficient_evidence',
    ragText: 'Je ne trouve pas de source publiée qui confirme cette information. De quelle formation et de quelle période parlez-vous ?',
  });
  const turns = await runConversation(svc, [
    'Quelle est la politique de parking souterrain du campus ?',
    'Et les horaires de la cafétéria ?',
    'Et la couleur des casiers ?',
  ]);
  assert.notEqual(turns[0].assistant, turns[1].assistant);
  assert.notEqual(turns[1].assistant, turns[2].assistant);
  assert.match(turns[1].assistant, /IIT, ISA ou ISB/);
  assert.match(turns[2].assistant, /éviter de tourner en rond/);
});

test('Scenario 5: 3-turn catalogue continuity remembers formation and school on turn 3', async () => {
  const { svc, ragCalls } = fixture();
  const turns = await runConversation(svc, [
    'Quelles sont les matières de Génie Civil à l’IIT ?',
    '2ème année',
    'et les frais ?',
  ]);
  assert.equal(turns[0].status, 'answered');
  assert.match(turns[1].assistant, /Génie Civil — IIT/);
  assert.match(turns[2].assistant, /Génie Civil — IIT/);
  assert.equal(ragCalls.length, 0);
});

test('Scenario 6: structured NLU layer routes natural/darija phrasing cleanly when deterministic misses', async () => {
  const { svc, nluCalls, ragCalls } = fixture({
    nlu: () => ({
      intent: 'catalogue',
      schoolCodes: ['ISA'],
      groupScope: null,
      formation: 'Architecture',
      year: null,
      period: null,
      diploma: null,
      level: null,
      domain: null,
      goal: null,
      standaloneQuery: "Quelle est la durée de la formation Architecture à l'ISA ?",
      needsClarification: false,
      clarificationQuestion: null,
      confidence: 0.92,
    }),
  });
  const res = await svc.dispatch({
    conversation_id: 99,
    message: '9adeh snin ya9raw f architecture ?',
    history: [],
  });
  assert.equal(nluCalls.length, 1);
  assert.equal(ragCalls.length, 0);
  assert.match(res.response, /6 ans/);
});
