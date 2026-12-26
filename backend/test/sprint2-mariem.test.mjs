import assert from 'node:assert/strict';
import test from 'node:test';
import { compareSubjects } from '../src/admissions/equivalence.ts';
import { assess, proposeSubjects, similarities } from '../src/admissions/academic.ts';
const subject=(name,description,skills,credits=5,hours=30)=>({name,description,skills,credits,hours});
test('same hours and credits cannot establish equivalence',()=>{
  assert.equal(compareSubjects([subject('Musique','', '',5,30)],[subject('Algorithmique','', '',5,30)],[[1]]).coverage,0);
});
test('content and competencies support a differently named course',()=>{
  const a=subject('Graphes','graphes parcours arbres','parcours graphe');
  const b=subject('Algorithmique','graphes parcours arbres','parcours graphe');
  assert.equal(compareSubjects([a],[b],[[.95]]).coverage,1);
});
test('matching stays one-to-one',()=>{
  const a=subject('Algorithmique','graphes parcours arbres','parcours graphe');
  assert.equal(compareSubjects([a],[a,a],[[1,1]]).coverage,.5);
});
test('no programme yields no rate',()=>assert.equal(compareSubjects([],[]).coverage,null));
test('subject extraction does not invent missing hours',()=>{
  assert.deepEqual(proposeSubjects('Matière | Crédits | Heures | Contenu\nPython | 4,5 | n/a | Listes'),[{name:'Python',credits:4.5,hours:null,description:'Listes',skills:''}]);
});
test('semantic service errors are not evidence',async()=>{
  const saved=globalThis.fetch;globalThis.fetch=async()=>{throw Error('offline')};
  try {assert.equal(await similarities(['a'],['b']),null); const r=await assess('autre','réponse','critères');assert.equal(r.evaluation,'A_EXAMINER');assert.equal(r.similarity,null);}finally{globalThis.fetch=saved;}
});
test('invalid cosine scores are rejected',async()=>{
  const saved=globalThis.fetch;globalThis.fetch=async()=>({ok:true,json:async()=>({scores:[[2]]})});
  try {assert.equal(await similarities(['a'],['b']),null);}finally{globalThis.fetch=saved;}
});
test('large target corpus preserves ordering in batches',async()=>{
  const saved=globalThis.fetch;let calls=[];globalThis.fetch=async(_,opts)=>{const b=JSON.parse(opts.body);calls.push(b.targets.length);return {ok:true,json:async()=>({scores:b.sources.map(()=>b.targets.map(t=>Number(t)/1000))})}};
  try {const r=await similarities(['a'],Array.from({length:301},(_,i)=>String(i)));assert.deepEqual(calls,[300,1]);assert.equal(r[0][300],.3);}finally{globalThis.fetch=saved;}
});
test('exact normalized answer can be evaluated without AI',async()=>assert.equal((await assess('Quatre !','4','calcul')).evaluation,'CORRECT_EXACT'));
