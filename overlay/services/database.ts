import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKey, type Habit } from '../utils/legendaryStats';
import { validateSnapshot, type Snapshot, type Task } from './model';
type DB=SQLite.SQLiteDatabase;
let opening:Promise<DB>|undefined;
const schema=`
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS habits(id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,startDate TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS habit_days(habitId TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,day TEXT NOT NULL,PRIMARY KEY(habitId,day));
CREATE TABLE IF NOT EXISTS tasks(id TEXT PRIMARY KEY,title TEXT NOT NULL,due TEXT,priority INTEGER NOT NULL CHECK(priority BETWEEN 0 AND 2),completedAt TEXT,createdAt TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS tasks_due ON tasks(due,completedAt);
`;
async function putHabits(db:DB,habits:Habit[]){
 await db.runAsync('DELETE FROM habit_days');await db.runAsync('DELETE FROM habits');
 for(const h of habits){await db.runAsync('INSERT INTO habits VALUES(?,?,?,?)',h.id,h.title,h.category,h.startDate);for(const d of new Set(h.completedDates))await db.runAsync('INSERT INTO habit_days VALUES(?,?)',h.id,d);}
}
async function putTask(db:DB,t:Task){await db.runAsync('INSERT INTO tasks(id,title,due,priority,completedAt,createdAt) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,due=excluded.due,priority=excluded.priority,completedAt=excluded.completedAt',t.id,t.title,t.due,t.priority,t.completedAt,t.createdAt);}
async function initialize(){
 const db=await SQLite.openDatabaseAsync('legendary.db');
 await db.execAsync('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
 const v=await db.getFirstAsync<{user_version:number}>('PRAGMA user_version');
 if((v?.user_version??0)>1)throw Error('Banco de uma versão mais recente.');
 await db.withExclusiveTransactionAsync(async tx=>{
  await tx.execAsync(schema);
  const migrated=await tx.getFirstAsync('SELECT value FROM meta WHERE key=?','legacy_migrated');
  if(!migrated){
   const raw=await AsyncStorage.getItem('@LegendaryOS:habits:v1');
   let habits:any[]=raw!==null?JSON.parse(raw):[];
   if(raw===null){const old=await AsyncStorage.getItem('@QuickHabitTracker:habit');if(old){const h=JSON.parse(old);if(h&&typeof h.title==='string')habits=[{id:String(h.id),title:h.title,category:'Disciplina',startDate:h.startDate||dayKey(new Date()),completedDates:h.completedDates||[]}];}}
   const data=validateSnapshot({schema:1,habits,tasks:[]});
   await putHabits(tx,data.habits);await tx.runAsync('INSERT INTO meta VALUES(?,?)','legacy_migrated','1');
  }
  await tx.execAsync('PRAGMA user_version=1');
 });
 return db;
}
export function database(){if(!opening)opening=initialize().catch(e=>{opening=undefined;throw e});return opening;}
async function readHabits(db:DB):Promise<Habit[]>{const rows=await db.getAllAsync<Omit<Habit,'completedDates'>>('SELECT * FROM habits ORDER BY rowid');const days=await db.getAllAsync<{habitId:string;day:string}>('SELECT * FROM habit_days ORDER BY day');const map=new Map<string,string[]>();for(const d of days){if(!map.has(d.habitId))map.set(d.habitId,[]);map.get(d.habitId)!.push(d.day);}return rows.map(h=>({...h,completedDates:map.get(h.id)||[]}));}
export async function listHabits(){return (await snapshot()).habits;}
export async function replaceHabits(habits:Habit[]){const data=validateSnapshot({schema:1,habits,tasks:[]});const db=await database();await db.withExclusiveTransactionAsync(tx=>putHabits(tx,data.habits));}
export async function listTasks(){return (await database()).getAllAsync<Task>('SELECT * FROM tasks ORDER BY priority DESC, due IS NULL, due, createdAt DESC');}
export async function saveTask(t:Task){validateSnapshot({schema:1,habits:[],tasks:[t]});await putTask(await database(),t);}
export async function deleteTask(id:string){await (await database()).runAsync('DELETE FROM tasks WHERE id=?',id);}
export async function snapshot():Promise<Snapshot>{const db=await database();let result:Snapshot|undefined;await db.withExclusiveTransactionAsync(async tx=>{result=validateSnapshot({schema:1,habits:await readHabits(tx),tasks:await tx.getAllAsync<Task>('SELECT * FROM tasks')});});return result!;}
export async function restore(data:Snapshot){const clean=validateSnapshot(data);const db=await database();await db.withExclusiveTransactionAsync(async tx=>{await putHabits(tx,clean.habits);await tx.runAsync('DELETE FROM tasks');for(const t of clean.tasks)await putTask(tx,t);});}
