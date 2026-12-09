/* V2.1: exact-coordinate topology, selection, 3MF writer. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
const key=(r,g,b)=>(r<<16)|(g<<8)|b;
const rgb=k=>[(k>>>16)&255,(k>>>8)&255,k&255];
const hex=k=>k.toString(16).padStart(6,'0').toUpperCase();
const escapeXML=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
function faceKey(c,t){let i=t*9;return key(Math.round((c[i]+c[i+3]+c[i+6])/3),Math.round((c[i+1]+c[i+4]+c[i+7])/3),Math.round((c[i+2]+c[i+5]+c[i+8])/3));}
function flatColor(c,i,k){const v=rgb(k);for(let n=0;n<9;n++)c[i+n]=v[n%3];}
function sameFlat(c,i,k){return key(c[i],c[i+1],c[i+2])===k&&key(c[i+3],c[i+4],c[i+5])===k&&key(c[i+6],c[i+7],c[i+8])===k;}
function hash3(a,b,c){let h=Math.imul(a,0x9e3779b1)^Math.imul(b,0x85ebca77)^Math.imul(c,0xc2b2ae3d);h^=h>>>16;return h>>>0;}
async function indexGroup(chunks,report=()=>{},yieldFn=pause){
 const count=chunks.reduce((n,c)=>n+c.p.length/3,0);
 if(count>50331645)throw Error('Modellgruppe zu groß für den Editor.');
 const xyz=new Float32Array(count*3), bits=new Uint32Array(xyz.buffer),idx=new Uint32Array(count);
 let tab=new Uint32Array(1024),nv=0,n=0,degenerate=0;
 function grow(){let old=tab;tab=new Uint32Array(old.length*2);for(let v of old){if(!v)continue;let j=(v-1)*3,k=hash3(bits[j],bits[j+1],bits[j+2])&(tab.length-1);while(tab[k])k=(k+1)&(tab.length-1);tab[k]=v;}}
 for(let chunk of chunks){let p=chunk.p,b=new Uint32Array(p.buffer,p.byteOffset,p.length);for(let i=0;i<p.length;i+=3){
  let a=b[i]===0x80000000?0:b[i],d=b[i+1]===0x80000000?0:b[i+1],c=b[i+2]===0x80000000?0:b[i+2];
  let h=hash3(a,d,c)&(tab.length-1),v=tab[h];while(v){let j=(v-1)*3;if(bits[j]===a&&bits[j+1]===d&&bits[j+2]===c)break;h=(h+1)&(tab.length-1);v=tab[h];}
  if(!v){let j=nv*3;bits[j]=a;bits[j+1]=d;bits[j+2]=c;v=++nv;tab[h]=v;if(nv*10>tab.length*7)grow();}idx[n++]=v-1;
 }report(n/count);await yieldFn();}
 for(let i=0;i<idx.length;i+=3)if(idx[i]===idx[i+1]||idx[i]===idx[i+2]||idx[i+1]===idx[i+2])degenerate++;
 return {xyz:xyz.slice(0,nv*3),idx,degenerate};
}
async function adjacency(g,yieldFn=pause){if(g.offsets)return;let n=g.xyz.length/3,offs=new Uint32Array(n+1);for(let x of g.idx)offs[x+1]++;for(let i=1;i<=n;i++)offs[i]+=offs[i-1];let cur=offs.slice(0,n),inc=new Uint32Array(g.idx.length);for(let i=0;i<g.idx.length;i++){inc[cur[g.idx[i]]++]=Math.floor(i/3);if(i&&i%900000===0)await yieldFn();}g.offsets=offs;g.inc=inc;}
function normal(g,t){let a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3,p=g.xyz,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);return l?[x/l,y/l,z/l]:null;}
function centroid(g,t){let a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3,p=g.xyz;return [(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3];}
async function region(g,seed,colors,opts={},yieldFn=pause){
 await adjacency(g,yieldFn);let count=g.idx.length/3,seen=new Uint8Array(count),q=new Uint32Array(count),end=1;q[0]=seed;seen[seed]=1;
 const origin=opts.point||centroid(g,seed),col=colors[seed],angle=opts.angle??45,cos=Math.cos(angle*Math.PI/180),r2=(opts.radius??Infinity)**2;
 for(let h=0;h<end;h++){let t=q[h],a=g.idx[t*3],b=g.idx[t*3+1],c=g.idx[t*3+2],nt=angle<180?normal(g,t):null;
  for(let [v,w] of [[a,b],[b,c],[c,a]]){for(let j=g.offsets[v];j<g.offsets[v+1];j++){let u=g.inc[j];if(seen[u])continue;let i=u*3;if(g.idx[i]!==w&&g.idx[i+1]!==w&&g.idx[i+2]!==w)continue;
   if(opts.same&&colors[u]!==col)continue;
   if(Number.isFinite(r2)){let p=centroid(g,u),dx=p[0]-origin[0],dy=p[1]-origin[1],dz=p[2]-origin[2];if(dx*dx+dy*dy+dz*dz>r2)continue;}
   if(angle<180){let nu=normal(g,u);if(!nt||!nu||nt[0]*nu[0]+nt[1]*nu[1]+nt[2]*nu[2]<cos-1e-8)continue;}
   seen[u]=1;q[end++]=u;
  }}if(h&&h%16000===0)await yieldFn();
 }return q.subarray(0,end);
}
const table=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;table[i]=c;}
function crcUpdate(crc,data){for(let x of data)crc=table[(crc^x)&255]^(crc>>>8);return crc>>>0;}
function zipHeader(name,method,crc,packed,size,offset=null){const n=new TextEncoder().encode(name),central=offset!==null,h=new Uint8Array((central?46:30)+n.length),v=new DataView(h.buffer);v.setUint32(0,central?0x02014b50:0x04034b50,true);if(central){v.setUint16(4,20,true);v.setUint16(6,20,true);v.setUint16(10,method,true);v.setUint16(14,33,true);v.setUint32(16,crc,true);v.setUint32(20,packed,true);v.setUint32(24,size,true);v.setUint16(28,n.length,true);v.setUint32(42,offset,true);h.set(n,46);}else{v.setUint16(4,20,true);v.setUint16(8,method,true);v.setUint16(12,33,true);v.setUint32(14,crc,true);v.setUint32(18,packed,true);v.setUint32(22,size,true);v.setUint16(26,n.length,true);h.set(n,30);}return h;}
async function zipEntry(name,source,compress=true){let crc=0xffffffff,size=0,stored=[],method=0,writer=null,output=null;
 if(compress&&typeof CompressionStream!=='undefined'){try{let cs=new CompressionStream('deflate-raw');writer=cs.writable.getWriter();output=new Response(cs.readable).blob();method=8;}catch(e){writer=null;}}
 try{for await(let str of source){let data=new TextEncoder().encode(str);size+=data.length;if(size>=0xffffffff)throw Error('ZIP64 wird nicht unterstützt.');crc=crcUpdate(crc,data);if(writer)await writer.write(data);else stored.push(data);}if(writer)await writer.close();let blob=writer?await output:new Blob(stored);return {name,method,crc:(crc^0xffffffff)>>>0,size,blob};}catch(e){if(writer){try{await writer.abort(e);}catch(_){}try{await output;}catch(_){}}throw e;}}
async function makeZip(entries){let offset=0,files=[],central=[];for(let e of entries){let h=zipHeader(e.name,e.method,e.crc,e.blob.size,e.size),c=zipHeader(e.name,e.method,e.crc,e.blob.size,e.size,offset);files.push(h,e.blob);central.push(c);offset+=h.length+e.blob.size;if(offset>=0xffffffff)throw Error('ZIP64 wird nicht unterstützt.');}let cdSize=central.reduce((n,c)=>n+c.length,0),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,cdSize,true);v.setUint32(16,offset,true);return new Blob([...files,...central,end],{type:'model/3mf'});}
function paletteOf(groups){let pal=new Map(),mixed=false;for(let g of groups)for(let c of g.chunks){for(let i=0;i<c.c.length;i+=9){let a=key(c.c[i],c.c[i+1],c.c[i+2]),b=key(c.c[i+3],c.c[i+4],c.c[i+5]),d=key(c.c[i+6],c.c[i+7],c.c[i+8]);if(a!==b||a!==d)mixed=true;for(let k of [a,b,d])if(!pal.has(k))pal.set(k,pal.size);}}return {pal,mixed};}
async function* modelXML(groups,unit,report=()=>{},yieldFn=pause){
 let {pal,mixed}=paletteOf(groups),n=0;
 yield '<?xml version="1.0" encoding="UTF-8"?><model unit="'+escapeXML(unit)+'" xml:lang="de-DE" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02"'+(mixed?' requiredextensions="m"':'')+'><resources><basematerials id="1">';
 let buf=[];for(let k of pal.keys()){let h=hex(k);buf.push('<base name="#'+h+'" displaycolor="#'+h+'FF"/>');if(buf.length>=8192){yield buf.join('');buf=[];}}yield buf.join('')+'</basematerials>';buf=[];
 if(mixed){yield '<m:colorgroup id="2">';for(let k of pal.keys()){buf.push('<m:color color="#'+hex(k)+'FF"/>');if(buf.length>=8192){yield buf.join('');buf=[];}}yield buf.join('')+'</m:colorgroup>';buf=[];}
 for(let g of groups){let id=n+3;yield '<object id="'+id+'" type="model" name="'+escapeXML(g.label||'Objekt '+(n+1))+'" pid="1" pindex="0"><mesh><vertices>';const p=g.xyz;for(let i=0;i<p.length;i+=3){buf.push('<vertex x="'+p[i]+'" y="'+p[i+1]+'" z="'+p[i+2]+'"/>');if(buf.length>=8192){yield buf.join('');buf=[];await yieldFn();}}yield buf.join('')+'</vertices><triangles>';buf=[];
  let t=0;for(let c of g.chunks){for(let i=0;i<c.c.length;i+=9,t+=3){let a=pal.get(key(c.c[i],c.c[i+1],c.c[i+2])),b=pal.get(key(c.c[i+3],c.c[i+4],c.c[i+5])),d=pal.get(key(c.c[i+6],c.c[i+7],c.c[i+8]));buf.push('<triangle v1="'+g.idx[t]+'" v2="'+g.idx[t+1]+'" v3="'+g.idx[t+2]+'" pid="'+(a===b&&a===d?'1" p1="'+a:'2" p1="'+a+'" p2="'+b+'" p3="'+d)+'"/>');if(buf.length>=8192){yield buf.join('');buf=[];report(n,t/3,g.idx.length/3);await yieldFn();}}}if(t!==g.idx.length)throw Error('Dreiecksanzahl stimmt nicht überein.');yield buf.join('')+'</triangles></mesh></object>';buf=[];n++;
 }yield '</resources><build>'+groups.map((g,i)=>'<item objectid="'+(i+3)+'"/>').join('')+'</build></model>';
}
async function export3MF(groups,unit,report=()=>{},yieldFn=pause){
 const ct='<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>';
 const rel='<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>';
 let entries=[await zipEntry('[Content_Types].xml',[ct],false),await zipEntry('_rels/.rels',[rel],false),await zipEntry('3D/3dmodel.model',modelXML(groups,unit,report,yieldFn))];return makeZip(entries);
}
root.PaintCore={key,rgb,hex,faceKey,flatColor,sameFlat,indexGroup,adjacency,region,centroid,crcUpdate,zipHeader,paletteOf,modelXML,export3MF};
})(globalThis);
