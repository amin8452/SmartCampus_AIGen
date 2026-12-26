// Pure catalogue regression coverage extracted from the existing Hadil suite.
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {cataloguePlan,answerCatalogue,orientationLevelAllowed} from '../src/orchestration/catalogue-agent.ts';
import {extractLevelHint} from '../src/orchestration/conversation-state.ts';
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
const lookup=(q,h=[])=>{const p=cataloguePlan(q,h);assert.ok(p,q);return answerCatalogue(p,forms);};
// One suite uses only actual reference seed values, not a running database.
test('list ISB all 18, not IIT/ISA',()=>{const r=lookup("Quelles sont les formations disponibles à l’ISB ?");assert.ok(r.found);assert.match(r.response,/18 formation/);assert.doesNotMatch(r.response,/Génie Informatique|Architecture — ISA/);});
test('IIT licences only',()=>{const r=lookup("Quelles sont les licences proposées à l’IIT ?");assert.match(r.response,/6 formation/);assert.doesNotMatch(r.response,/Génie Informatique — IIT/);});
test('after a licence, list all IIT pathways whose published prerequisites accept it',()=>{const query="Quelles formations l'IIT propose-t-il après une licence ?";const hint=extractLevelHint(query);assert.equal(hint.catalogLevel,null);assert.equal(hint.entryLevel,'Bac+3');const r=lookup(query);assert.match(r.response,/6 formations publiées à l’IIT/);for(const name of ['Génie Informatique','Génie Civil','Génie Industriel','Génie Mécanique','Génie des Procédés','Mastère Industrie V4.0'])assert.match(r.response,new RegExp(name));assert.match(r.response,/prérequis publiés mentionnent une licence/);assert.doesNotMatch(r.response,/Licence en Réseaux et Cybersécurité/);});
test('an explicit mastère request still filters to mastères only',()=>{const r=lookup("Quels mastères l'IIT propose-t-il après une licence ?");assert.match(r.response,/1 formation publiée/);assert.match(r.response,/Mastère Industrie V4.0/);assert.doesNotMatch(r.response,/Génie Informatique/);});
test('an explicit engineering-cycle request filters to engineering formations open after licence',()=>{const r=lookup("Quelles formations d'ingénieur l'IIT propose-t-il après une licence ?");assert.match(r.response,/5 formations publiées/);assert.match(r.response,/Génie Informatique/);assert.match(r.response,/Génie des Procédés/);assert.doesNotMatch(r.response,/Mastère Industrie V4.0/);});
test('already earned master or engineering degree is an entry qualification, not a target cycle',()=>{for(const q of ["J'ai un master et je souhaite poursuivre mes études à l'IIT.","Je suis titulaire d'un mastère et je cherche les suites possibles à l'IIT.","Je suis ingénieur diplômé et je veux connaître les formations accessibles après mon diplôme à l'IIT."]){const hint=extractLevelHint(q);assert.equal(hint.catalogLevel,null,q);assert.equal(hint.entryLevel,'Bac+5',q);}});
test('an explicit master target remains a master-cycle request',()=>{const hint=extractLevelHint("Quels mastères l'IIT propose-t-il après une licence ?");assert.equal(hint.catalogLevel,'master');assert.equal(hint.entryLevel,'Bac+3');});
test('annual ISB exact year and period',()=>{const r=lookup("Quels sont les frais de scolarité en première année de Business Administration à l’ISB pour 2026-2027 ?");assert.ok(r.found);assert.match(r.response,/10712/);assert.match(r.response,/devise à confirmer/);assert.doesNotMatch(r.response,/11248|11809|EUR|TND/);});
test('unknown period gives a grounded absence and does not invent a tariff',()=>{const r=lookup("Tarif Business Administration ISB année 1 pour 2028-2029 ?");assert.equal(r.found,true);assert.match(r.response,/ne contient pas de tarif/i);assert.doesNotMatch(r.response,/10712/);});
test('no unsupported annual conversion for IIT',()=>{assert.equal(lookup('Tarif annuel Génie Informatique IIT année 1 ?').found,false);});
test('no published tariff for unknown mapping',()=>{assert.equal(lookup('Tarif Master of Science (MSc) in Finance ISB année 1 ?').found,false);});
test('ISA duration',()=>{assert.match(lookup("Combien d’années dure la formation Architecture à l’ISA ?").response,/6 ans/);});
test('ISB payment common clauses',()=>{const r=lookup("Quelles sont les modalités de paiement à l’ISB ?");assert.ok(r.found);for(const x of [/800/,/10 tranches mensuelles/,/4 échéances de 25 %/,/20\/10\/2026/,/Devise/])assert.match(r.response,x);assert.doesNotMatch(r.response,/10712|991/);});
test('ISA year 1 subjects and missing year 6',()=>{const first=lookup('Quelles sont les matières en première année Architecture ISA ?');assert.ok(first.found);assert.equal(first.response.split('\n').filter(x=>x.startsWith('- ')).length,15);assert.equal(lookup('Matières sixième année Architecture ISA ?').found,false);});
test('admission prerequisites and specialties',()=>{assert.match(lookup('Conditions d’admission Génie Informatique IIT ?').response,/licence/i);assert.match(lookup('Spécialités Génie Informatique IIT ?').response,/GLID/i);});
test('follow-up year does not reuse previous amount',()=>{const r=lookup('Et en deuxième année ?', [{role:'user',content:'Tarif Business Administration ISB première année 2026-2027 ?'}]);assert.match(r.response,/11248/);assert.doesNotMatch(r.response,/10712/);});
test('unknown programme and school mismatch',()=>{assert.equal(lookup('Durée Génie Informatique ISB ?').found,false);assert.equal(lookup('Quelles sont les formations en médecine à ISB ?').found,false);});
test('level selection for bac, bac+2, bac+3 and master',()=>{assert.equal(orientationLevelAllowed({diplome:'Bac',niveau:'Bac',objectifs:'devenir ingénieur'},'Ingénieur'),false);assert.equal(orientationLevelAllowed({diplome:'Prépa',niveau:'Bac+2'},'Ingénieur'),true);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'cycle ingénieur'},'Licence'),false);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'cycle ingénieur'},'Ingénieur'),true);assert.equal(orientationLevelAllowed({diplome:'Licence',niveau:'Bac+3',objectifs:'master'},'Mastère'),true);});
