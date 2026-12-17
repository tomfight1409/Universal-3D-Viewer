import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import type { models } from '../../../db/schema';
export const dynamic = 'force-dynamic';
type Row = typeof models.$inferSelect;
const MB=1024*1024, CHUNK=8*MB;
const fields=['3mf','stl','png'];
const hex=(bytes: ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const random=()=>hex(crypto.getRandomValues(new Uint8Array(24)).buffer);
const encode=(s:string)=>new TextEncoder().encode(s);
const digest=async(s:string)=>hex(await crypto.subtle.digest('SHA-256',encode(s)));
const isKey=(s:string)=>/^[a-f0-9]{48}$/.test(s);
const common={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin','Referrer-Policy':'no-referrer'};
function json(data:unknown,status=200,extra:Record<string,string>={}){
  return Response.json(data,{status,headers:{...common,...extra}});
}
class Invalid extends Error{}
function check(ok:unknown,msg='Ungültige Eingabe.'):asserts ok {if(!ok)throw new Invalid(msg);}
async function body(req:Request){
  check(req.headers.get('content-type')==='application/json' && Number(req.headers.get('content-length'))<=4096);
  const reader=req.body?.getReader();check(reader);
  const bytes=new Uint8Array(4096);
  let length=0;
  while(true){
    const packet=await reader.read();
    if(packet.done)break;
    if(packet.value.length>bytes.length-length){await reader.cancel();throw new Invalid('Anfrage zu groß.');}
    bytes.set(packet.value,length);length+=packet.value.length;
  }
  let b;
  try{b=JSON.parse(new TextDecoder().decode(bytes.subarray(0,length)))}catch{throw new Invalid('Ungültige Eingabe.')}
  check(b&&typeof b==='object'&&!Array.isArray(b));return b as Record<string,unknown>;
}
function labels(b:Record<string,unknown>){
  function name(k:string,max:number){
    const val=b[k];
    check(typeof val==='string' && !/[\x00-\x1f\x7f]/.test(val) && val.trim().length<=max);
    return val.trim();
  }
  const title=name('title',100);check(title,'Bitte einen Namen angeben.');
  return [title,name('folder',60)];
}
function info(r:Row,admin=false){
  return {title:r.title,folder:r.folder,triangles:r.triangles,sizes:JSON.parse(r.sizes),
    dimensions:JSON.parse(r.dimensions),token:r.token,expiry:r.expiry,
    ...(admin?{id:r.id,state:r.state,revision:r.revision,access:r.access,created:r.created}:{})};
}
// A grant is valid only on this link and until its signed deadline.
// The raw password and the browser-derived proof are never persisted.
async function signature(r:Row,until:number){
  const key=await crypto.subtle.importKey('raw',encode(r.verifier!),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  return hex(await crypto.subtle.sign('HMAC',key,encode(r.token+':'+until)));
}
async function granted(req:Request,r:Row){
  const cookie=req.headers.get('cookie')?.split(/;\s*/).find(k=>k.startsWith('view_'+r.token+'='));
  if(!cookie||!r.verifier)return false;
  const [stamp,mac]=cookie.split('=')[1].split('.');
  const until=Number(stamp);
  return Number.isSafeInteger(until)&&until>Date.now()&&mac===await signature(r,until);
}
function partKey(id:string,kind:string,part:number){return id+'/'+kind+'/'+part;}
async function discard(db:D1Database,bucket:R2Bucket,r:Row,deadOnly=false){
  const state=deadOnly?"state='pending'":"revision=?";
  const q=db.prepare("UPDATE models SET state='deleting',revision=revision+1 WHERE id=? AND "+state);
  const x=await (deadOnly?q.bind(r.id):q.bind(r.id,r.revision)).run();
  if(!x.meta.changes)return false;
  const sizes=JSON.parse(r.sizes);
  await bucket.delete(fields.flatMap(k=>Array.from({length:Math.ceil(sizes[k]/CHUNK)},(_,i)=>partKey(r.id,k,i))));
  await db.prepare("DELETE FROM models WHERE id=? AND state='deleting'").bind(r.id).run();
  return true;
}
async function download(bucket:R2Bucket,r:Row,kind:string){
  const sizes=JSON.parse(r.sizes),count=Math.ceil(sizes[kind]/CHUNK);
  const type=kind==='png'?'image/png':kind==='3mf'?'model/3mf':'model/stl';
  const base=r.title.replace(/[^\p{L}\p{N} _.-]/gu,'_').replace(/^\.+/,'').trim()||'Modell';
  const headers:Record<string,string>={...common,'Content-Type':type,'Content-Length':String(sizes[kind]),
    'Content-Security-Policy':"default-src 'none'; sandbox"};
  if(kind!=='png')headers['Content-Disposition']='attachment; filename="Modell.'+kind+'"; filename*=UTF-8\'\''+encodeURIComponent(base)+'.'+kind;
  // Fetch one R2 part on demand. A binary STL can exceed the isolate's memory.
  let index=0,stopped=false,reader:ReadableStreamDefaultReader<Uint8Array>|undefined;
  const stream=new ReadableStream<Uint8Array>({
    async pull(controller){
      while(!stopped){
        if(!reader){
          if(index>=count){controller.close();return;}
          const object=await bucket.get(partKey(r.id,kind,index++));
          if(!object)throw new Error('Unvollständige Datei');
          reader=object.body.getReader();
          if(stopped){await reader.cancel();return;}
        }
        const data=await reader.read();
        if(data.done){reader=undefined;continue;}
        controller.enqueue(data.value);return;
      }
    },
    cancel(){stopped=true;return reader?.cancel();}
  });
  return new Response(stream,{headers});
}
async function route(req:Request){
  const db=env.DB,bucket=env.BUCKET;
  if(!db||!bucket)return json({error:'Speicher nicht eingerichtet.'},503);
  const url=new URL(req.url),path=url.pathname.split('/').slice(2);
  const [area,key,op,kind,part]=path;
  const method=req.method;
  const missing=()=>json({error:'Dieser Link ist ungültig, abgelaufen oder wurde zurückgezogen.'},404);
  const conflict=()=>json({error:'Der Stand hat sich geändert. Bitte neu laden.'},409);
  if(method!=='GET'&&(req.headers.get('origin')!==url.origin||req.headers.get('x-library')!=='1'))
    return json({error:'Anfrage abgelehnt.'},403);
  const user=await getChatGPTUser();
  const owner=(env as Cloudflare.Env & {LIBRARY_OWNER?:string}).LIBRARY_OWNER?.toLowerCase();
  const admin=Boolean(user?.userId && ((owner && user.email.toLowerCase()===owner)||
    (process.env.NODE_ENV==='development' && user.userId==='local_seedy' && ['localhost','127.0.0.1'].includes(url.hostname))));
  const now=Date.now();
  if(area==='gallery'&&path.length===1&&method==='GET'){
    const rows=await db.prepare("SELECT * FROM models WHERE state='ready' AND access='public' AND (expiry=0 OR expiry>?) ORDER BY created DESC").bind(now).all<Row>();
    return json({rows:rows.results.map(r=>info(r))});
  }
  if(area==='admin'){
    if(!admin)return json({error:user?'Dieses Konto darf keine Modelle verwalten.':'Bitte mit deinem ChatGPT-Konto anmelden.'},user?403:401);
    if(path.length===1&&method==='GET'){
      const rows=await db.prepare('SELECT * FROM models ORDER BY created DESC').all<Row>();
      return json({rows:rows.results.map(r=>info(r,true))});
    }
    if(path.length===1&&method==='POST'){
      const b=await body(req),[title,folder]=labels(b);
      const sizes=b.sizes as Record<string,number>,n=Number(b.triangles);
      check(Number.isSafeInteger(n)&&n>0&&n<=8000000 && sizes&&sizes.stl===84+50*n &&
        Number.isSafeInteger(sizes['3mf'])&&sizes['3mf']>0&&sizes['3mf']<=320*MB&&
        Number.isSafeInteger(sizes.png)&&sizes.png>0&&sizes.png<=2*MB,'Dateigröße oder Dreiecksanzahl ungültig.');
      check(Array.isArray(b.dimensions)&&b.dimensions.length===3&&b.dimensions.every(x=>Number.isFinite(x)&&x>=0));
      const stale=await db.prepare("SELECT * FROM models WHERE state='deleting' OR (state='pending' AND created<?) LIMIT 3").bind(now-86400000).all<Row>();
      for(const row of stale.results)await discard(db,bucket,row,row.state==='pending');
      const id=random();
      await db.prepare("INSERT INTO models(id,title,folder,created,state,triangles,sizes,dimensions,access,token) VALUES(?,?,?,?,'pending',?,?,?,'private',?)")
        .bind(id,title,folder,now,n,JSON.stringify(sizes),JSON.stringify(b.dimensions),random()).run();
      return json({id},201);
    }
    if(!isKey(key))return missing();
    const r=await db.prepare('SELECT * FROM models WHERE id=?').bind(key).first<Row>();
    if(!r)return missing();
    const sizes=JSON.parse(r.sizes);
    if(path.length===5&&op==='part'&&method==='PUT'&&r.state==='pending'){
      const i=Number(part);
      check(fields.includes(kind)&&Number.isSafeInteger(i)&&i>=0&&i*CHUNK<sizes[kind]);
      const len=Math.min(CHUNK,sizes[kind]-i*CHUNK);
      check(Number(req.headers.get('content-length'))===len&&req.body);
      const sha=req.headers.get('x-content-sha256');
      check(sha&&/^[a-f0-9]{64}$/.test(sha));
      const k=partKey(key,kind,i);
      const stored=await bucket.put(k,req.body,{onlyIf:{etagDoesNotMatch:'*'},sha256:sha});
      if(!stored){
        const prev=await bucket.head(k);
        if(!prev?.checksums.sha256||hex(prev.checksums.sha256)!==sha)return conflict();
      }
      const left=await db.prepare('SELECT state FROM models WHERE id=?').bind(key).first<Row>();
      if(!left||left.state==='deleting'){await bucket.delete(k);return conflict();}
      return json({ok:true});
    }
    if(op==='finish'&&method==='POST'&&path.length===3&&r.state==='pending'){
      const data=await body(req);
      const manifest:string[]=[];
      for(const k of fields){
        for(let i=0;i*CHUNK<sizes[k];i++){
          const obj=await bucket.head(partKey(key,k,i));
          check(obj?.size===Math.min(CHUNK,sizes[k]-i*CHUNK)&&obj.checksums.sha256,'Upload ist unvollständig.');
          manifest.push(k+'/'+i+'/'+hex(obj.checksums.sha256));
        }
      }
      check(await digest(manifest.sort().join('|'))===data.manifest,'Die hochgeladenen Daten stimmen nicht überein.');
      const changed=await db.prepare("UPDATE models SET state='ready' WHERE id=? AND state='pending'").bind(key).run();
      return changed.meta.changes?json({model:info({...r,state:"ready"},true),ok:true}):conflict();
    }
    if(path.length===2&&method==='DELETE'){
      const b=await body(req);
      return (b.pending===true||b.revision===r.revision)&&await discard(db,bucket,r,b.pending===true)?json({ok:true}):conflict();
    }
    if(path.length===2&&method==='PATCH'&&r.state==='ready'){
      const b=await body(req),[title,folder]=labels(b);
      const access=String(b.access),expiry=Number(b.expiry);
      check(['private','link','public','password'].includes(access));
      check(Number.isSafeInteger(expiry)&&(expiry===0||expiry>now),'Das Ablaufdatum muss in der Zukunft liegen.');
      let verifier:string|null=null;
      if(access==='password'){
        if(!b.proof&&r.access==='password')verifier=r.verifier;
        else{
          check(typeof b.proof==='string'&&/^[a-f0-9]{64}$/.test(b.proof)&&typeof b.salt==='string'&&isKey(b.salt),'Passwort fehlt.');
          verifier=b.salt+'.'+await digest(b.proof);
        }
        check(verifier);
      }
      const rotate=access!==r.access||b.renew===true||verifier!==r.verifier||(r.expiry&&r.expiry<=now);
      const changed=await db.prepare("UPDATE models SET title=?,folder=?,access=?,expiry=?,token=?,verifier=?,revision=revision+1,tries=0,window=0 WHERE id=? AND revision=? AND state='ready' RETURNING *")
        .bind(title,folder,access,expiry,rotate?random():r.token,verifier,key,Number(b.revision)).first<Row>();
      return changed?json({model:info(changed,true)}):conflict();
    }
    return missing();
  }
  if(area!=='model'||!isKey(key)||path.length>3)return missing();
  const r=await db.prepare("SELECT * FROM models WHERE token=? AND state='ready'").bind(key).first<Row>();
  if(!r||(!admin&&(r.access==='private'||(r.expiry&&r.expiry<=now))))return missing();
  if(r.access==='password'&&!admin){
    if(op==='unlock'&&method==='POST'&&r.verifier){
      const b=await body(req);
      check(typeof b.proof==='string'&&/^[a-f0-9]{64}$/.test(b.proof));
      const slot=Math.floor(now/300000);
      // Isolate typos from different visitors. Only a short-lived, per-link
      // digest is retained. The model also has an overall traffic ceiling.
      const source=await digest(key+':'+slot+':'+(req.headers.get('cf-connecting-ip')||'unknown'));
      const [,counter]=await db.batch([
        db.prepare('DELETE FROM attempts WHERE slot<?').bind(slot),
        db.prepare('INSERT INTO attempts(bucket,slot,n) VALUES(?,?,1) ON CONFLICT(bucket) DO UPDATE SET n=n+1 WHERE n<15').bind(source,slot)
      ]);
      if(!counter.meta.changes)return json({error:'Bitte nach fünf Minuten erneut versuchen.'},429);
      const allowed=await db.prepare("UPDATE models SET tries=CASE WHEN window=? THEN tries+1 ELSE 1 END,window=? WHERE token=? AND (window<>? OR tries<150)").bind(slot,slot,key,slot).run();
      if(!allowed.meta.changes)return json({error:'Bitte nach fünf Minuten erneut versuchen.'},429);
      if(await digest(b.proof)!==r.verifier.split('.')[1])return json({error:'Passwort stimmt nicht.'},403);
      await db.prepare('DELETE FROM attempts WHERE bucket=?').bind(source).run();
      const until=now+3600000;
      const cookie='view_'+key+'='+until+'.'+await signature(r,until)+'; Path=/api/model/'+key+'; HttpOnly; SameSite=Strict; Max-Age=3600'+(url.protocol==='https:'?'; Secure':'');
      return json({ok:true},200,{'Set-Cookie':cookie});
    }
    if(!await granted(req,r))return json({error:'Passwort erforderlich.',salt:r.verifier?.split('.')[0]},401);
  }
  if(method!=='GET')return missing();
  if(path.length===2)return json(info(r));
  return fields.includes(op)?download(bucket,r,op):missing();
}
async function handle(request:Request){
  try{return await route(request);}
  catch(e){return e instanceof Invalid?json({error:e.message},400):json({error:'Vorgang fehlgeschlagen. Bitte erneut versuchen.'},500);}
}
export {handle as GET,handle as POST,handle as PATCH,handle as DELETE,handle as PUT};
