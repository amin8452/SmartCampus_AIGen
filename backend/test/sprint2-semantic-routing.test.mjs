import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';

const { OrchestrationService } = await import('../dist/orchestration/orchestration.service.js');

const seed = readFileSync(new URL('../prisma/seed.ts', import.meta.url), 'utf8');
const start = seed.indexOf('const catalogue: Record<string, FormationSeed[]> = ');
assert.ok(start >= 0);
const jsonStart = seed.indexOf('{', start), jsonEnd = seed.indexOf('\n};', jsonStart) + 2;
const data = JSON.parse(seed.slice(jsonStart, jsonEnd));
let id = 0;
const forms = Object.entries(data).flatMap(([code, entries]) => entries.map((f) => ({
  id: ++id,
  nom: f.nom,
  niveau: f.niveau ?? null,
  duree: f.duree ?? null,
  description: f.description ?? null,
  etablissement: { code, nom: code },
  prerequis: f.prerequis ? [{ description: f.prerequis }] : [],
  conditionsAdmission: f.admission ? [{ id, description: f.admission }] : [],
  tarifs: (f.tarifs ?? (f.tarif ? [f.tarif] : [])).map((t, tariffId) => ({
    ...t,
    id: tariffId + 1,
    modalitesPaiement: t.modalitesPaiement ?? null,
  })),
  specialites: (f.specialites ?? []).map((s, i) => ({
    id: i + 1,
    nom: s.nom,
    programmes: (s.programmes ?? []).map((p, j) => ({
      id: j + 1,
      nom: p.nom,
      annee: p.annee ?? null,
      programmeMatieres: (p.matieres ?? []).map((m) => ({
        semestre: m.semestre ?? null,
        matiere: { nom: m.nom, credits: m.credits ?? null },
      })),
    })),
  })),
})));

const request = (message, history = []) => ({ conversation_id: 345, message, history });
const understanding = (intent, standaloneQuery, extra = {}) => ({
  intent,
  schoolCodes: [],
  groupScope: null,
  formation: null,
  year: null,
  period: null,
  diploma: null,
  level: null,
  domain: null,
  goal: null,
  standaloneQuery,
  needsClarification: false,
  clarificationQuestion: null,
  confidence: 0.9,
  ...extra,
});

function fixture() {
  const db = {
    formation: {
      findMany: async (args) => forms.filter((f) =>
        !args.where.etablissement || args.where.etablissement.code.in.includes(f.etablissement.code)),
    },
    candidat: { findFirst: async () => null },
    preinscription: { findMany: async () => [] },
    profilAcademique: { findUnique: async () => null },
  };
  const ai = {
    understandTurn: async ({ message }) => {
      const q = message.toLowerCase();
      if (q.includes('bonjour')) return understanding('greeting', message);
      if (q.includes('licence')) return understanding('catalogue', "Quelles conditions d'admission sont publiées à l'IIT pour un diplômé en génie logiciel ?", { schoolCodes: ['IIT'], diploma: 'Licence', domain: 'génie logiciel' });
      if (q.includes('études')) return understanding('topic_opening', "Quelles formations l'IIT propose-t-il ?", { schoolCodes: ['IIT'] });
      if (q.includes('mastère')) return understanding('catalogue', "Quels mastères l'IIT propose-t-il ?", { schoolCodes: ['IIT'] });
      if (q.includes('conditions')) return understanding('document', "Quelles sont les conditions d'admission du Mastère Industrie V4.0 à l'IIT ?", { schoolCodes: ['IIT'], formation: 'Mastère Industrie V4.0' });
      if (q.includes('frais')) return understanding('catalogue', "Quels sont les frais du Mastère Industrie V4.0 à l'IIT pour 2026-2027 ?", { schoolCodes: ['IIT'], formation: 'Mastère Industrie V4.0', period: '2026-2027' });
      return understanding('general', message);
    },
    generateResponse: async () => ({ response: 'Bonjour ! Que souhaitez-vous savoir ?', model: 'qwen3.5:4b', status: 'answered', sources: [] }),
  };
  return new OrchestrationService(db, ai);
}

test('multi-turn study dialogue includes all post-licence routes before narrowing to a mastère', async () => {
  const service = fixture();
  const history = [];
  const turns = [
    'Bonjour, je m’appelle Amine.',
    'Je veux parler des études à l’IIT.',
    'J’ai une licence en génie logiciel et je souhaite poursuivre mes études.',
    'Quels mastères l’IIT propose-t-il ?',
    'Quelles sont les conditions d’admission pour cette formation ?',
    'Et les frais pour ce même mastère, pour 2026-2027 ?',
  ];
  const answers = [];
  for (const message of turns) {
    const result = await service.dispatch(request(message, [...history]));
    answers.push(result.response);
    history.push({ role: 'user', content: message }, { role: 'assistant', content: result.response });
  }

  assert.match(answers[1], /13 formations publiées à l’IIT/i);
  assert.match(answers[2], /6 formations publiées à l’IIT/);
  for (const name of ['Génie Informatique', 'Génie Civil', 'Génie Industriel', 'Génie Mécanique', 'Génie des Procédés', 'Mastère Industrie V4.0']) assert.match(answers[2], new RegExp(name));
  assert.match(answers[3], /1 formation publiée à l’IIT/);
  assert.match(answers[3], /Mastère Industrie V4\.0 — IIT/);
  assert.doesNotMatch(answers[3], /Génie Informatique/);
  assert.match(answers[4], /Mastère Industrie V4\.0 — IIT/);
  assert.match(answers[4], /Licence/i);
  assert.match(answers[5], /Mastère Industrie V4\.0 — IIT/);
  assert.match(answers[5], /2026-2027/);
  assert.doesNotMatch(answers[5], /ISB|Droit des Affaires/);
});

test('a general question about conditions stays out of the university catalogue', async () => {
  const service = fixture();
  const result = await service.dispatch(request('Quelles conditions faut-il pour louer un appartement ?'));
  assert.doesNotMatch(result.response, /Précisez le nom de la formation et l’établissement/i);
});
