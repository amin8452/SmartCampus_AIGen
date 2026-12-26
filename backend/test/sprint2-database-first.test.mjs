import test from 'node:test';
import assert from 'node:assert/strict';
import { cataloguePlan, documentaryRequest, requiresDocumentarySupplement } from '../src/orchestration/catalogue-agent.ts';
import { runReadAgent } from '../src/orchestration/agent-loop.ts';
for(const [q,kind] of [
  ['Quels sont les frais et la langue d’enseignement en Génie Civil à IIT ?', 'fees'],
  ['Quelle est la langue d’enseignement et la durée du Génie Civil ?', 'duration'],
  ['Quels sont les tarifs et le règlement du Génie Civil à IIT ?', 'fees'],
]) test('mixed: '+q,()=>{
 const plan=cataloguePlan(q); assert.equal(plan?.kind,kind); assert.equal(requiresDocumentarySupplement(q,plan),true);
 const request=documentaryRequest({message:q,history:[]},plan);
 assert.equal(request.history.at(-1).content,q); assert.ok(!/tarifs|frais/.test(request.message));
});
test('mixed must read both even if catalogue abstains or agent stops',async()=>{
 const r=await runReadAgent({question:'tarifs et langue',preferred:'catalogue',strictCatalogue:true,allowSupplement:true,requiredSupplement:true,tools:{catalogue:async()=>({response:'non renseigné',status:'insufficient_evidence'}),rag:async()=>({response:'preuve',status:'answered'})},decide:async()=> 'stop'});
 assert.deepEqual(r.observations.map(o=>o.tool),['catalogue','rag']); assert.equal(r.chosen.length,1);
});
test('pure question stays protected against unrelated catalogue',()=>{
 assert.equal(cataloguePlan("Quelle est la langue d'enseignement en Génie Civil?"),null);
 assert.equal(cataloguePlan('Quelle est la durée du stage de génie civil ?'),null);
 assert.equal(cataloguePlan('Quels sont les objectifs du génie civil ?'),null);
 assert.equal(cataloguePlan('Quelles sont les matières du génie civil ?')?.kind,'subjects');
});
