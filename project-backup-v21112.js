/* Universal 3D Viewer: local, transactional geometry and color snapshots. */
(function(root){
'use strict';
const DB='Universal3DViewer-projects-v1', MAGIC='U3DVPRJ2', LEGACY_MAGIC='U3DVPRJ1', MAX_HEADER=8*1024*1024, MAX_TRI=16777214;
let dbPromise=null;
function assert(ok,msg){if(!ok)throw Error(msg);}
function metaCheck(m){assert(m&&m.version===1&&typeof m.name==='string'&&typeof m.units==='string'&&Number.isInteger(m.triangles)&&m.triangles>0&&m.triangles<=MAX_TRI&&Number.isInteger(m.count)&&m.count>0&&m.count<=m.triangles,'Ungültiger Projektkopf.');}
function rowCheck(r){assert(r&&r.p instanceof Float32Array&&r.c instanceof Uint8Array&&r.original instanceof Uint8Array&&r.p.length>0&&r.p.length%9===0&&r.c.length===r.p.length&&r.original.length===r.p.length&&Number.isSafeInteger(r.part)&&r.part>=0&&typeof r.label==='string','Ungültiger Projektblock.');}
function finish(meta,chunks){metaCheck(meta);assert(chunks.length===meta.count,'Projektblöcke fehlen.');let n=0,palette=new Set();for(const r of chunks){rowCheck(r);n+=r.p.length/9;for(const x of r.p)assert(Number.isFinite(x),'Ungültige Koordinate.');for(let i=0;i<r.c.length&&palette.size<32;i+=3)palette.add(r.c[i]+','+r.c[i+1]+','+r.c[i+2]);}assert(n===meta.triangles,'Dreiecksanzahl stimmt nicht.');return {chunks,palette:[...palette],units:meta.units,warn:Array.isArray(meta.warn)?meta.warn.filter(x=>typeof x==='string'):[],projectMeta:meta};}
function id(){return root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);}
function open(){if(dbPromise)return dbPromise;dbPromise=new Promise((resolve,reject)=>{let r=indexedDB.open(DB,1),failed=false;r.onupgradeneeded=()=>{let d=r.result;for(const [name,keyPath] of [['meta','id'],['geometry',['id','i']],['colors',['id','i']]])if(!d.objectStoreNames.contains(name))d.createObjectStore(name,{keyPath});};r.onerror=()=>{failed=true;reject(r.error||Error('Lokaler Speicher nicht verfügbar.'));};r.onblocked=()=>{failed=true;reject(Error('Lokaler Speicher durch anderen Tab blockiert.'));};r.onsuccess=()=>{const d=r.result;if(failed){d.close();return;}d.onversionchange=()=>{d.close();dbPromise=null;};resolve(d);};}).catch(e=>{dbPromise=null;throw e;});return dbPromise;}
function done(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Sicherung abgebrochen.'));tx.onerror=()=>{};});}
function request(r){return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Speicherzugriff fehlgeschlagen.'));});}
function writeTx(db){try{return db.transaction(['meta','geometry','colors'],'readwrite',{durability:'strict'});}catch(_){return db.transaction(['meta','geometry','colors'],'readwrite');}}
async function save(meta,rows,initial){metaCheck(meta);assert(typeof meta.id==='string'&&meta.id.length>0&&Number.isSafeInteger(meta.revision)&&meta.revision>=0,'Ungültige Sicherungs-ID.');const seen=new Set();for(const r of rows){rowCheck(r);assert(Number.isInteger(r.i)&&r.i>=0&&r.i<meta.count&&!seen.has(r.i),'Ungültiger Blockindex.');seen.add(r.i);}assert(!initial||rows.length===meta.count,'Erstsicherung unvollständig.');const db=await open(),tx=writeTx(db),complete=done(tx);complete.catch(()=>{});let failure=null;try{const m=tx.objectStore('meta'),g=tx.objectStore('geometry'),c=tx.objectStore('colors'),read=m.get(meta.id);read.onsuccess=()=>{try{const prev=read.result;if(initial)assert(!prev,'Sicherungs-ID bereits vorhanden.');else assert(prev&&prev.count===meta.count&&prev.triangles===meta.triangles&&prev.revision<meta.revision,'Sicherungsversion fehlt oder ist veraltet.');for(const r of rows){if(initial)g.put({id:meta.id,i:r.i,p:r.p,original:r.original,part:r.part,label:r.label});c.put({id:meta.id,i:r.i,c:r.c});}m.put(meta);}catch(e){failure=e;try{tx.abort();}catch(_){}}};}catch(e){failure=e;try{tx.abort();}catch(_){}}try{await complete;}catch(e){throw failure||e;}if(failure)throw failure;return meta;}
// Capture current CPU data inside the active transaction. IDB put serializes
// each value by value during the call; no await or user event between rows.
async function saveCurrent(id,snapshot){
 assert(typeof id==='string'&&id.length>0&&typeof snapshot==='function','Ungültige Sicherungs-ID.');
 const db=await open(),tx=writeTx(db),complete=done(tx);complete.catch(()=>{});
 let failure=null,captured=null;
 try{
  const m=tx.objectStore('meta'),g=tx.objectStore('geometry'),c=tx.objectStore('colors'),read=m.get(id);
  read.onsuccess=()=>{
   try{
    const prev=read.result,{meta,rows,initial}=snapshot();
    metaCheck(meta);assert(meta.id===id&&Number.isSafeInteger(meta.revision)&&meta.revision>=0,'Ungültige Sicherungsversion.');
    const seen=new Set();let faces=0;
    for(const r of rows){rowCheck(r);assert(Number.isInteger(r.i)&&r.i>=0&&r.i<meta.count&&!seen.has(r.i),'Ungültiger Blockindex.');seen.add(r.i);faces+=r.p.length/9;}
    if(initial)assert(!prev&&rows.length===meta.count&&faces===meta.triangles,'Erstsicherung unvollständig oder ID bereits vorhanden.');
    else assert(prev&&prev.count===meta.count&&prev.triangles===meta.triangles&&prev.revision<meta.revision,'Sicherungsversion fehlt oder ist veraltet.');
    for(const r of rows){if(initial)g.put({id,i:r.i,p:r.p,original:r.original,part:r.part,label:r.label});c.put({id,i:r.i,c:r.c});}
    m.put(meta);captured=meta;
   }catch(err){failure=err;try{tx.abort();}catch(_){}}
  };
 }catch(err){failure=err;try{tx.abort();}catch(_){}}
 try{await complete;}catch(err){throw failure||err;}
 if(failure)throw failure;
 assert(captured,'Sicherung ohne Momentaufnahme.');return captured;
}
function range(id){return IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER]);}
async function load(id){const db=await open(),tx=db.transaction(['meta','geometry','colors'],'readonly'),complete=done(tx);complete.catch(()=>{});const [m,g,c]=await Promise.all([request(tx.objectStore('meta').get(id)),request(tx.objectStore('geometry').getAll(range(id))),request(tx.objectStore('colors').getAll(range(id)))]);await complete;metaCheck(m);assert(g.length===m.count&&c.length===m.count,'Lokale Sicherung unvollständig.');return finish(m,g.map((r,i)=>{assert(r.i===i&&c[i].i===i,'Farbblock-Zuordnung fehlerhaft.');return {...r,c:c[i].c};}));}
async function list(){const db=await open(),tx=db.transaction('meta','readonly'),complete=done(tx);complete.catch(()=>{});const rows=await request(tx.objectStore('meta').getAll());await complete;return rows.sort((a,b)=>b.updated-a.updated);}
async function remove(id){const db=await open(),tx=writeTx(db),complete=done(tx);complete.catch(()=>{});tx.objectStore('meta').delete(id);tx.objectStore('geometry').delete(range(id));tx.objectStore('colors').delete(range(id));await complete;}
const crcTable=new Uint32Array(256);
for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[i]=c;}
function checksum(...views){let c=0xffffffff;for(const view of views){const bytes=new Uint8Array(view.buffer,view.byteOffset,view.byteLength);for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);}return (c^0xffffffff)>>>0;}
function pack(meta,rows){metaCheck(meta);assert(rows.length===meta.count,'Projektblöcke fehlen.');let total=0;const blocks=rows.map(r=>{rowCheck(r);total+=r.p.length/9;return {n:r.p.length,part:r.part,label:r.label,crc:checksum(r.p,r.original,r.c)};});assert(total===meta.triangles,'Dreiecksanzahl stimmt nicht.');const header=new TextEncoder().encode(JSON.stringify({meta,blocks}));assert(header.length<=MAX_HEADER,'Projektkopf zu groß.');const pre=new Uint8Array(16),dv=new DataView(pre.buffer);pre.set(new TextEncoder().encode(MAGIC));dv.setUint32(8,header.length,true);dv.setUint32(12,checksum(header),true);const parts=[pre,header];for(const r of rows)parts.push(r.p,r.original,r.c);return new Blob(parts,{type:'application/octet-stream'});}
async function unpack(file){assert(file.size>=12,'Projektdatei zu kurz.');const pre=new Uint8Array(await file.slice(0,16).arrayBuffer()),magic=new TextDecoder().decode(pre.subarray(0,8)),legacy=magic===LEGACY_MAGIC;assert(legacy||magic===MAGIC,'Keine U3DV-Projektdatei.');const prefix=legacy?12:16,dv=new DataView(pre.buffer);assert(pre.length>=prefix,'Projektdatei zu kurz.');const len=dv.getUint32(8,true);assert(len>0&&len<=MAX_HEADER&&prefix+len<=file.size,'Ungültiger Projektkopf.');const header=new Uint8Array(await file.slice(prefix,prefix+len).arrayBuffer());if(!legacy)assert(checksum(header)===dv.getUint32(12,true),'Projektkopf beschädigt (Prüfsumme).');const {meta,blocks}=JSON.parse(new TextDecoder().decode(header));metaCheck(meta);assert(Array.isArray(blocks)&&blocks.length===meta.count,'Projektblöcke fehlen.');let size=prefix+len,n=0;for(const b of blocks){assert(Number.isSafeInteger(b.n)&&b.n>0&&b.n%9===0&&Number.isSafeInteger(b.part)&&b.part>=0&&typeof b.label==='string','Ungültige Blockgröße.');if(!legacy)assert(Number.isInteger(b.crc)&&b.crc>=0&&b.crc<=0xffffffff,'Projekt-Prüfsumme fehlt oder ist ungültig.');size+=b.n*6;n+=b.n/9;}assert(size===file.size&&n===meta.triangles,'Projektdatei unvollständig oder beschädigt.');let at=prefix+len,rows=[];for(const b of blocks){const p=new Float32Array(await file.slice(at,at+b.n*4).arrayBuffer());at+=b.n*4;const original=new Uint8Array(await file.slice(at,at+b.n).arrayBuffer());at+=b.n;const c=new Uint8Array(await file.slice(at,at+b.n).arrayBuffer());at+=b.n;if(!legacy)assert(checksum(p,original,c)===b.crc,'Projektblock '+(rows.length+1)+' beschädigt (Prüfsumme).');rows.push({p,original,c,part:b.part,label:b.label});}return finish(meta,rows);}
root.ProjectBackup21111={id,save,saveCurrent,load,list,remove,pack,unpack};
})(globalThis);
