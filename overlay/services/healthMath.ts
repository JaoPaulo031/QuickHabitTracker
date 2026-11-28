export type SleepSample={startDate:string;endDate:string;value:string};
export function sleepMinutes(samples:SleepSample[],from:number,to:number):number|null {
 const valid=new Set(['ASLEEP','CORE','DEEP','REM','ASLEEP_UNSPECIFIED','ASLEEP_CORE','ASLEEP_DEEP','ASLEEP_REM']);
 const intervals=samples.filter(s=>valid.has(s.value)).map(s=>[Math.max(from,Date.parse(s.startDate)),Math.min(to,Date.parse(s.endDate))]).filter(([a,b])=>Number.isFinite(a)&&Number.isFinite(b)&&b>a).sort((a,b)=>a[0]-b[0]);
 if(!intervals.length)return null;
 let [a,b]=intervals[0],total=0;for(const [x,y] of intervals.slice(1)){if(x<=b)b=Math.max(b,y);else{total+=b-a;a=x;b=y;}}return Math.round((total+b-a)/60000);
}
export function latest(samples:any[],scale=1):{value:number;date:string}|null{
 const rows=samples.filter(s=>s&&typeof s.value==='number'&&Number.isFinite(s.value)&&Number.isFinite(Date.parse(s.endDate||s.startDate))).sort((a,b)=>Date.parse(b.endDate||b.startDate)-Date.parse(a.endDate||a.startDate));return rows.length?{value:rows[0].value*scale,date:rows[0].endDate||rows[0].startDate}:null;
}
