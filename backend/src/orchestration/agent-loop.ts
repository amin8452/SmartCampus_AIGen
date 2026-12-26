import { unsafeText } from './guardrails.ts';
import { requiresDocumentaryEvidence } from './relevance.ts';
// Bounded ReAct-style public READ graph. LLM chooses only registered action names.
// The trusted host constructs arguments; no generated SQL, IDs, URLs or writes.
export type ReadTool = 'catalogue'|'rag';
export type Observation<T> = { tool: ReadTool; status: 'answered'|'insufficient_evidence'|'error'; excerpt: string; value?: T };
export type DecisionInput = { question: string; allowed: ReadTool[]; observations: {tool:ReadTool;status:string;excerpt:string}[]; canStop:boolean };
export type ReadResult = {response:string;status:'answered'|'insufficient_evidence'};
export async function runReadAgent<T extends ReadResult>(args:{
 question:string; tools:Partial<Record<ReadTool,()=>Promise<T>>>; preferred:ReadTool;
 decide:(input:DecisionInput)=>Promise<unknown>; strictCatalogue:boolean; allowSupplement:boolean;
 maxReads?:number; requiredSupplement?:boolean;
}):Promise<{observations:Observation<T>[];chosen:T[];fallback:boolean}> {
 if (unsafeText(args.question)) return {observations:[],chosen:[],fallback:true};
 const budget=Math.max(1,Math.min(2,args.maxReads??2));
 const observations:Observation<T>[]=[]; let fallback=false;
 const documentaryOnly = requiresDocumentaryEvidence(args.question) && !args.requiredSupplement;
 const strictCatalogue = args.strictCatalogue && !documentaryOnly;
 const available=(Object.keys(args.tools) as ReadTool[]).filter(t=>typeof args.tools[t]==='function' && (!documentaryOnly || t==='rag'));
 // Last line of defence: a stale catalogue plan cannot override documentary intent.
 // Authoritative catalogue fact must never be answered by an outdated document if catalogue abstains.
 if(strictCatalogue&&!available.includes('catalogue')&&!args.requiredSupplement) return {observations,chosen:[],fallback:true};
 if(strictCatalogue&&available.includes('catalogue')&&!args.allowSupplement) available.splice(0,available.length,'catalogue');
 for(let step=0;step<budget;step++){
   const allowed=available.filter(t=>!observations.some(o=>o.tool===t));
   if(!allowed.length)break;
   const success=observations.some(o=>o.status==='answered');
   if(success&&!args.allowSupplement)break;
   let selected:unknown;
   try {
     selected=await args.decide({question:args.question.slice(0,3000),allowed,
       observations:observations.map(({tool,status,excerpt})=>({tool,status,excerpt})),canStop:success&&!args.requiredSupplement});
   }catch{fallback=true}
   // The LLM can stop only after a successful observation; deterministic recovery otherwise.
   if(selected==='stop' && success && !args.requiredSupplement)break;
   if(!allowed.includes(selected as ReadTool)){
     selected=allowed.includes(args.preferred)?args.preferred:allowed[0];fallback=true;
   }
   // Priority for structured facts is a policy, not a learned preference.
   if(step===0&&strictCatalogue&&allowed.includes('catalogue'))selected='catalogue';
   const tool=selected as ReadTool;
   try{
     const value=await args.tools[tool]!();
     if (unsafeText(value.response) || !['answered','insufficient_evidence'].includes(value.status)) {
       observations.push({tool,status:'error',excerpt:'Observation non autorisée.'});
     } else {
       observations.push({tool,status:value.status,excerpt:value.response.slice(0,700),value});
     }
   }catch{
     observations.push({tool,status:'error',excerpt:'Outil indisponible.'});
   }
   // In a structured query, if ground truth is missing, do not substitute a lower authority.
   if(strictCatalogue&&tool==='catalogue'&&observations.at(-1)?.status!=='answered'&&!args.requiredSupplement)break;
 }
 const chosen=observations.filter(o=>o.status==='answered'&&o.value).map(o=>o.value!);
 return {observations,chosen,fallback};
}
