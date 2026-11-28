export const definitions={
 hrv:{label:'VFC (SDNN)',unit:'ms',min:0,max:2000},
 resting_hr:{label:'FC de repouso',unit:'bpm',min:0,max:300},
 respiration:{label:'Frequência respiratória',unit:'rpm',min:0,max:150},
 spo2:{label:'SpO₂',unit:'%',min:0,max:100},
 vo2max:{label:'VO₂ máximo',unit:'ml/kg/min',min:0,max:150},
 weight:{label:'Peso',unit:'kg',min:0,max:700},
} as const;
export type HealthMetric=keyof typeof definitions;
export type HealthRow={metric:HealthMetric;at:string;value:number;unit:string};
const own=(x:string):x is HealthMetric=>Object.prototype.hasOwnProperty.call(definitions,x);
const timestamp=(x:unknown)=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:?\d{2})$/.test(x)||!Number.isFinite(Date.parse(x)))throw Error('Data inválida. Use ISO 8601 com fuso.');return new Date(x).toISOString();};
export function validateHealthRows(input:unknown):HealthRow[]{
 if(!Array.isArray(input)||input.length>100000)throw Error('Lista de métricas inválida ou grande demais.');
 const map=new Map<string,HealthRow>();
 for(const x of input){if(!x||typeof x.metric!=='string'||!own(x.metric))throw Error('Métrica não suportada.');const m=x.metric as HealthMetric,d=definitions[m];if(x.unit!==d.unit||typeof x.value!=='number'||!Number.isFinite(x.value)||x.value<d.min||x.value>d.max)throw Error('Valor ou unidade inválida: '+m);const at=timestamp(x.at);const key=m+'|'+at;const prior=map.get(key);if(prior&&prior.value!==x.value)throw Error('Valores conflitantes para a mesma amostra.');map.set(key,{metric:m,at,value:x.value,unit:d.unit});}
 return [...map.values()];
}
function normalized(metric:HealthMetric,raw:string,unit:string){
 let u=unit.trim().toLowerCase().replace(/\s+/g,'').replace(/·/g,'/');let valueText=raw.trim().replace(/\u00a0/g,' ');
 if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(valueText))throw Error('Valor numérico inválido: '+metric);
 let value=Number(valueText.replace(',','.'));const d=definitions[metric];
 if(metric==='hrv'&&['s','sec','seg','second','seconds','segundo','segundos'].includes(u)){value*=1000;u='ms';}
 if(metric==='spo2'&&['fraction','fração','ratio'].includes(u)){value*=100;u='%';}
 if(metric==='resting_hr'&&['count/min','bpm','bat/min','batimentos/min','batimentosporminuto'].includes(u))u='bpm';
 if(metric==='respiration'&&['count/min','rpm','resp/min','respirações/min','respiraçõesporminuto','breaths/min'].includes(u))u='rpm';
 if(metric==='vo2max'&&['ml/kg/min','ml/(kg*min)','ml/kgmin'].includes(u))u='ml/kg/min';
 if(metric==='weight'&&['kg','quilogramas','quilograma'].includes(u))u='kg';
 if(metric==='hrv'&&['ms','milissegundos','millisecond','milliseconds'].includes(u))u='ms';
 if(metric==='spo2'&&['%','percent','porcentagem'].includes(u))u='%';
 if(u!==d.unit)throw Error('Unidade não suportada para '+metric+': '+unit);
 return {metric,value,unit:d.unit};
}
export function parseHealthFile(text:string):HealthRow[]{
 if(text.length>4000000)throw Error('Arquivo excede 4 MB.');
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(lines.shift()!=='LEGENDARY_HEALTH_V1')throw Error('Formato incorreto. A primeira linha deve ser LEGENDARY_HEALTH_V1.');
 if(!lines.length)throw Error('Nenhuma amostra disponível. Confira permissões e filtros nos Atalhos.');
 if(lines.length>50000)throw Error('Muitas amostras. Divida o arquivo.');
 const rows=lines.map((line,i)=>{const a=line.split('|').map(x=>x.trim());if(a.length!==4||!own(a[0]))throw Error('Linha '+(i+2)+' inválida.');return {...normalized(a[0],a[1],a[2]),at:a[3]};});
 return validateHealthRows(rows);
}
