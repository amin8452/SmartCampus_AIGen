// Business-only, deterministic helpers: no LLM-selected date or e-mail recipient.
export function parseFutureSlot(value:unknown, now=new Date()):Date {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value))throw new Error('Date ISO avec fuseau obligatoire');
 const [y,m,d]=value.slice(0,10).split('-').map(Number);
 const local=new Date(Date.UTC(y,m-1,d));
 if(local.getUTCFullYear()!==y||local.getUTCMonth()!==m-1||local.getUTCDate()!==d)throw new Error('Jour invalide');
 const date=new Date(value);
 if(!Number.isFinite(date.getTime())||date<=now)throw new Error('Date future requise');
 return date;
}
export function formatTunis(date:Date):string {
 return new Intl.DateTimeFormat('fr-FR',{timeZone:'Africa/Tunis',dateStyle:'full',timeStyle:'short'}).format(date)+' (heure de Tunis)';
}
export function appointmentEmails(id:number,formation:string,date:Date,candidateEmail:string,staffEmail:string){
 const message=`Rendez-vous n° ${id} confirmé pour la formation ${formation}.\nDate : ${formatTunis(date)}.\nConsultez votre espace SmartCampus pour les détails. Le test préalable est validé. Vous êtes convoqué à un entretien final en présentiel avec le responsable au créneau confirmé.\nCeci est un message automatique.`;
 return [{eventKey:`appointment:${id}:candidate`,recipient:candidateEmail,subject:'SmartCampus — convocation à l’entretien final',body:message},
 {eventKey:`appointment:${id}:staff`,recipient:staffEmail,subject:'SmartCampus — nouveau rendez-vous confirmé',body:message}];
}
