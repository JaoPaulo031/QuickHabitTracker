import React, { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { dayKey, daysBack, periodStats, type Habit } from '../../utils/legendaryStats';

const KEY = '@LegendaryOS:habits:v1';
const LEGACY = '@QuickHabitTracker:habit';
const categories = ['Disciplina','Saúde','Estudos','Espiritualidade','Finanças','Outros'];
const dateLabel = (key: string) => new Date(key+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});

export default function HomeScreen() {
  const [habits,setHabits] = useState<Habit[]>([]);
  const [ready,setReady] = useState(false);
  const [error,setError] = useState('');
  const [today,setToday] = useState(dayKey(new Date()));
  const [page,setPage] = useState<'today'|'stats'>('today');
  const [period,setPeriod] = useState<7|30>(7);
  const [editing,setEditing] = useState<string|null>(null);
  const [modal,setModal] = useState(false);
  const [title,setTitle] = useState('');
  const [category,setCategory] = useState(categories[0]);
  const current = useRef<Habit[]>([]);
  const busy = useRef(false);
  const [saving,setSaving] = useState(false);
  async function load(){
    setError('');
    try {
      const raw=await AsyncStorage.getItem(KEY);
      let data:Habit[]=[];
      if(raw!==null){
        data=JSON.parse(raw);
        if(!Array.isArray(data)) throw new Error('Formato inválido');
      } else {
        const old=await AsyncStorage.getItem(LEGACY);
        if(old){
          const h=JSON.parse(old);
          if(h && typeof h.title==='string' && Array.isArray(h.completedDates)){
            data=[{id:String(h.id),title:h.title,category:'Disciplina',startDate:h.startDate||today,completedDates:[...new Set<string>(h.completedDates)]}];
          }
        }
        await AsyncStorage.setItem(KEY,JSON.stringify(data));
      }
      current.current=data;setHabits(data);setReady(true);
    }catch{setError('Não foi possível carregar os dados. Seus registros não foram apagados.');}
  }
  useEffect(()=>{void load();const sub=AppState.addEventListener('change',s=>{if(s==='active')setToday(dayKey(new Date()));});const timer=setInterval(()=>setToday(dayKey(new Date())),30000);return()=>{sub.remove();clearInterval(timer)};},[]);
  async function persist(next:Habit[]){
    if(busy.current)return false;
    busy.current=true;setSaving(true);
    try{await AsyncStorage.setItem(KEY,JSON.stringify(next));current.current=next;setHabits(next);return true;}
    catch{Alert.alert('Não foi possível salvar','Tente novamente.');return false;}
    finally{busy.current=false;setSaving(false);}
  }
  function open(h?:Habit){setEditing(h?.id??null);setTitle(h?.title??'');setCategory(h?.category??categories[0]);setModal(true);}
  async function save(){
    const name=title.trim();if(!name||busy.current)return;
    const next=editing?current.current.map(h=>h.id===editing?{...h,title:name,category}:h):[...current.current,{id:Date.now().toString(36)+Math.random().toString(36).slice(2),title:name,category,startDate:dayKey(new Date()),completedDates:[]}];
    if(await persist(next))setModal(false);
  }
  function toggle(id:string){
    const d=dayKey(new Date());setToday(d);
    void persist(current.current.map(h=>h.id!==id?h:{...h,completedDates:h.completedDates.includes(d)?h.completedDates.filter(x=>x!==d):[...h.completedDates,d]}));
  }
  function remove(){if(!editing)return;Alert.alert('Excluir hábito?','O histórico deste hábito também será excluído.',[{text:'Cancelar',style:'cancel'},{text:'Excluir',style:'destructive',onPress:async()=>{if(await persist(current.current.filter(h=>h.id!==editing)))setModal(false);}}]);}
  const completed=habits.filter(h=>h.completedDates.includes(today)).length;
  const percent=habits.length?Math.round(completed/habits.length*100):0;
  const stats=periodStats(habits,today,period);
  return <SafeAreaView style={s.root} edges={['top','bottom','left','right']}>
    <StatusBar barStyle="dark-content"/>
    <View style={s.header}><Text style={s.brand}>LEGENDARY OS</Text><Text style={s.version}>01 / VIDA</Text></View>
    <View style={s.nav}>{(['today','stats'] as const).map(p=><Pressable key={p} accessibilityRole="tab" accessibilityState={{selected:page===p}} style={[s.navItem,page===p&&s.navActive]} onPress={()=>setPage(p)}><Text style={[s.navText,page===p&&s.activeText]}>{p==='today'?'Hoje':'Estatísticas'}</Text></Pressable>)}</View>
    {!ready?<View style={s.center}><Text style={s.muted}>{error||'Carregando…'}</Text>{!!error&&<Pressable onPress={load} style={s.primary}><Text style={s.white}>Tentar novamente</Text></Pressable>}</View>:
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    {page==='today'?<>
      <Text style={s.eyebrow}>{dateLabel(today)}</Text><Text style={s.heading}>Hoje.</Text>
      <View style={s.summary}><View style={s.summaryRow}><Text style={s.big}>{completed}<Text style={s.bigMuted}>/{habits.length}</Text></Text><Text style={s.percent}>{percent}%</Text></View><Text style={s.muted}>Hábitos concluídos</Text><View style={s.track}><View style={[s.fill,{width:(percent+'%') as `${number}%`}]}/></View></View>
      <View style={s.sectionRow}><Text style={s.section}>Seus hábitos</Text><Pressable disabled={saving} onPress={()=>open()} accessibilityRole="button"><Text style={s.link}>+ Adicionar</Text></Pressable></View>
      {habits.length===0?<View style={s.empty}><Text style={s.body}>Comece com um compromisso real.</Text><Text style={s.muted}>Adicione um hábito que faça sentido para sua rotina.</Text></View>:habits.map(h=>{const checked=h.completedDates.includes(today);return <View key={h.id} style={s.habitRow}><Pressable disabled={saving} style={s.checkTouch} accessibilityRole="checkbox" accessibilityLabel={h.title} accessibilityState={{checked}} onPress={()=>toggle(h.id)}><View style={[s.check,checked&&s.checked]}>{checked&&<Text style={s.tick}>✓</Text>}</View></Pressable><Pressable style={s.habitInfo} onPress={()=>open(h)}><Text style={s.habitTitle}>{h.title}</Text><Text style={s.muted}>{h.category}</Text></Pressable><Pressable onPress={()=>open(h)} accessibilityLabel={'Editar '+h.title} hitSlop={10}><Text style={s.more}>···</Text></Pressable></View>;})}
    </>:<>
      <Text style={s.eyebrow}>HISTÓRICO REAL</Text><Text style={s.heading}>Evolução.</Text>
      <View style={s.period}>{([7,30] as const).map(n=><Pressable key={n} onPress={()=>setPeriod(n)} style={[s.periodItem,n===period&&s.periodActive]}><Text style={n===period?s.white:s.muted}>{n} dias</Text></Pressable>)}</View>
      <View style={s.summary}><Text style={s.big}>{stats.rate===null?'—':stats.rate+'%'}</Text><Text style={s.muted}>Taxa de conclusão · {stats.done}/{stats.possible} registros</Text><View style={s.track}><View style={[s.fill,{width:((stats.rate??0)+'%') as `${number}%`}]}/></View></View>
      <Text style={s.section}>Últimos 7 dias</Text><View style={s.chart}>{daysBack(today,7).map(d=>{const v=periodStats(habits,d,1);return <View key={d} style={s.barCol}><Text style={s.tiny}>{v.rate===null?'—':v.rate+'%'}</Text><View style={s.barTrack}><View style={[s.barFill,{height:((v.rate??0)+'%') as `${number}%`}]}/></View><Text style={s.tiny}>{d.slice(-2)}</Text></View>})}</View>
      <Text style={s.section}>Por hábito</Text>{habits.length===0?<Text style={s.muted}>Adicione hábitos para acompanhar seus dados.</Text>:habits.map(h=>{const v=periodStats([h],today,period);return <View key={h.id} style={s.statRow}><View style={s.habitInfo}><Text style={s.habitTitle}>{h.title}</Text><Text style={s.muted}>{v.done} de {v.possible} dias</Text></View><Text style={s.statNumber}>{v.rate===null?'—':v.rate+'%'}</Text></View>})}
      <Text style={s.note}>Os dias anteriores à criação de cada hábito não entram no cálculo. Os registros ficam no dispositivo.</Text>
    </>}
    </ScrollView>}
    <Modal visible={modal} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setModal(false)}><SafeAreaView style={s.root}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}><View style={s.sectionRow}><Text style={s.section}>{editing?'Editar hábito':'Novo hábito'}</Text><Pressable onPress={()=>setModal(false)}><Text style={s.link}>Fechar</Text></Pressable></View><Text style={s.eyebrow}>NOME</Text><TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Ex.: Estudar 30 minutos" placeholderTextColor="#777" maxLength={100}/><Text style={s.eyebrow}>ÁREA</Text><View style={s.chips}>{categories.map(c=><Pressable key={c} onPress={()=>setCategory(c)} style={[s.chip,c===category&&s.periodActive]}><Text style={c===category?s.white:s.body}>{c}</Text></Pressable>)}</View><Pressable disabled={!title.trim()||saving} onPress={save} style={[s.primary,(!title.trim()||saving)&&{opacity:.4}]}><Text style={s.white}>Salvar</Text></Pressable>{editing&&<Pressable disabled={saving} onPress={remove} style={s.delete}><Text style={s.muted}>Excluir hábito</Text></Pressable>}</ScrollView></KeyboardAvoidingView></SafeAreaView></Modal>
  </SafeAreaView>
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:'#FFFFFF'},header:{paddingHorizontal:24,paddingTop:12,paddingBottom:18,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},brand:{fontSize:14,fontWeight:'800',letterSpacing:2,color:'#111'},version:{fontSize:10,letterSpacing:1,color:'#666'},nav:{flexDirection:'row',paddingHorizontal:24,borderBottomWidth:1,borderColor:'#E5E5E5'},navItem:{flex:1,paddingVertical:14,alignItems:'center',borderBottomWidth:2,borderBottomColor:'transparent'},navActive:{borderBottomColor:'#111'},navText:{fontSize:15,color:'#666',fontWeight:'500'},activeText:{color:'#111',fontWeight:'700'},
 content:{padding:24,gap:16,paddingBottom:48},eyebrow:{fontSize:11,color:'#666',fontWeight:'600',letterSpacing:1,textTransform:'uppercase'},heading:{fontSize:48,fontWeight:'700',letterSpacing:-2.5,color:'#111'},summary:{borderWidth:1,borderColor:'#DDD',padding:20,gap:10,borderRadius:12},summaryRow:{flexDirection:'row',alignItems:'baseline',justifyContent:'space-between'},big:{fontSize:52,fontWeight:'700',letterSpacing:-3,color:'#111',fontVariant:['tabular-nums']},bigMuted:{color:'#999',fontSize:32},percent:{fontSize:22,color:'#111',fontWeight:'600'},muted:{fontSize:14,color:'#666',lineHeight:20},track:{height:5,backgroundColor:'#E8E8E8',borderRadius:4,overflow:'hidden'},fill:{height:'100%',backgroundColor:'#111'},sectionRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:8},section:{fontSize:19,fontWeight:'700',color:'#111'},link:{fontSize:15,fontWeight:'600',color:'#111',paddingVertical:8},empty:{padding:18,gap:8,backgroundColor:'#F6F6F6',borderRadius:10},body:{fontSize:15,color:'#111',lineHeight:22},habitRow:{flexDirection:'row',alignItems:'center',gap:14,borderBottomWidth:1,borderColor:'#E8E8E8',paddingVertical:12},checkTouch:{padding:4},check:{width:28,height:28,borderWidth:1.5,borderColor:'#111',borderRadius:6,alignItems:'center',justifyContent:'center'},checked:{backgroundColor:'#111'},tick:{color:'#FFF',fontSize:18,fontWeight:'700'},habitInfo:{flex:1,gap:4},habitTitle:{fontSize:17,color:'#111',fontWeight:'600'},more:{fontSize:26,color:'#666',fontWeight:'700'},period:{flexDirection:'row',gap:8},periodItem:{paddingVertical:10,paddingHorizontal:18,borderWidth:1,borderColor:'#DDD',borderRadius:8},periodActive:{backgroundColor:'#111',borderColor:'#111'},white:{color:'#FFF',fontSize:15,fontWeight:'600'},chart:{flexDirection:'row',gap:7,marginVertical:6},barCol:{flex:1,alignItems:'center',gap:8},tiny:{color:'#666',fontSize:10,fontVariant:['tabular-nums']},barTrack:{height:88,width:'75%',backgroundColor:'#EEE',borderRadius:4,justifyContent:'flex-end',overflow:'hidden'},barFill:{backgroundColor:'#111',width:'100%'},statRow:{flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderColor:'#EEE'},statNumber:{fontSize:24,fontWeight:'600',color:'#111',fontVariant:['tabular-nums']},note:{fontSize:12,lineHeight:18,color:'#666'},input:{borderWidth:1,borderColor:'#CCC',padding:15,borderRadius:8,fontSize:17,color:'#111'},chips:{flexDirection:'row',flexWrap:'wrap',gap:8},chip:{borderWidth:1,borderColor:'#DDD',borderRadius:8,padding:10},primary:{backgroundColor:'#111',borderRadius:8,padding:16,alignItems:'center'},delete:{alignItems:'center',padding:16},center:{flex:1,justifyContent:'center',padding:24,gap:16}
});
