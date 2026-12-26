import test from 'node:test';
import assert from 'node:assert/strict';
import {parseFutureSlot,appointmentEmails,formatTunis} from '../src/admissions/appointment.ts';
import {proposeInterviewBank,selectInterviewQuestions} from '../src/admissions/interview-bank.ts';
const now=new Date('2026-12-14T00:00:00Z');
test('date comes from actual ISO slot timezone',()=>{
 const d=parseFutureSlot('2026-12-15T10:30:00+01:00',now);
 assert.equal(d.toISOString(),'2026-12-15T09:30:00.000Z');assert.equal(parseFutureSlot('2026-12-15T10:30:00.123456+01:00',now).toISOString(),'2026-12-15T09:30:00.123Z');assert.match(formatTunis(d),/10:30/);
 assert.throws(()=>parseFutureSlot('2026-12-15T10:30',now));assert.throws(()=>parseFutureSlot('2026-12-13T10:00:00Z',now));
});
test('two distinct idempotency keys and exact appointment time',()=>{
 const d=parseFutureSlot('2026-12-15T10:30:00+01:00',now);
 const jobs=appointmentEmails(12,'Génie Informatique',d,'c@example.test','r@example.test');
 assert.deepEqual(jobs.map(j=>j.eventKey),['appointment:12:candidate','appointment:12:staff']);
 assert.deepEqual(jobs.map(j=>j.recipient),['c@example.test','r@example.test']);
 assert.ok(jobs.every(j=>j.body.includes('10:30')));
});
test('ten contextual draft questions, 4/3/3',()=>{
 const q=proposeInterviewBank('Génie Informatique','IIT');
 assert.equal(q.length,10);assert.equal(new Set(q.map(x=>x.prompt)).size,10);
 assert.equal(q.filter(x=>x.difficulty==='FACILE').length,4);
 assert.equal(q.filter(x=>x.difficulty==='MOYEN').length,3);
 assert.equal(q.filter(x=>x.difficulty==='DIFFICILE').length,3);
 assert.ok(q.some(x=>x.criteria==='Algorithmique'));assert.ok(q.every(x=>x.reference&&x.criteria));
});
test('selection max 10, stable, no duplicates and difficulty ordering',()=>{
 const questions=Array.from({length:30},(_,i)=>({id:i+1,difficulty:['FACILE','MOYEN','DIFFICILE'][i%3]}));
 const selected=selectInterviewQuestions(questions,17);assert.equal(selected.length,10);
 assert.equal(new Set(selected.map(q=>q.id)).size,10);
 assert.deepEqual(selected,selectInterviewQuestions(questions,17));
 assert.equal(selected[0].difficulty,'FACILE');assert.equal(selected.at(-1).difficulty,'DIFFICILE');
});
