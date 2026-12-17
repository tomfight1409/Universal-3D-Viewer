import {renderer,type Mesh} from './render';
export type Model={
 id:string;token:string;title:string;folder:string;access:string;expiry:number;revision:number;
 dimensions:number[];triangles:number;sizes:Record<string,number>;state:string;
};
export const admin='/api/admin',manage='/?verwaltung=1';
export const modeNames:Record<string,string>={private:'Privat',link:'Mit Passwort und Link',public:'In der Bibliothek'};
export const endpoint=(r:Model)=>'/api/model/'+r.token;
export const url=(r:Model)=>'/#modell/'+r.token;
export const expired=(r:Model)=>!!r.expiry&&r.expiry<=Date.now();
export const size=(n:number)=>(n>=1048576?(n/1048576).toLocaleString('de-DE',{maximumFractionDigits:1})+' MB':Math.ceil(n/1024)+' KB');
export const errorText=(e:unknown)=>e instanceof Error?e.message:'Aktion fehlgeschlagen.';
export async function api<T=unknown>(path:string,method='GET',data?:unknown,signal?:AbortSignal){
 const headers:Record<string,string>={'X-Library':'1'};
 if(data)headers['Content-Type']='application/json';
 const response=await fetch(path,{method,headers,cache:'no-store',body:data?JSON.stringify(data):undefined,signal});
 const obj=await response.json().catch(()=>({error:'Bitte Verbindung prüfen.'})) as {error?:string;salt?:string};
 if(response.status===401&&(path==='/api/gallery'||path.startsWith('/api/model/')))window.dispatchEvent(new Event('library-locked'));
 if(!response.ok)throw Object.assign(new Error(obj.error||'Anfrage fehlgeschlagen.'),{status:response.status,salt:obj.salt});
 return obj as T;
}
const hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
export async function verifier(password:string,salt=hex(crypto.getRandomValues(new Uint8Array(24)).buffer)){
 const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
 const value=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),hash:'SHA-256',iterations:600000},key,256);
 return {salt,proof:hex(value)};
}
export function read(file:File|null,publish:boolean,signal:AbortSignal,status:(msg:string)=>void){
 return new Promise<Mesh>((resolve,reject)=>{
  const w=new Worker('/mesh-worker.js');
  const stop=()=>{w.terminate();signal.removeEventListener('abort',cancel);};
  const cancel=()=>{stop();reject(Error('Abgebrochen.'));};
  if(signal.aborted){cancel();return;}
  signal.addEventListener('abort',cancel);
  w.onerror=()=>{stop();reject(Error('3D-Datei konnte nicht verarbeitet werden.'));};
  w.onmessage=e=>{
   if(e.data.message){status(e.data.message);return;}
   stop();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.result);
  };
  w.postMessage({file,publish});
 });
}
export async function thumbnail(m:Mesh):Promise<Blob>{
 const canvas=document.createElement('canvas');canvas.width=700;canvas.height=540;
 const view=renderer(canvas,m,true);
 try{return await new Promise<Blob>((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('Vorschaubild fehlt.')),'image/png'));}
 finally{view.dispose();}
}
export type Prepared=Pick<Mesh,'files'|'triangles'|'dimensions'|'warnings'>;
export async function upload(m:Prepared,title:string,folder:string,signal:AbortSignal,status:(s:string)=>void){
 const {files,triangles,dimensions}=m;
 const sizes=Object.fromEntries(Object.entries(files).map(([k,b])=>[k,b.size]));
 const {id}=await api<{id:string}>(admin,'POST',{title,folder,triangles,dimensions,sizes},signal);
 const path=admin+'/'+id;let sent=0;
 const manifest:string[]=[];
 const total=Object.values(sizes).reduce((a,b)=>a+b,0),step=8388608;
 try{
  for(const [k,file] of Object.entries(files)){
   for(let i=0;i<file.size;i+=step){
    const block=await file.slice(i,i+step).arrayBuffer();
    const hash=hex(await crypto.subtle.digest('SHA-256',block));
    const r=await fetch(path+'/part/'+k+'/'+i/step,{method:'PUT',body:block,headers:{'X-Library':'1','X-Content-Sha256':hash},signal});
    if(!r.ok)throw Error('Upload unterbrochen. Bitte erneut versuchen.');
    manifest.push(k+'/'+i/step+'/'+hash);
    sent+=block.byteLength;status('Hochladen · '+Math.floor(100*sent/total)+' %');
   }
  }
  status('Dateien prüfen …');
  const checksum=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(manifest.sort().join('|'))));
  return (await api<{model:Model}>(path+'/finish','POST',{manifest:checksum},signal)).model as Model;
 }catch(e){
  await api(path,'DELETE',{pending:true}).catch(()=>{});
  throw e;
 }
}
