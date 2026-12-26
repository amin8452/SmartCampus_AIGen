import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, existsSync } from 'node:fs';

const base = existsSync(new URL('../dist/orchestration/orchestration.service.js', import.meta.url))
  ? '../dist/orchestration/'
  : '../dist/src/orchestration/';
const { OrchestrationService } = await import(base + 'orchestration.service.js');
const { cataloguePlan, answerCatalogue, extractPendingSubject } = await import(base + 'catalogue-agent.js');
const { isProfileStatement, orientationFactsFromText, orientationPromptField } = await import(base + 'orientation-context.js');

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

const req = (message, history = []) => ({ conversation_id: 1, message, history });
function fixture() {
  const rag = [];
  const db = {
    formation: { findMany: async args => forms.filter(f => !args.where.etablissement || args.where.etablissement.code.in.includes(f.etablissement.code)) },
    candidat: { findFirst: async () => null },
    preinscription: { findMany: async () => [] },
    profilAcademique: { findUnique: async () => null },
  };
  const ai = { generateResponse: async r => { rag.push(r); return { response: 'RAG MOCK', model: 'qwen3:1.7b', status: 'answered', sources: [] }; } };
  return { svc: new OrchestrationService(db, ai), rag };
}

test('catalogue clarification with French apostrophe recovers year and preserves original qualifiers', () => {
  const history = [
    { role: 'user', content: 'Quelles sont les matières de Génie Civil à l’IIT ?' },
    { role: 'assistant', content: 'Génie Civil — IIT : précisez l’année du cursus pour lister les matières.' },
  ];
  const plan = cataloguePlan('2ème année', history);
  assert.ok(plan);
  assert.equal(plan.kind, 'subjects');
  assert.equal(plan.year, 2);
  assert.match(plan.question, /matières/i);
  assert.match(plan.question, /2ème année/i);
  const res = answerCatalogue(plan, forms);
  assert.equal(res.found, true);
  assert.match(res.response, /Génie Civil — IIT/);
});

test('catalogue clarification preserves annual/national qualifiers from original tariff question', () => {
  const history = [
    { role: 'user', content: 'Quel est le tarif annuel de Business Administration à l’ISB ?' },
    { role: 'assistant', content: 'Précisez l’année universitaire complète (par exemple 2026-2027) afin de ne pas confondre les tarifs.' },
  ];
  const plan = cataloguePlan('1ère année 2026-2027', history);
  assert.ok(plan);
  assert.equal(plan.kind, 'fees');
  assert.equal(plan.year, 1);
  assert.equal(plan.period, '2026-2027');
  assert.match(plan.question, /annuel/i);
});

test('pending subject from short-message clarification is reused on next turn and not attached to unrelated general question', async () => {
  const { svc, rag } = fixture();
  const clarify = await svc.dispatch(req('Architecture ISA'));
  assert.match(clarify.response, /Que souhaitez-vous savoir sur « Architecture ISA » \?/);
  assert.equal(extractPendingSubject([{ role: 'assistant', content: clarify.response }]), 'Architecture ISA');

  const history = [{ role: 'user', content: 'Architecture ISA' }, { role: 'assistant', content: clarify.response }];
  const dur = await svc.dispatch(req('la durée', history));
  assert.match(dur.response, /6 ans/);
  assert.equal(rag.length, 0);

  const lang = await svc.dispatch(req('la langue d’enseignement', history));
  assert.equal(lang.response, 'RAG MOCK');
  assert.match(rag.at(-1).message, /Architecture ISA/);
  assert.equal(rag.at(-1).allow_general, false);

  await svc.dispatch(req('Quelle est la capitale du Japon ?', history));
  assert.equal(rag.at(-1).message, 'Quelle est la capitale du Japon ?');
  assert.equal(rag.at(-1).allow_general, true);
});

test('short imperatives and Arabic prompts are not blocked by the bare-subject clarification', async () => {
  const { svc, rag } = fixture();
  for (const msg of ['définis algorithme', 'calcule 2+2', 'traduis bonjour', 'define recursion', 'solve 2x=4', 'اشرح الذكاء الاصطناعي']) {
    const r = await svc.dispatch(req(msg));
    assert.equal(r.response, 'RAG MOCK', msg);
  }
  assert.equal(rag.length, 6);
});

test('isProfileStatement does not hijack general or documentary questions', async () => {
  assert.equal(isProfileStatement('Je suis jeune diplômé en génie informatique'), true);
  assert.equal(isProfileStatement('Je suis étudiant en informatique, explique-moi ce qu’est un algorithme.'), false);
  assert.equal(isProfileStatement('J’ai une licence, quelle est la différence entre REST et GraphQL ?'), false);
  assert.equal(isProfileStatement('Je suis étudiant, combien coûtent les frais à l’IIT ?'), false);
  assert.equal(isProfileStatement('J’ai une licence en informatique, quelle formation me conseilles-tu ?'), true);

  const { svc, rag } = fixture();
  const r = await svc.dispatch(req('Je suis étudiant en informatique, explique-moi ce qu’est un algorithme.'));
  assert.equal(r.response, 'RAG MOCK');
  assert.equal(rag.at(-1).allow_general, true);
});

test('orientationFactsFromText extracts concise fields and keeps diploma alongside goal', () => {
  const facts = orientationFactsFromText('J’ai une licence en informatique et je veux devenir data scientist');
  assert.match(facts.diplome ?? '', /^licence en informatique$/i);
  assert.equal(facts.domaine, 'informatique');
  assert.equal(facts.objectifs, 'je veux devenir data scientist');

  const bacPlus = orientationFactsFromText('J’ai un Bac+3 en informatique');
  assert.equal(bacPlus.diplome, undefined);
  assert.equal(bacPlus.niveau, 'Bac+3');
  assert.equal(bacPlus.domaine, 'informatique');
});

test('orientation multi-turn does not overwrite earlier domaine when answering objectif', async () => {
  const { svc } = fixture();
  const history = [];
  const t1 = await svc.dispatch(req('Je suis jeune diplômé en génie logiciel', history));
  assert.match(t1.response, /génie logiciel/i);
  assert.equal(orientationPromptField(t1.response), 'diplome');
  history.push({ role: 'user', content: 'Je suis jeune diplômé en génie logiciel' }, { role: 'assistant', content: t1.response });

  const t2 = await svc.dispatch(req('Licence en informatique', history));
  assert.equal(orientationPromptField(t2.response), 'niveau');
  history.push({ role: 'user', content: 'Licence en informatique' }, { role: 'assistant', content: t2.response });

  const t3 = await svc.dispatch(req('Bac+3', history));
  assert.equal(orientationPromptField(t3.response), 'objectifs');
  history.push({ role: 'user', content: 'Bac+3' }, { role: 'assistant', content: t3.response });

  const t4 = await svc.dispatch(req('Devenir architecte en intelligence artificielle', history));
  assert.match(t4.response, /Profil utilisé :/);
  assert.match(t4.response, /Domaine: genie logiciel|Domaine: génie logiciel/i);
  assert.match(t4.response, /Objectif: Devenir architecte en intelligence artificielle/i);
  assert.doesNotMatch(t4.response, /Domaine: Devenir architecte/);
});

test('orientationPromptField ignores non-question assistant messages', () => {
  assert.equal(orientationPromptField('Votre domaine d’intérêt a été pris en compte.'), null);
});
