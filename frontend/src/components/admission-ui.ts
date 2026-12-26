/** Pure helpers shared by the admissions interfaces. */
export function updateQcmChoices(previous:number[], index:number, multiple:boolean, checked:boolean):number[] {
  if (!multiple) return checked ? [index] : previous;
  return checked ? [...new Set([...previous,index])].sort((a,b)=>a-b) : previous.filter(i=>i!==index);
}
export function isRecipeCandidate(email:string|undefined):boolean {
  return /^recette\.mariem\.[a-z0-9]+@example\.test$/i.test(email?.trim() ?? '');
}
export function appointmentAction(status:string,date:string,now:number):'pending'|'expired'|'none' {
  if(status!=='PLANIFIE')return 'none';
  return new Date(date).getTime()>now?'pending':'expired';
}
