import json, struct, zlib, os
from pathlib import Path
# Monochrome opaque 1024px icon, simple geometric L mark.
def png(path):
    n=1024
    rows=[]
    for y in range(n):
        row=bytearray()
        for x in range(n):
            white=(270<=x<385 and 250<=y<775) or (270<=x<755 and 660<=y<775)
            row.extend((255,255,255) if white else (17,17,17))
        rows.append(b'\0'+row)
    def chunk(tag,data):
        return struct.pack('>I',len(data))+tag+data+struct.pack('>I',zlib.crc32(tag+data)&0xffffffff)
    Path(path).write_bytes(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('>IIBBBBB',n,n,8,2,0,0,0))+chunk(b'IDAT',zlib.compress(b''.join(rows),9))+chunk(b'IEND',b''))
p=Path('app.json')
a=json.loads(p.read_text())
e=a['expo']
e.update(name='Legendary OS',version='1.4.0',description='Hábitos e evolução pessoal.',userInterfaceStyle='light')
e['ios']['bundleIdentifier']='com.legendarylife.quickhabittracker'
e['ios']['buildNumber']='5'
e['ios'].setdefault('infoPlist',{}).update(UIFileSharingEnabled=True,LSSupportsOpeningDocumentsInPlace=True)
e.get('extra',{}).pop('eas',None)
project=os.environ.get('EXPO_PROJECT_ID','').strip()
e['runtimeVersion']='legendary-ios-1.4-files-native'
e['updates']={'enabled':False}
if project:
    import uuid
    uuid.UUID(project)
    e.setdefault('extra',{})['eas']={'projectId':project}
    owner=os.environ.get('EXPO_OWNER','').strip()
    if owner: e['owner']=owner
    e['updates']={'enabled':True,'url':'https://u.expo.dev/'+project,'checkAutomatically':'ON_LOAD','fallbackToCacheTimeout':0,'requestHeaders':{'expo-channel-name':'production'}}
e['icon']='./assets/images/legendary-icon.png'
png(e['icon'])
for plugin in e.get('plugins',[]):
    if isinstance(plugin,list) and plugin[0]=='expo-splash-screen':
        plugin[1].update(image=e['icon'],imageWidth=96,backgroundColor='#111111')
e.setdefault('plugins',[]).append(['react-native-health',{'healthSharePermission':'O Legendary OS lê suas métricas de saúde para mostrar sua evolução pessoal no dispositivo.','healthUpdatePermission':'O Legendary OS não solicita gravação de dados nesta versão.'}])
p.write_text(json.dumps(a,indent=2))
