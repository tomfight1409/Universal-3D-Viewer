'use strict';
importScripts('/codec.js');

const progress=message=>postMessage({message});
const mm={micron:.001,millimeter:1,centimeter:10,inch:25.4,foot:304.8,meter:1000,
  'STL-Einheiten (meist mm)':1,'OBJ-Einheiten':1,'m (GLB-Standard)':1000};
function binarySTL(chunks,n){
 const head=new DataView(new ArrayBuffer(84));
 head.setUint32(80,n,true);
 const parts=[head];
 for(const {p} of chunks){
  const block=new DataView(new ArrayBuffer(50*(p.length/9)));
  for(let i=0,k=0;i<p.length;i+=9,k+=50){
   const ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2];
   const bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2];
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,L=Math.hypot(x,y,z)||1;
   block.setFloat32(k,x/L,true);block.setFloat32(k+4,y/L,true);block.setFloat32(k+8,z/L,true);
   for(let j=0;j<9;j++)block.setFloat32(k+12+4*j,p[i+j],true);
  }
  parts.push(new Blob([block]));
 }
 return new Blob(parts,{type:'model/stl'});
}
// Built only on the visitor's device while the public gallery is empty.
function demo(){
 const n=240,h=66,paint=[37,166,153];
 const p=new Float32Array(n*(4*h+4)*9),c=new Uint8Array(p.length);
 let offset=0;
 const tri=(a,b,d)=>{for(const pt of [a,b,d]){p.set(pt,offset);c.set(paint,offset);offset+=3;}};
 const slice=(z,offset)=>Array.from({length:n},(_,i)=>{
   const a=2*Math.PI*i/n,t=z/108;
   const r=28+10*Math.sin(1.5*Math.PI*t+.1)+1.8*Math.cos(20*a-13*t)-offset;
   return [r*Math.cos(a),r*Math.sin(a),z];
 });
 const join=(p,q)=>p.forEach((v,i)=>{const j=(i+1)%n;tri(v,p[j],q[j]);tri(v,q[j],q[i]);});
 let ext=slice(0,0),inside=slice(2,2);
 for(let i=0;i<n;i++){
   const j=(i+1)%n;
   tri([0,0,0],ext[j],ext[i]);tri([0,0,2],inside[i],inside[j]);
 }
 for(let i=1;i<=h;i++){
   const a=slice(108*i/h,0),b=slice(2+106*i/h,2);
   join(ext,a);join(b,inside);ext=a;inside=b;
 }
 join(ext,inside);
 return {chunks:[{p,c}],units:'millimeter',warn:[]};
}
async function convert(file,publish){
 if(file && file.size>512*1024*1024)throw Error('Eingabedatei größer als 512 MiB.');
 const mesh=file?await makeImporter(progress)(file):demo();
 const factor=Object.hasOwn(mm,mesh.units)?mm[mesh.units]:0;
 if(!factor)throw Error('Unbekannte Maßeinheit. Bitte als 3MF mit Maßeinheit speichern.');
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],groups=new Map();
 const chunks=mesh.chunks;
 let triangles=0;
 for(const chunk of chunks){
  const {p}=chunk;
  if(!chunk.c){
   chunk.c=new Uint8Array(p.length);
   for(let i=0;i<p.length;i+=3)chunk.c.set([181,196,209],i);
  }
  if(p.length%9||chunk.c.length!==p.length)throw Error('Unvollständige Geometriedaten.');
  for(let i=0;i<p.length;i++){
   if(factor!==1)p[i]*=factor;
   if(!Number.isFinite(p[i]))throw Error('Ungültige Koordinaten.');
   const j=i%3;min[j]=Math.min(min[j],p[i]);max[j]=Math.max(max[j],p[i]);
  }
  triangles+=p.length/9;
  const id=chunk.part??0;
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(chunk);
 }
 if(!triangles||triangles>8000000)throw Error('Das Modell muss mindestens ein und höchstens 8 Millionen Dreiecke enthalten.');
 const dimensions=max.map((a,i)=>a-min[i]);
 if(!Math.max(...dimensions))throw Error('Das Modell hat keine räumliche Ausdehnung.');
 const files={};
 if(publish){
  progress('3MF mit Modellfarben erstellen …');
  const prepared=[];
  for(const part of groups.values()){
   const t=await PaintCore.indexGroup(part,()=>{},async()=>{});
   prepared.push({...t,chunks:part,label:'Teil '+(prepared.length+1)});
  }
  // Rebuild geometry only. Do not copy slicer settings, notes, previews or project files.
  files['3mf']=(await Safe3MF.create(prepared,'millimeter',{mode:'standard'},()=>{},async()=>{})).blob;
  if(files['3mf'].size>320*1024*1024)throw Error('Die erzeugte 3MF ist größer als 320 MiB.');
  progress('STL in Millimetern erstellen …');
  files.stl=binarySTL(chunks,triangles);
 }
 const transfer=new Set(chunks.flatMap(c=>[c.p.buffer,c.c.buffer]));
 postMessage({result:{chunks,min,max,dimensions,triangles,files,warnings:mesh.warn||[]}},[...transfer]);
}
onmessage=({data})=>convert(data.file,data.publish).catch(e=>postMessage({error:e.message||'Die Datei konnte nicht gelesen werden.'}));
