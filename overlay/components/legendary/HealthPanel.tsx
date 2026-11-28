import React,{useRef,useState} from 'react';
import {Alert,Pressable,StyleSheet,Text,View,Platform} from 'react-native';
import { ShortcutHealthPanel } from './ShortcutHealthPanel';
import AppleHealthKit from 'react-native-health';
import {latest,sleepMinutes} from '../../services/healthMath';
const hk=AppleHealthKit as any;
type Metric={label:string;value:string;unit:string;date?:string};
type Reading={metrics:Metric[];sleep:number|null;steps:number|null;errors:number;at:string};
const metrics=[
 {label:'VFC (SDNN)',method:'getHeartRateVariabilitySamples',permission:'HeartRateVariability',unit:'ms',scale:1000,days:2,options:{unit:'second'}},
 {label:'FC de repouso',method:'getRestingHeartRateSamples',permission:'RestingHeartRate',unit:'bpm',scale:1,days:2,options:{}},
 {label:'Frequência respiratória',method:'getRespiratoryRateSamples',permission:'RespiratoryRate',unit:'rpm',scale:1,days:2,options:{}},
 {label:'VO₂ máximo',method:'getVo2MaxSamples',permission:'Vo2Max',unit:'ml/kg/min',scale:1,days:90,options:{}},
 {label:'SpO₂',method:'getOxygenSaturationSamples',permission:'OxygenSaturation',unit:'%',scale:100,days:2,options:{}}
] as const;
function invoke<T>(method:string,options:any):Promise<T>{return new Promise((resolve,reject)=>{if(typeof hk?.[method]!=='function'){reject(Error('Métrica indisponível'));return;}hk[method](options,(err:any,value:T)=>err?reject(Error('Consulta indisponível')):resolve(value));});}
function available():Promise<boolean>{return new Promise((resolve,reject)=>{if(!hk||typeof hk.isAvailable!=='function'){resolve(false);return;}hk.isAvailable((err:any,ok:boolean)=>err?reject(Error('HealthKit indisponível')):resolve(ok));});}
function auth():Promise<void>{const p=hk?.Constants?.Permissions;if(!p)throw Error('Módulo de saúde indisponível.');const read=[...metrics.map(m=>p[m.permission]),p.SleepAnalysis,p.Steps].filter(Boolean);return new Promise((resolve,reject)=>hk.initHealthKit({permissions:{read,write:[]}},(err:any)=>err?reject(Error('Não foi possível iniciar HealthKit. Verifique a assinatura e permissões.')):resolve()));}
const fmt=(n:number)=>n.toLocaleString('pt-BR',{maximumFractionDigits:1});
export function HealthPanel(){
 const [reading,setReading]=useState<Reading|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false);
 async function sync(){if(lock.current)return;lock.current=true;setBusy(true);setError('');
 try{if(Platform.OS!=='ios'||!await available())throw Error('HealthKit não está disponível neste dispositivo.');await auth();const now=new Date(),end=now.toISOString(),from=now.getTime()-86400000;let errors=0;
 const safe=async<T,>(fn:()=>Promise<T>):Promise<T|null>=>{try{return await fn();}catch{errors++;return null;}};
 const results=await Promise.all(metrics.map(async m=>{const v=await safe(async()=>{if(!hk.Constants.Permissions[m.permission])return null;return latest(await invoke<any[]>(m.method,{startDate:new Date(now.getTime()-m.days*86400000).toISOString(),endDate:end,ascending:false,limit:100,...m.options}),m.scale);});return {label:m.label,unit:m.unit,value:v?fmt(v.value):'—',date:v?.date};}));
 const sleep=await safe(async()=>sleepMinutes(await invoke<any[]>('getSleepSamples',{startDate:new Date(from).toISOString(),endDate:end}),from,now.getTime()));
 const steps=await safe(async()=>{const r=await invoke<{value:number}>('getStepCount',{date:end,includeManuallyAdded:true});return typeof r?.value==='number'&&r.value>0?r.value:null;});
 setReading({metrics:results,sleep,steps,errors,at:end});
 }catch(e){setError(e instanceof Error?e.message:'Falha na leitura.');}finally{lock.current=false;setBusy(false);}}
 const sleep=reading?.sleep;const sl=sleep==null?'—':Math.floor(sleep/60)+'h '+String(sleep%60).padStart(2,'0')+'min';
 const cards=reading?.metrics??metrics.map(m=>({label:m.label,unit:m.unit,value:'—',date:undefined}));
 return <View style={s.root}><Text style={s.kicker}>APPLE SAÚDE / LEITURA LOCAL</Text><Text style={s.heading}>Performance.</Text><Text style={s.sub}>Seu corpo, em dados reais.</Text>
 <ShortcutHealthPanel/>
 <Text style={s.section}>HealthKit direto (opcional)</Text>
 <Pressable disabled={busy} onPress={()=>void sync()} style={[s.button,busy&&{opacity:.5}]}><Text style={s.buttonText}>{busy?'Consultando…':reading?'Atualizar dados':'Conectar ao Apple Saúde'}</Text></Pressable>
 {!!error&&<View style={s.card}><Text style={s.value}>Conexão indisponível</Text><Text style={s.sub}>{error}</Text></View>}
 {reading&&<Text style={s.sub}>Consulta: {new Date(reading.at).toLocaleString('pt-BR')}{reading.errors?' · Algumas consultas indisponíveis':''}</Text>}
 <View style={s.card}><Text style={s.kicker}>SONO · ÚLTIMAS 24H</Text><Text style={s.hero}>{sl}</Text><Text style={s.sub}>Períodos de sono unidos sem contar sobreposições duas vezes.</Text></View>
 <View style={s.card}><Text style={s.kicker}>ATIVIDADE · HOJE</Text><Text style={s.hero}>{reading?.steps==null?'—':reading.steps.toLocaleString('pt-BR')}</Text><Text style={s.sub}>Passos registrados no Apple Saúde</Text></View>
 <Text style={s.section}>Monitor de saúde</Text><View style={s.grid}>{cards.map(m=><View key={m.label} style={s.metric}><Text style={s.sub}>{m.label}</Text><Text style={s.value}>{m.value}</Text><Text style={s.sub}>{m.unit}</Text>{m.date&&<Text style={s.date}>{new Date(m.date).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</Text>}</View>)}</View>
 <View style={s.card}><Text style={s.section}>Recuperação e esforço</Text><Text style={s.sub}>Sem pontuação nesta versão. Vamos validar as leituras e o histórico antes de calcular estimativas.</Text></View>
 <Text style={s.sub}>Consulta direta somente leitura. Nenhum dado de saúde é enviado pelo aplicativo para servidores. Traço indica ausência de dados, permissão não disponível ou consulta sem resultado. Os valores não são diagnósticos.</Text></View>;
}
const s=StyleSheet.create({root:{backgroundColor:'#101114',padding:18,borderRadius:18,gap:14},kicker:{fontSize:10,color:'#A0A3AC',letterSpacing:1,fontWeight:'700'},heading:{fontSize:34,fontWeight:'800',color:'#fff',letterSpacing:-1},sub:{fontSize:13,color:'#C2C5CC',lineHeight:19},button:{backgroundColor:'#fff',borderRadius:10,padding:14,alignItems:'center'},buttonText:{fontSize:15,fontWeight:'700',color:'#111'},card:{backgroundColor:'#20232A',borderRadius:15,padding:16,gap:7},hero:{fontSize:34,color:'#fff',fontWeight:'700',fontVariant:['tabular-nums']},section:{fontSize:19,color:'#fff',fontWeight:'700'},grid:{flexDirection:'row',flexWrap:'wrap',gap:10},metric:{width:'48%',flexGrow:1,backgroundColor:'#20232A',padding:12,borderRadius:13,gap:4},value:{fontSize:24,color:'#fff',fontWeight:'700'},date:{fontSize:11,color:'#A0A3AC'}});
