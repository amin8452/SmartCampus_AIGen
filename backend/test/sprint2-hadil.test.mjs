import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
// Run after npm run build. The same compiled service is exercised with in-memory doubles.
const base = existsSync(new URL('../dist/orchestration/orchestration.service.js',import.meta.url)) ? '../dist/orchestration/' : '../dist/src/orchestration/';
const {OrchestrationService} = await import(base+'orchestration.service.js');
const {cataloguePlan,answerCatalogue,orientationLevelAllowed}=await import(base+'catalogue-agent.js');
const seed=readFileSync(new URL('../prisma/seed.ts',import.meta.url),'utf8');
const start=seed.indexOf('const catalogue: Record<string, FormationSeed[]> = ');
assert.ok(start>=0);
const jsonStart=seed.indexOf('{',start), jsonEnd=seed.indexOf('\n};',jsonStart)+2;
const data=JSON.parse(seed.slice(jsonStart,jsonEnd));
let id=0, tariffId=0, progId=0;
const forms=Object.entries(data).flatMap(([code,fs])=>fs.map(f=>({
  id:++id, nom:f.nom, niveau:f.niveau??null, duree:f.duree??null, description:f.description??null,
  etablissement:{code,nom:code}, prerequis:f.prerequis?[{description:f.prerequis}]:[],
  conditionsAdmission:f.admission?[{id,description:f.admission}]:[],
  tarifs:(f.tarifs??(f.tarif?[f.tarif]:[])).map(t=>({...t,id:++tariffId,modalitesPaiement:t.modalitesPaiement??null})),
  specialites:(f.specialites??[]).map((s,i)=>({id:i+1,nom:s.nom,programmes:(s.programmes??[]).map(p=>({id:++progId,nom:p.nom,annee:p.annee??null,programmeMatieres:(p.matieres??[]).map(m=>({semestre:m.semestre??null,matiere:{nom:m.nom,credits:m.credits??null}}))}))})),
})));
const req=(message,history=[])=>({conversation_id:1,message,history});
function fixture(){
  const queries=[], rag=[];
  const db={formation:{findMany:async args=>{queries.push(args);return forms.filter(f=>!args.where.etablissement||args.where.etablissement.code.in.includes(f.etablissement.code));}},
    candidat:{findFirst:async ({where})=>where.userId===42?{id:1}:null},
    preinscription:{findMany:async args=>{assert.equal(args.where.candidat.userId,42);return [];}},
    profilAcademique:{findUnique:async()=>null}};
  const ai={generateResponse:async r=>{rag.push(r);return {response:'RAG MOCK',model:'qwen3:1.7b',status:'answered',sources:[]};}};
  return {svc:new OrchestrationService(db,ai),queries,rag};
}
const lookup=(q,h=[])=>{const p=cataloguePlan(q,h);assert.ok(p,q);return answerCatalogue(p,forms);};
// One suite uses only actual reference seed values, not a running database.
test('list ISB all 18, not IIT/ISA',()=>{const r=lookup("Quelles sont les formations disponibles à l’ISB ?");assert.ok(r.found);assert.match(r.response,/18 formation/);assert.doesNotMatch(r.response,/Génie Informatique|Architecture — ISA/);});
test('IIT licences only',()=>{const r=lookup("Quelles sont les licences proposées à l’IIT ?");assert.match(r.response,/6 formation/);assert.doesNotMatch(r.response,/Génie Informatique — IIT/);});
test('annual ISB exact year and period',()=>{const r=lookup("Quels sont les frais de scolarité en première année de Business Administration à l’ISB pour 2026-2027 ?");assert.ok(r.found);assert.match(r.response,/10712/);assert.match(r.response,/devise à confirmer/);assert.doesNotMatch(r.response,/11248|11809|EUR|TND/);});
test('unknown period does not invent a tariff',()=>{const r=lookup("Tarif Business Administration ISB année 1 pour 2028-2029 ?");assert.equal(r.found,false);assert.doesNotMatch(r.response,/10712/);});
test('no unsupported annual conversion for IIT',()=>{assert.equal(lookup('Tarif annuel Génie Informatique IIT année 1 ?').found,false);});
test('no published tariff for unknown mapping',()=>{assert.equal(lookup('Tarif Master of Science (MSc) in Finance ISB année 1 ?').found,false);});
test('ISA duration',()=>{assert.match(lookup("Combien d’années dure la formation Architecture à l’ISA ?").response,/6 ans/);});
test('ISB payment common clauses',()=>{const r=lookup("Quelles sont les modalités de paiement à l’ISB ?");assert.ok(r.found);for(const x of [/800/,/10 tranches mensuelles/,/4 échéances de 25 %/,/20\/10\/2026/,/Devise/])assert.match(r.response,x);assert.doesNotMatch(r.response,/10712|991/);});
test('ISA year 1 subjects and missing year 6',()=>{const first=lookup('Quelles sont les matières en première année Architecture ISA ?');assert.ok(first.found);assert.equal(first.response.split('\n').filter(x=>x.startsWith('- ')).length,15);assert.equal(lookup('Matières sixième année Architecture ISA ?').found,false);});
test('admission prerequisites and specialties',()=>{assert.match(lookup('Conditions d’admission Génie Informatique IIT ?').response,/licence/i);assert.match(lookup('Spécialités Génie Informatique IIT ?').response,/GLID/i);});
test('follow-up year does not reuse previous amount',()=>{const r=lookup('Et en deuxième année ?', [{role:'user',content:'Tarif Business Administration ISB première année 2026-2027 ?'}]);assert.match(r.response,/11248/);assert.doesNotMatch(r.response,/10712/);});
test('unknown programme and school mismatch',()=>{assert.equal(lookup('Durée Génie Informatique ISB ?').found,false);assert.equal(lookup('Quelles sont les formations en médecine à ISB ?').found,false);});
test('level selection for bac, bac+2, bac+3 and master',()=>{assert.equal(orientationLevelAllowed({diplome:'Bac',niveau:'Bac',objectifs:'devenir ingénieur'},'Ingénieur'),false);assert.equal(orientationLevelAllowed({diplome:'Prépa',niveau:'Bac+2'},'Ingénieur'),true);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'cycle ingénieur'},'Licence'),false);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'cycle ingénieur'},'Ingénieur'),true);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'master'},'Mastère'),true);});
test('actual service direct catalogue, filter publication and validity, no RAG',async()=>{const {svc,queries,rag}=fixture();const r=await svc.dispatch(req('Quelles sont les formations disponibles à ISB ?'));assert.match(r.response,/18 formation/);assert.equal(rag.length,0);assert.equal(queries.length,1);assert.equal(queries[0].where.statut,'PUBLIE');assert.deepEqual(queries[0].where.etablissement.code.in,['ISB']);assert.equal(queries[0].select.tarifs.where.statutPublication,'PUBLIE');assert.equal(queries[0].select.tarifs.where.AND.length,2);});
test('greeting and documentary fallback are distinct',async()=>{const {svc,queries,rag}=fixture();const hello=await svc.dispatch(req('Bonjour, comment peux-tu m’aider ?'));assert.match(hello.response,/SmartCampus AI/);assert.equal(queries.length,0);assert.equal(rag.length,0);assert.equal((await svc.dispatch(req('Explique le règlement selon le document officiel.'))).response,'RAG MOCK');assert.equal(rag.length,1);});
test('visitor cannot execute actions, candidate proposals are read-only',async()=>{const {svc,queries,rag}=fixture();for(const action of ['préinscription','équivalence','entretien','rendez-vous'])assert.match((await svc.dispatch(req('Je souhaite faire une '+action))).response,/Connectez-vous/);assert.match((await svc.dispatch(req('Je veux faire une préinscription'),99)).response,/candidats actifs/);const proposal=await svc.dispatch(req('Je veux faire une préinscription'),42);assert.match(proposal.response,/Aucun changement/);assert.match((await svc.dispatch(req('Je confirme',[{role:'assistant',content:proposal.response}]),42)).response,/aucune écriture/);assert.equal(rag.length,0);assert.equal(queries.length,0);});
test('orientation from actual seed: bac+3 engineering',async()=>{const {svc}=fixture();const r=await svc.orientation({diplome:'Licence en informatique',niveau:'Bac+3',domaine:'Intelligence artificielle',objectifs:'Poursuivre un cycle ingénieur en informatique'});assert.equal(r.status,'shortlist');assert.equal(r.recommendations[0].formation,'Génie Informatique');assert.ok(r.recommendations.every(f=>f.niveau==='Ingénieur'));});
test('orientation multi-turn for visitor, bac profile',async()=>{const {svc}=fixture();const history=[];for(const [i,msg] of ['Je souhaite une orientation universitaire','Baccalauréat informatique','Bac','Informatique','Devenir ingénieur en intelligence artificielle'].entries()){const r=await svc.dispatch(req(msg,history));history.push({role:'user',content:msg},{role:'assistant',content:r.response});if(i===4){assert.match(r.response,/Licence en Big Data/);assert.doesNotMatch(r.response,/Génie Informatique —/);}else assert.match(r.response,/\?/);}});
test('configuration allowlist and disabled tool cannot reach DB/RAG',async()=>{const oldTools=process.env.AGENT_TOOLS,oldSources=process.env.AGENT_SOURCES;try{process.env.AGENT_TOOLS='orientation,rag,unknown';process.env.AGENT_SOURCES='documents,catalogue,secret';const {svc,queries,rag}=fixture();assert.deepEqual(svc.config().tools,['rag']);assert.deepEqual(svc.config().sources,['documents','catalogue']);assert.match((await svc.dispatch(req('Tarif Business Administration ISB ?'))).response,/désactivée/);assert.equal((await svc.orientation({})).status,'disabled');assert.equal(queries.length,0);assert.equal(rag.length,0);process.env.AGENT_SOURCES='catalogue';assert.equal((await svc.dispatch(req('Explique le règlement.'))).status,'insufficient_evidence');}finally{for(const [k,v] of [['AGENT_TOOLS',oldTools],['AGENT_SOURCES',oldSources]])if(v===undefined)delete process.env[k];else process.env[k]=v;}});

test('general knowledge may be enabled for an autonomous query, never for a documentary attribute',async()=>{
  const {svc,rag}=fixture();
  await svc.dispatch(req('Quelle est la capitale du Japon ?'));
  assert.equal(rag.at(-1).allow_general,true);
  await svc.dispatch(req('Quelle est la langue d’enseignement en Génie Civil ?'));
  assert.equal(rag.at(-1).allow_general,false);
});
