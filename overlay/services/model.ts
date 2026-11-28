import { validateHealthRows, type HealthRow } from './healthImport';
import type { Habit } from '../utils/legendaryStats';
export interface Task {id:string;title:string;due:string|null;priority:0|1|2;completedAt:string|null;createdAt:string}
export interface Snapshot {schema:1|2;habits:Habit[];tasks:Task[];health?:HealthRow[]}
export function validDay(x:unknown):x is string {if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const d=new Date(x+'T00:00:00Z');return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===x;}
function str(x:unknown,max=200):x is string{return typeof x==='string'&&x.trim().length>0&&x.length<=max}
function iso(x:unknown):x is string{return typeof x==='string'&&x.length<40&&!isNaN(Date.parse(x))}
export function validateSnapshot(x:any):Snapshot{
 if(!x||![1,2].includes(x.schema)||!Array.isArray(x.habits)||!Array.isArray(x.tasks)||x.habits.length>10000||x.tasks.length>100000)throw Error('Formato de backup incompatível.');
 const hids=new Set<string>(),tids=new Set<string>();
 const habits=x.habits.map((h:any)=>{
  if(!h||!str(h.id)||hids.has(h.id)||!str(h.title,100)||!str(h.category,100)||!validDay(h.startDate)||!Array.isArray(h.completedDates)||h.completedDates.length>50000||!h.completedDates.every(validDay))throw Error('Hábito inválido.');
  hids.add(h.id);return {id:h.id,title:h.title,category:h.category,startDate:h.startDate,completedDates:[...new Set<string>(h.completedDates)]};
 });
 const tasks=x.tasks.map((t:any)=>{
  if(!t||!str(t.id)||tids.has(t.id)||!str(t.title,200)||!(t.due===null||validDay(t.due))||![0,1,2].includes(t.priority)||!(t.completedAt===null||iso(t.completedAt))||!iso(t.createdAt))throw Error('Tarefa inválida.');
  tids.add(t.id);return {id:t.id,title:t.title,due:t.due,priority:t.priority,completedAt:t.completedAt,createdAt:t.createdAt};
 });
 if(x.schema===2)return {schema:2,habits,tasks,health:validateHealthRows(x.health)};
 return {schema:1,habits,tasks};
}
export function matchesTask(t:Task,filter:'inbox'|'today'|'week'|'all'|'done',today:string,end:string){if(filter==='done')return t.completedAt!==null;if(t.completedAt!==null)return false;return filter==='all'?true:filter==='inbox'?t.due===null:filter==='today'?t.due!==null&&t.due<=today:t.due!==null&&t.due<=end;}
