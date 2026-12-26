export const tunisZone = 'Africa/Tunis';
export function dayKey(value: string | Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone:tunisZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k)?.value).join('-');
}
export function timeKey(value: string | Date) {
  return new Intl.DateTimeFormat('fr-FR',{timeZone:tunisZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));
}
export function shiftDay(day:string, delta:number){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10);}
export function weekStart(day:string){const d=new Date(day+'T12:00:00Z');return shiftDay(day,-((d.getUTCDay()+6)%7));}
export function monthStart(day:string){return day.slice(0,7)+'-01';}
export function shiftMonth(day:string,delta:number){const d=new Date(monthStart(day)+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+delta);return d.toISOString().slice(0,10);}
export function calendarDays(day:string,view:'week'|'month'){const start=weekStart(view==='month'?monthStart(day):day);return Array.from({length:view==='week'?7:42},(_,i)=>shiftDay(start,i));}
export function labelDay(day:string,opts:Intl.DateTimeFormatOptions){return new Date(day+'T12:00:00Z').toLocaleDateString('fr-FR',{...opts,timeZone:'UTC'});}
export type Slot={id:number;dateHeure:string;booked:boolean};
export type Appointment={id:number;dateHeure:string;statut:string;entretien?:{id:number}};
export type CalendarCase={id:number;formation:{nom:string};candidat?:{user:{nom:string;prenom:string;email:string}};rendezVous:Appointment[]};
export type CalendarEvent={key:string;date:string;status:string;label:string;caseId?:number;appointment?:Appointment;slot?:Slot};
export function calendarEvents(slots:Slot[],cases:CalendarCase[]):CalendarEvent[]{
  const appointments=cases.flatMap(c=>c.rendezVous.map(r=>({key:'r'+r.id,date:r.dateHeure,status:r.statut,label:(c.candidat?.user ? c.candidat.user.prenom+' '+c.candidat.user.nom : 'Dossier n° '+c.id)+' · '+c.formation.nom,caseId:c.id,appointment:r})));
  const activeTimes=new Set(appointments.filter(a=>a.status!=='ANNULE').map(a=>new Date(a.date).getTime()));
  const available=slots.filter(s=>!activeTimes.has(new Date(s.dateHeure).getTime())).map(s=>({key:'s'+s.id,date:s.dateHeure,status:s.booked?'RESERVE':'LIBRE',label:s.booked?'Créneau réservé':'Disponibilité ouverte',slot:s}));
  return [...appointments,...available].sort((a,b)=>new Date(a.date).getTime()-new Date(b.date).getTime());
}
