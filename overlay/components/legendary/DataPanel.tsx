import React,{useRef,useState} from 'react';
import {Alert,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import * as FS from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import * as Sharing from 'expo-sharing';
import * as Picker from 'expo-document-picker';
import * as Updates from 'expo-updates';
import {bytesToHex} from '@noble/hashes/utils';
import {seal,unseal,recoveryKey} from '../../services/backupCrypto';
import {snapshot,restore} from '../../services/database';
const dir=()=>{if(!FS.documentDirectory)throw Error('Armazenamento indisponível.');return FS.documentDirectory+'legendary-backups/';};
async function ensure(){const path=dir();await FS.makeDirectoryAsync(path,{intermediates:true});return path;}
async function write(prefix:string,data:string){const p=await ensure();const uri=p+prefix+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.legendary';await FS.writeAsStringAsync(uri,data);return uri;}
export function DataPanel({onRestore}:{onRestore:()=>Promise<void>}){
 const [key,setKey]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState(''),[reveal,setReveal]=useState(false);
 const lock=useRef(false);
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setStatus('');try{await fn();}catch(e){Alert.alert('Operação não concluída',e instanceof Error?e.message:'Tente novamente.');}finally{lock.current=false;setBusy(false);}}
 async function share(uri:string){if(!await Sharing.isAvailableAsync())throw Error('Compartilhamento não disponível.');await Sharing.shareAsync(uri,{mimeType:'application/octet-stream',dialogTitle:'Salvar backup criptografado'});}
 async function generate(){await run(async()=>{setKey(bytesToHex(await Crypto.getRandomBytesAsync(32)));setReveal(true);setStatus('Guarde a chave em local seguro, separado do arquivo. Não é possível recuperá-la pelo app.');});}
 async function exportData(){await run(async()=>{recoveryKey(key);const encrypted=seal(await snapshot(),key,await Crypto.getRandomBytesAsync(12));unseal(encrypted,key);const uri=await write('backup',encrypted);await share(uri);setStatus('Arquivo criptografado criado e verificado. Confirme o salvamento no destino escolhido.');});}
 async function importData(){await run(async()=>{recoveryKey(key);const picked=await Picker.getDocumentAsync({copyToCacheDirectory:true,multiple:false});if(picked.canceled)return;const f=picked.assets[0];let data;try{const info=await FS.getInfoAsync(f.uri);if(!info.exists||info.size>24000000)throw Error('Arquivo inexistente ou grande demais.');data=unseal(await FS.readAsStringAsync(f.uri),key);}finally{if(FS.cacheDirectory&&f.uri.startsWith(FS.cacheDirectory))await FS.deleteAsync(f.uri,{idempotent:true}).catch(()=>{});}
 const confirmed=await new Promise<boolean>(resolve=>Alert.alert('Restaurar backup?',`Substituir registros por ${data.habits.length} hábitos e ${data.tasks.length} tarefas${data.schema===2?', além de '+(data.health?.length??0)+' métricas importadas':''}? Uma cópia preventiva criptografada será mantida neste iPhone.`,[{text:'Cancelar',style:'cancel',onPress:()=>resolve(false)},{text:'Restaurar',style:'destructive',onPress:()=>resolve(true)}],{cancelable:false}));
 if(!confirmed)return;const previous=seal(await snapshot(),key,await Crypto.getRandomBytesAsync(12));unseal(previous,key);await write('preventivo',previous);await restore(data);await onRestore();setStatus('Restauração concluída. A cópia preventiva pode ser compartilhada abaixo.');});}
 async function latest(){await run(async()=>{const p=await ensure();const files=(await FS.readDirectoryAsync(p)).filter(f=>f.startsWith('preventivo-')&&f.endsWith('.legendary')).sort();if(!files.length)throw Error('Nenhuma cópia preventiva encontrada.');await share(p+files[files.length-1]);});}
 async function update(){await run(async()=>{if(!Updates.isEnabled){setStatus('OTA ainda não ativada nesta compilação. É necessário vincular o projeto Expo.');return;}const check=await Updates.checkForUpdateAsync();if(!check.isAvailable){setStatus('Nenhuma atualização disponível.');return;}await Updates.fetchUpdateAsync();Alert.alert('Atualização baixada','Reiniciar o aplicativo para aplicar?', [{text:'Depois',style:'cancel'},{text:'Reiniciar',onPress:()=>{void Updates.reloadAsync().catch(()=>Alert.alert('Reinicie o aplicativo manualmente.'));}}]);});}
 const btn=(name:string,fn:()=>void)=><Pressable disabled={busy} onPress={fn} style={[s.button,busy&&{opacity:.45}]}><Text style={s.white}>{name}</Text></Pressable>;
 return <View style={s.wrap}><Text style={s.eyebrow}>CONTROLE LOCAL</Text><Text style={s.heading}>Dados.</Text><Text style={s.section}>Backup criptografado</Text><Text style={s.muted}>Inclui hábitos, tarefas e métricas importadas pelos Atalhos. Consultas diretas ao HealthKit não são armazenadas. O arquivo usa AES-256-GCM. Você pode salvar no app Arquivos ou Google Drive, manualmente. A chave não é enviada nem armazenada pelo app.</Text>{btn('Gerar chave de recuperação',generate)}
 <TextInput secureTextEntry={!reveal} autoCapitalize="none" autoCorrect={false} style={s.input} value={key} onChangeText={setKey} placeholder="Chave de 64 caracteres" placeholderTextColor="#777"/>
 <Pressable onPress={()=>setReveal(!reveal)}><Text style={s.text}>{reveal?'Ocultar chave':'Mostrar chave'}</Text></Pressable>{reveal&&!!key&&<Text selectable style={s.key}>{key}</Text>}
 {btn('Exportar e compartilhar backup',exportData)}{btn('Restaurar backup',importData)}{btn('Compartilhar última cópia preventiva',latest)}
 <Text style={s.section}>Atualizações</Text><Text style={s.muted}>Versão nativa: 1.4.0 · OTA {Updates.isEnabled?'configurada':'não configurada'}. Atualizações nativas ainda exigem IPA. Não há envio automático de dados pessoais.</Text>{btn('Verificar atualizações',update)}
 {!!status&&<Text style={s.muted}>{status}</Text>}<Text style={s.muted}>O banco local usa a proteção do iOS, não criptografia própria. Não desinstale antes de exportar um backup e guardar a chave.</Text></View>
}
const s=StyleSheet.create({wrap:{gap:14},eyebrow:{fontSize:11,color:'#666',letterSpacing:1,fontWeight:'600'},heading:{fontSize:44,fontWeight:'700',letterSpacing:-2,color:'#111'},section:{fontSize:19,fontWeight:'700',color:'#111',marginTop:8},muted:{fontSize:14,color:'#666',lineHeight:21},text:{fontSize:15,color:'#111'},key:{fontFamily:'monospace',fontSize:13,color:'#111'},input:{borderWidth:1,borderColor:'#DDD',borderRadius:8,padding:12,fontSize:16,color:'#111'},button:{backgroundColor:'#111',padding:14,borderRadius:8,alignItems:'center'},white:{color:'#fff',fontSize:14,fontWeight:'600'}});
