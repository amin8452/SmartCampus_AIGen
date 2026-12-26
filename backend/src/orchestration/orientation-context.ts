export const orientationFields = ['diplome','niveau','domaine','objectifs'] as const;
export const orientationPrompts = ['Quel est votre diplôme actuel ?', 'Quel est votre niveau d’études ?', 'Quel domaine vous intéresse ?', 'Quel est votre objectif professionnel ?'];
type Profile = Partial<Record<typeof orientationFields[number],string>>;
type Turn = {role:string;content:string};
const norm = (s:string) => s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase();
const clean = (s:string) => norm(s).replace(/[’']/g,' ').replace(/[^\p{L}\p{N}+]+/gu,' ').trim();

export function isProfileStatement(message:string) {
 const q=clean(message)
  .replace(/^(?:(?:bonjour|salut|bonsoir|hello|hi|hey|salam|aslema|ahla)\s+)+/,'')
  .replace(/^(?:moi|well)\s+/,'').trim();
 const startsAsProfile=/^(?:je suis|je viens|j ai|i am|i have|i recently|i just graduated)\b/.test(q)
  && /\b(?:jeune diplome\w*|diplome\w*|etudiant\w*|bachelier\w*|licence|licencie\w*|graduate|graduated|student|bachelor|master)\b/.test(q);
 if(!startsAsProfile)return false;
 const asksOrientation=/\b(?:orient\w*|choisir|conseill\w*|recommand\w*|parcours|formation\w*|filiere\w*|recommend\w*|advise|which program\w*)\b/.test(q);
 // A profile fact is context, not a request for automated recommendations.
 return asksOrientation;
}

/** Recognize a short, explicit self-introduction without treating study or job titles as names. */
export function selfIntroductionName(message:string):string|null {
 if(isProfileStatement(message))return null;
 const text=message.trim().replace(
  /^(?:(?:bonjour|salut|bonsoir|hello|hi|hey|salam|aslema|ahla|مرحبا|السلام عليكم)[\s,!.؟?]+)+/iu,
  '',
 ).trim();
 const match=text.match(/^(?:je m['’]appelle|moi c['’]est|mon nom est|je suis|my name is|i am)\s+([\p{L}][\p{L}'’-]*(?:\s+[\p{L}][\p{L}'’-]*){0,2})[.!?؟]*$/iu);
 if(!match)return null;
 const parts=match[1].trim().split(/\s+/);
 const first=clean(parts[0]);
 const notNames=new Set([
  'a','an','the','un','une','des','en','au','aux','etudiant','etudiante','student','students',
  'eleve','bachelier','bacheliere','diplome','diplomee','graduate','graduated','jeune',
  'licence','licencie','licenciee','bachelor','master','mastere','ingenieur','ingenieure',
  'engineer','architecte','architect','informaticien','informaticienne','developer','developpeur',
  'developpeuse','stagiaire','intern','nouveau','nouvelle','new',
 ]);
 if(notNames.has(first))return null;
 return parts[0].charAt(0).toLocaleUpperCase('fr-FR')+parts[0].slice(1);
}

export function orientationPromptField(message:string):typeof orientationFields[number]|null {
 const exact=orientationPrompts.indexOf(message);
 if(exact>=0)return orientationFields[exact];
 if(!/[?؟]/.test(message))return null;
 const q=clean(message);
 if(/(?:filieres adaptees|completer votre profil)/.test(q)&&/diplome actuel/.test(q))return 'diplome';
 if(/quel diplome avez vous obtenu|diplome actuel/.test(q))return 'diplome';
 if(/a quel niveau d etudes|niveau d etudes etes vous/.test(q))return 'niveau';
 if(/quel domaine vous attire|domaine qui vous interesse/.test(q))return 'domaine';
 if(/quel metier aimeriez vous exercer|metier ou l objectif/.test(q))return 'objectifs';
 if(/(?:quel|what).*(?:nom exact de votre diplome|diplome exact|diplome actuel)/.test(q))return 'diplome';
 if(/niveau d etudes|niveau academique|study level/.test(q))return 'niveau';
 if(/domaine.*interesse|field.*interest/.test(q))return 'domaine';
 if(/objectif professionnel|career goal/.test(q))return 'objectifs';
 return null;
}

/** Match a normalized regex and return the corresponding slice of the original message (preserving accents). */
function matchOriginal(message:string, pattern:RegExp):string|null {
 // Normalize per-character keeping the mapping from normalized index back to original code-unit index.
 let normalized='', ends:number[]=[];
 const chars=Array.from(message);
 let pos=0;
 for(const ch of chars){
  const mapped=norm(ch).replace(/[’']/g,' ').replace(/[^\p{L}\p{N}+]+/gu,' ');
  const end=pos+ch.length;
  for(const out of mapped){
   if(out===' '&&(normalized.length===0||normalized.endsWith(' ')))continue;
   normalized+=out;
   ends.push(end);
  }
  pos=end;
 }
 normalized=normalized.trimEnd();
 const m=normalized.match(pattern);
 if(!m||m.index===undefined)return null;
 const group=m[1]??m[0];
 const startNorm=m.index+m[0].indexOf(group);
 const endNorm=startNorm+group.length-1;
 // Find start code-unit index by scanning back to previous original character boundary.
 const startOrig=startNorm===0?0:(ends[startNorm-1]??0);
 const endOrig=ends[endNorm]??message.length;
 return message.slice(startOrig,endOrig).trim().replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g,'');
}

/** Extract concise, obvious profile facts from a user's message; avoid copying whole sentences across fields. */
export function orientationFactsFromText(message:string):Profile {
 const facts:Profile={};
 const goal=matchOriginal(message,/\b((?:(?:etre|devenir)\s+(?:ingenieur(?:e)?|architecte|consultant\w*|developpeur\w*|analyste|designer|entrepreneur)\b.*)|(?:devenir|(?:je veux|je souhaite)\s+(?:devenir|travailler|poursuivre|integrer|faire une carriere|me specialiser|etre)|mon objectif(?: est de)?|mon projet(?: est de)?|i want to (?:become|work|study|pursue)|my goal(?: is to)?)\b.*)$/);
 if(goal)facts.objectifs=goal.slice(0,500);
 const diploma=matchOriginal(message,/\b(diplome d ingenieur(?: en [\p{L} ]{2,40})?|licence(?: nationale)?(?: en [\p{L} ]{2,40})?|bachelor(?: of [\p{L} ]{2,40}| in [\p{L} ]{2,40})?|mastere?(?: professionnel)?(?: en [\p{L} ]{2,40})?|master(?: of science| in [\p{L} ]{2,40})?|baccalaureat(?: [\p{L}]{2,25})?|bac\s+(?:maths?|mathematiques|sciences(?: experimentales)?|technique|informatique|info|economie|eco|lettres)|bts|dut|doctorat|phd)\b/u);
 if(diploma){
  const value=diploma.replace(/[,;].*$/,'').replace(/\s+(?:et|and|je|j|qui|pour|dans|with|want|aiming)\b.*$/i,'').trim();
  if(value)facts.diplome=value.slice(0,120);
 }
 const level=matchOriginal(message,/\b(bac\s*\+\s*\d+|terminale|terminal year|final year|premiere annee|first year|deuxieme annee|second year|troisieme annee|third year|baccalaureat|bac\b)\b/);
 if(level)facts.niveau=level.slice(0,60);
 const domain=matchOriginal(message,/\b(genie informatique|genie logiciel|genie civil|genie industriel|genie mecanique|genie biomedical|genie des procedes|data science|intelligence artificielle|reseaux et cybersecurite|reseaux informatiques|cybersecurite|systemes embarques|mecatronique|biotechnologie|informatique|computer science|software engineering|architecture|business|commerce|finance|marketing|gestion|\bia\b)\b/);
 if(domain)facts.domaine=domain.slice(0,80);
 return facts;
}

export function priorOrientation(history:Turn[]):Profile|null {
 const last=history.at(-1);
 if(last?.role!=='assistant' || !last.content.includes('Ces indications ne constituent pas une admission.'))return null;
 const profile:Profile={};
 // A visible profile recap keeps the bounded conversation history sufficient.
 const lines=last.content.split('\n');
 const index=lines.lastIndexOf('Profil utilisé :');
 if(index>=0){for(let j=0;j<orientationFields.length;j++){const label=orientationLabels[j]+': ';const line=lines[index+j+1];if(line?.startsWith(label))profile[orientationFields[j]]=line.slice(label.length).slice(0,500);}}
 for(let i=0;i<history.length-1;i++){
  const j=orientationPrompts.indexOf(history[i].content);
  if(j>=0 && history[i].role==='assistant' && history[i+1].role==='user' && !profile[orientationFields[j]])profile[orientationFields[j]]=history[i+1].content.trim().slice(0,500);
 }
 return orientationFields.every(k=>profile[k])?profile:null;
}
export function orientationFollowup(message:string, history:Turn[]) {
 const previous=priorOrientation(history); if(!previous)return null;
 const m=norm(message);
 if(/\b(tarifs?|frais|prix|conditions|matieres?|modules?|programme|langue|duree|inscription)\b/.test(m))return null;
 if(/\b(devenir|mon objectif|je veux etre|je souhaite etre|i want to become)\b/.test(m))return {...previous,objectifs:message.trim().slice(0,500)};
 if(/\b(parmi|laquelle|lequel|lesquelles|plus adaptee?|meilleur|choisir|recommande|recommend|which)\b/.test(m))return previous;
 return null;
}
const orientationLabels=['Diplôme','Niveau','Domaine','Objectif'];
export function orientationRecap(p:Profile) {
 return 'Profil utilisé :\n'+orientationFields.map((k,i)=>orientationLabels[i]+': '+(p[k]||'').replace(/[\r\n]/g,' ').slice(0,500)).join('\n');
}
