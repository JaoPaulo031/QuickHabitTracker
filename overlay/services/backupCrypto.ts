import { gcm } from '@noble/ciphers/aes';
import { hexToBytes, bytesToHex } from '@noble/hashes/utils';
import { validateSnapshot, type Snapshot } from './model';
const utf8ToBytes=(s:string)=>{const encoded=encodeURIComponent(s);const bytes:number[]=[];for(let i=0;i<encoded.length;i++){if(encoded[i]==='%'){bytes.push(parseInt(encoded.slice(i+1,i+3),16));i+=2;}else bytes.push(encoded.charCodeAt(i));}return Uint8Array.from(bytes);};
const bytesToUtf8=(b:Uint8Array)=>decodeURIComponent(Array.from(b,x=>'%'+x.toString(16).padStart(2,'0')).join(''));
const label='LegendaryOS|AES-256-GCM|1';
export function recoveryKey(s:string){const key=s.trim().toLowerCase();if(!/^[0-9a-f]{64}$/.test(key))throw Error('Informe a chave de recuperação de 64 caracteres.');return hexToBytes(key);}
export function seal(data:Snapshot,key:string,nonce:Uint8Array){if(nonce.length!==12)throw Error('Nonce inválido');const clear=utf8ToBytes(JSON.stringify(validateSnapshot(data)));const encrypted=gcm(recoveryKey(key),nonce,utf8ToBytes(label)).encrypt(clear);return JSON.stringify({format:label,nonce:bytesToHex(nonce),ciphertext:bytesToHex(encrypted)});}
export function unseal(text:string,key:string):Snapshot{if(text.length>24000000)throw Error('Backup excede o limite de 24 MB.');const x=JSON.parse(text);if(!x||x.format!==label||typeof x.nonce!=='string'||!/^[a-f0-9]{24}$/.test(x.nonce)||typeof x.ciphertext!=='string'||x.ciphertext.length<32||x.ciphertext.length%2||!/^[a-f0-9]+$/.test(x.ciphertext))throw Error('Arquivo inválido.');const data=gcm(recoveryKey(key),hexToBytes(x.nonce),utf8ToBytes(label)).decrypt(hexToBytes(x.ciphertext));return validateSnapshot(JSON.parse(bytesToUtf8(data)));}
