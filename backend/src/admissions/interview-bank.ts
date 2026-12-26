import { BANKS } from './qcm-bank.js';
export type QcmType = 'UNIQUE' | 'MULTIPLE';
export type BankDraft = {prompt:string;reference:string;criteria:string;difficulty:string;questionType:string;options:string[];correctOptions:number[]};
export function validateQcm(b: {questionType?:unknown;options?:unknown;correctOptions?:unknown}) {
 const {questionType, options, correctOptions}=b;
 if(questionType!=='UNIQUE' && questionType!=='MULTIPLE') throw new Error('Type de QCM invalide');
 if(!Array.isArray(options)||options.length!==4||options.some(x=>typeof x!=='string'||!x.trim()||x.length>500)) throw new Error('Quatre propositions textuelles requises');
 const values=(options as string[]).map(x=>x.trim());
 if(new Set(values.map(x=>x.toLocaleLowerCase())).size!==4)throw new Error('Propositions distinctes requises');
 if(!Array.isArray(correctOptions)||correctOptions.some(x=>!Number.isInteger(x)||x<0||x>=4)||new Set(correctOptions).size!==correctOptions.length)throw new Error('Indices de correction invalides');
 if(questionType==='UNIQUE'?correctOptions.length!==1:correctOptions.length<2||correctOptions.length>3)throw new Error('Nombre de bonnes réponses incompatible avec le type');
 const correct=(correctOptions as number[]).slice().sort((a,b)=>a-b);
 return {questionType,options:values,correctOptions:correct,reference:correct.map(i=>values[i]).join(' ; ')};
}
export function proposeInterviewBank(formation:string,school:string):BankDraft[]{
 return (BANKS as Record<string,BankDraft[]>)[school+'|'+formation]?.map(q=>({...q,options:[...q.options],correctOptions:[...q.correctOptions]}))??[];
}
export function gradeQcm(question:Parameters<typeof validateQcm>[0], answer:unknown){
 const q=validateQcm(question);
 if(!Array.isArray(answer)||!answer.length||answer.some(x=>!Number.isInteger(x)||x<0||x>=4)||new Set(answer).size!==answer.length|| (q.questionType==='UNIQUE' && answer.length!==1))throw new Error('Choix de réponse invalides');
 const chosen=(answer as number[]).slice().sort((a,b)=>a-b);
 const correct=chosen.length===q.correctOptions.length&&chosen.every((x,i)=>x===q.correctOptions[i]);
 return {answer:JSON.stringify(chosen),evaluation:correct?'CORRECT_EXACT':'INCORRECT',reason:correct?'Ensemble exact des bonnes réponses':'Ensemble de choix incorrect'};
}
export function qcmReport(q:{prompt:string;criteria:string;evaluation:string;reason:string}[]){
 const exact=q.filter(x=>x.evaluation==='CORRECT_EXACT').length;
 const score=Math.round(100*exact/q.length);
 return {score,report:{score,exact,total:q.length,aExaminer:0,niveau:score>=80?'Bon niveau':score>=60?'Niveau intermédiaire':'À renforcer',limitation:'Notation tout ou rien par QCM. Le score ne vaut pas admission définitive.',evaluations:q.map(x=>({question:x.prompt,critere:x.criteria,evaluation:x.evaluation,verification:x.reason})),pointsForts:[...new Set(q.filter(x=>x.evaluation==='CORRECT_EXACT').map(x=>x.criteria))],difficultes:q.filter(x=>x.evaluation==='INCORRECT').map(x=>({critere:x.criteria,verification:x.reason}))}};
}
export function selectInterviewQuestions<T extends {id:number; difficulty:string}>(questions:T[],seed:number):T[]{
 const levels=['FACILE','MOYEN','DIFFICILE'];
 // Rotate by appointment ID to vary the selection, but persist the chosen set on first start.
 const result:T[]=[];
 for (const [i,level] of levels.entries()){
  const group=questions.filter(q=>q.difficulty===level).sort((a,b)=>a.id-b.id);
  const offset=group.length?seed%group.length:0;
  result.push(...[...group.slice(offset),...group.slice(0,offset)].slice(0,i===0?4:3));
 }
 for(const q of questions)if(result.length<10&&!result.some(x=>x.id===q.id))result.push(q);
 return result.sort((a,b)=>levels.indexOf(a.difficulty)-levels.indexOf(b.difficulty)).slice(0,10);
}
