import test from 'node:test';
import assert from 'node:assert/strict';
import {runReadAgent} from '../src/orchestration/agent-loop.ts';
const ok=response=>({response,status:'answered'});
const no=response=>({response,status:'insufficient_evidence'});
test('select tool then see observation and decide next',async()=>{
 const decisions=[],calls=[];
 const r=await runReadAgent({question:'tarifs et règlement',preferred:'catalogue',strictCatalogue:true,allowSupplement:true,
 tools:{catalogue:async()=>{calls.push('catalogue');return ok('100 EUR');},rag:async()=>{calls.push('rag');return ok('règlement [1]');}},
 decide:async x=>{decisions.push(x);return x.observations.length?'rag':'catalogue';}});
 assert.deepEqual(calls,['catalogue','rag']);assert.equal(decisions[1].observations[0].excerpt,'100 EUR');assert.equal(r.chosen.length,2);
});
test('model cannot call a write or arbitrary command',async()=>{
 let count=0;const r=await runReadAgent({question:'test',preferred:'rag',strictCatalogue:false,allowSupplement:false,
 tools:{rag:async()=>{count++;return ok('citations');}},decide:async()=>({tool:'reserve',id:123})});
 assert.equal(count,1);assert.equal(r.fallback,true);
});
test('tool selection failure recovers with other authorised tool',async()=>{
 const calls=[];const r=await runReadAgent({question:'détail documentaire',preferred:'rag',strictCatalogue:false,allowSupplement:false,
 tools:{rag:async()=>{calls.push('rag');throw Error('offline');},catalogue:async()=>{calls.push('catalogue');return ok('fiche');}},
 decide:async x=>x.allowed[0]==='rag'?'rag':x.allowed[0]});
 assert.deepEqual(calls,['rag','catalogue']);assert.equal(r.chosen[0].response,'fiche');
});
test('strict published facts never fall back to old document',async()=>{
 const r=await runReadAgent({question:'tarif 2030',preferred:'catalogue',strictCatalogue:true,allowSupplement:false,
 tools:{catalogue:async()=>no('non renseigné'),rag:async()=>{throw Error('must not call');}},decide:async()=> 'rag'});
 assert.deepEqual(r.observations.map(o=>o.tool),['catalogue']);assert.equal(r.chosen.length,0);
});
test('disabled tools are never reached; no loop',async()=>{
 const r=await runReadAgent({question:'x',preferred:'catalogue',strictCatalogue:false,allowSupplement:true,tools:{},decide:async()=>{throw Error('must not call');}});
 assert.equal(r.observations.length,0);
});
test('stop allowed after observation, no duplicate calls',async()=>{
 let n=0;const r=await runReadAgent({question:'x',preferred:'catalogue',strictCatalogue:false,allowSupplement:true,
 tools:{catalogue:async()=>{n++;return ok('cat')},rag:async()=>{n++;return ok('rag')}},
 decide:async x=>x.canStop?'stop':'catalogue'});
 assert.equal(n,1);assert.equal(r.chosen.length,1);
});
