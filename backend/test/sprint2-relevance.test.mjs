import test from 'node:test';
import assert from 'node:assert/strict';
import { cataloguePlan, answerCatalogue } from '../src/orchestration/catalogue-agent.ts';
import { isTeachingLanguageQuestion } from '../src/orchestration/relevance.ts';
import { runReadAgent } from '../src/orchestration/agent-loop.ts';
const questions = [
  "quelle est la langue d'enseignement en Génie Civil?",
  'Quelle est la langue d’enseignement du cycle ingénieur en génie civil à l’IIT de Sfax ?',
  'Quelle est la langue d\'enseignement du Génie Civil IIT ?',
  'Les cours de génie civil sont-ils en français ou en anglais ?',
  'Est-ce que le génie civil à IIT est en français ?',
  'Dans quelle langue sont dispensés les cours de Génie Civil ?',
  'What is the teaching language of Civil Engineering at IIT?',
  'Is Civil Engineering taught in French?',
  'What is the medium of instruction of Civil Engineering?',
  'ما هي لغة التدريس في الهندسة المدنية في IIT؟',
  'هل تدرس الهندسة المدنية بالفرنسية؟',
  'Et la langue d’enseignement ?',
];
for (const q of questions) test(`RAG only: ${q}`, async () => {
  assert.equal(isTeachingLanguageQuestion(q), true);
  const plan = cataloguePlan(q);
  assert.equal(plan, null);
  let called=0;
  const tools = plan ? {catalogue: async()=>assert.fail('unexpected catalogue')} : {rag: async()=>{called++; return {response:'preuve',status:'answered'}}};
  const result = await runReadAgent({question:q, tools, preferred:plan?'catalogue':'rag', strictCatalogue:!!plan, allowSupplement:false, decide:async()=> 'catalogue'});
  assert.equal(called, 1);
  assert.equal(result.chosen[0].response, 'preuve');
});
for (const [q,kind] of [
 ['Quelles sont les matières du génie civil en première année à IIT ?', 'subjects'],
 ['Quelles sont les enseignements du génie civil ?', 'subjects'],
 ['Quels sont les frais du génie civil à IIT ?', 'fees'],
 ['Quelle est la durée du cycle ingénieur en génie civil ?', 'duration'],
 ['Quelles sont les conditions d’admission du génie civil ?', 'conditions'],
 ['Quels sont les modules de français ?', 'subjects'],
 ['Quelles sont les formations proposées par IIT ?', 'list'],
 ['Tarifs et règlement IIT ?', 'fees'],
]) test(`catalogue unchanged: ${q}`,()=>assert.equal(cataloguePlan(q)?.kind,kind));
test('stale subject plan cannot render unrelated catalogue answer',()=>{
 const p=cataloguePlan('Quelles sont les matières du Génie Civil ?');
 assert.equal(answerCatalogue({...p,question:questions[0]},[]).found,false);
});
test('duration of internship is documentary; not degree duration',()=>assert.equal(cataloguePlan('Quelle est la durée du stage de génie civil à IIT ?'),null));

test('documentary policy overrides stale catalogue plan even when model selects catalogue', async()=>{
 const q="quelle est la langue d’enseignement en Génie Civil?";
 const r=await runReadAgent({question:q,tools:{catalogue:async()=>assert.fail('catalogue must not execute'),rag:async()=>({response:'preuve documentaire',status:'answered'})},preferred:'catalogue',strictCatalogue:true,allowSupplement:false,decide:async()=> 'catalogue'});
 assert.deepEqual(r.observations.map(o=>o.tool),['rag']);assert.equal(r.chosen[0].response,'preuve documentaire');
});
test('no unrelated catalogue fallback when RAG unavailable',async()=>{
 const r=await runReadAgent({question:"quelle est la langue d’enseignement en Génie Civil?",tools:{catalogue:async()=>assert.fail('catalogue must not execute')},preferred:'catalogue',strictCatalogue:true,allowSupplement:false,decide:async()=> 'catalogue'});
 assert.equal(r.chosen.length,0);assert.equal(r.observations.length,0);
});
