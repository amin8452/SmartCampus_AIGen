import test from 'node:test';
import assert from 'node:assert/strict';
import {cataloguePlan, answerCatalogue} from '../src/orchestration/catalogue-agent.ts';
import {isTeachingLanguageQuestion} from '../src/orchestration/relevance.ts';
import {normalizeUploadName} from '../src/documents/upload-name.ts';
import {runReadAgent} from '../src/orchestration/agent-loop.ts';
for(const q of ['Est-ce que les cours de génie civil à l’IIT sont entièrement dispensés en allemand ?', 'Les cours de Génie Civil sont-ils en italien ?', 'Is Civil Engineering taught in German at IIT?', 'هل تدرس الهندسة المدنية بالألمانية في IIT؟']) test('language: '+q, async()=>{
 assert.equal(isTeachingLanguageQuestion(q),true);assert.equal(cataloguePlan(q),null);
 const r=await runReadAgent({question:q,tools:{catalogue:async()=>assert.fail('unrelated curriculum'),rag:async()=>({response:'preuve',status:'answered'})},preferred:'catalogue',strictCatalogue:true,allowSupplement:false,decide:async()=> 'catalogue'});
 assert.equal(r.chosen[0].response,'preuve');
});
for(const q of ['Quels sont les horaires des cours de Génie Civil à IIT ?', 'Les cours du Génie Civil sont-ils obligatoires ?', 'Comment sont évalués les modules du Génie Civil ?', 'Are Civil Engineering courses online at IIT?']) test('attribute not list: '+q,()=>assert.equal(cataloguePlan(q),null));
test('real lists retained',()=>{for(const q of ['Quels sont les cours de première année du Génie Civil ?','Matières du Génie Civil IIT','Quels sont les modules de français ?'])assert.equal(cataloguePlan(q)?.kind,'subjects');});
test('UTF8 upload names roundtrip',()=>{for(const n of ['Génie Civil.md','الهندسة المدنية.pdf','Référence — 2026.docx']){assert.equal(normalizeUploadName(Buffer.from(n,'utf8').toString('latin1')),n);assert.equal(normalizeUploadName(n),n);}});
