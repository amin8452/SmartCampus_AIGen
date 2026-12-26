import test from 'node:test';
import assert from 'node:assert/strict';
import {BANKS} from '../src/admissions/qcm-bank.ts';
import {validateQcm,gradeQcm,qcmReport,proposeInterviewBank,selectInterviewQuestions} from '../src/admissions/interview-bank.ts';
for(const [key,bank] of Object.entries(BANKS))test('Banque '+key,()=>{
 assert.equal(bank.length,10);assert.equal(new Set(bank.map(q=>q.prompt)).size,10);
 assert.deepEqual(['FACILE','MOYEN','DIFFICILE'].map(d=>bank.filter(q=>q.difficulty===d).length),[4,3,3]);
 assert.ok(bank.some(q=>q.questionType==='UNIQUE'));assert.ok(bank.some(q=>q.questionType==='MULTIPLE'));
 for(const q of bank){assert.equal(validateQcm(q).reference,q.reference);assert.equal(gradeQcm(q,q.correctOptions).evaluation,'CORRECT_EXACT');const wrong=q.options.findIndex((_,i)=>!q.correctOptions.includes(i));assert.equal(gradeQcm(q,[wrong]).evaluation,'INCORRECT');}
 const [school,name]=key.split('|');assert.deepEqual(proposeInterviewBank(name,school),bank);
 assert.equal(selectInterviewQuestions(bank.map((q,i)=>({...q,id:i+1})),57).length,10);
});
test('formation inconnue : aucun fallback générique',()=>assert.deepEqual(proposeInterviewBank('Inconnue','IIT'),[]));
test('QCM multiple : exactitude de l’ensemble, pas d’ordre, pas de crédit partiel',()=>{const q={questionType:'MULTIPLE',options:['A','B','C','D'],correctOptions:[0,2]};assert.equal(gradeQcm(q,[2,0]).evaluation,'CORRECT_EXACT');assert.equal(gradeQcm(q,[0]).evaluation,'INCORRECT');assert.equal(gradeQcm(q,[0,1,2]).evaluation,'INCORRECT');for(const a of [[],[0,0],[5],['0'],'0'])assert.throws(()=>gradeQcm(q,a));});
test('choix unique : un seul choix autorisé',()=>{const q={questionType:'UNIQUE',options:['A','B','C','D'],correctOptions:[0]};assert.throws(()=>gradeQcm(q,[0,1]));assert.throws(()=>validateQcm({...q,correctOptions:[0,1]}));assert.throws(()=>validateQcm({...q,options:['A','A','C','D']}));});
test('score déterministe et rapport',()=>{const q=Array.from({length:10},(_,i)=>({prompt:'Q'+i,criteria:'C'+i,evaluation:i<6?'CORRECT_EXACT':'INCORRECT',reason:'test'}));const r=qcmReport(q);assert.equal(r.score,60);assert.equal(r.report.difficultes.length,4);assert.equal(r.report.pointsForts.length,6);assert.equal(r.report.aExaminer,0);});
