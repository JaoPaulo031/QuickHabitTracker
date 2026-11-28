export interface Habit {id:string;title:string;category:string;startDate:string;completedDates:string[];}
export function dayKey(d:Date):string{return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
export function daysBack(end:string,count:number):string[]{const out:string[]=[];for(let i=count-1;i>=0;i--){const d=new Date(end+'T12:00:00');d.setDate(d.getDate()-i);out.push(dayKey(d));}return out;}
export function periodStats(habits:Habit[],end:string,count:number){let done=0,possible=0;for(const h of habits){const marked=new Set(h.completedDates);for(const d of daysBack(end,count)){if(d<h.startDate)continue;possible++;if(marked.has(d))done++;}}return {done,possible,rate:possible?Math.round(done/possible*100):null};}
