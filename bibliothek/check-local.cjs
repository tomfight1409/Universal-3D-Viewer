// Run only on the Sites portable preview, with the local mock identity.
const {strict:assert}=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const {randomBytes,createHash,pbkdf2Sync}=require('node:crypto');
const base='http://127.0.0.1:4173',root=process.argv[2]+'/public/';
const key=()=>randomBytes(24).toString('hex');
const hash=x=>createHash('sha256').update(x).digest('hex');
const run=s=>vm.runInThisContext(fs.readFileSync(root+s,'utf8'));
global.importScripts=name=>run(name.slice(1));global.onmessage=null;run('mesh-worker.js');
const read=(file,publish)=>new Promise((resolve,reject)=>{
 global.postMessage=({error,result})=>{if(error)reject(Error(error));if(result)resolve(result);};
 global.onmessage({data:{file,publish}});
});
const send=async(path,cookie='',method='GET',body,status=200,extra={})=>{
 const binary=Buffer.isBuffer(body);
 const res=await fetch(base+'/api/'+path,{method,headers:{cookie,origin:base,'X-Library':'1',
  'content-type':binary?'application/octet-stream':'application/json',...extra},body:binary?body:JSON.stringify(body)});
 if(res.status!==status)throw Error(method+' '+path.slice(0,6)+' '+(path.split('/')[2]||'')+' expected '+status+' got '+res.status+' '+(await res.text()).slice(0,150));
 return res;
};
(async()=>{
 const signin=await fetch(base+'/signin-with-chatgpt?return_to=/',{redirect:'manual'});
 const owner=signin.headers.get('set-cookie').split(';')[0];
 await send('admin','', 'GET',undefined,401);
 await send('admin',owner,'POST',{},403,{origin:'https://example.invalid'});
 const m=await read(null,true);
 const files={png:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')};
 for(const k of ['stl','3mf']){
  files[k]=Buffer.from(await m.files[k].arrayBuffer());
  const back=await read(Object.assign(new Blob([files[k]]),{name:'example.'+k}),false);
  assert.equal(back.triangles,m.triangles);assert.deepEqual(back.dimensions,m.dimensions);
 }
 const assemble=async(data,n)=>{
  const sizes=Object.fromEntries(Object.entries(data).map(([k,b])=>[k,b.length]));
  const {id}=await (await send('admin',owner,'POST',{title:'QA',folder:'Lokal',dimensions:m.dimensions,triangles:n,sizes},201)).json();
  const path='admin/'+id,checks=[],step=8388608;
  await send(path+'/finish',owner,'POST',{},400);
  for(const [k,file] of Object.entries(data))for(let i=0;i<file.length;i+=step){
   const b=file.subarray(i,i+step),sha=hash(b),name=k+'/'+i/step;
   checks.push(name+'/'+sha);
   await send(path+'/part/'+name,owner,'PUT',b,200,{'X-Content-Sha256':sha});
   if(k==='png'){
    const bad=Buffer.alloc(b.length,2);
    await send(path+'/part/'+name,owner,'PUT',bad,409,{'X-Content-Sha256':hash(bad)});
   }
  }
  await send(path+'/finish',owner,'POST',{manifest:'invalid'},400);
  const manifest=hash(checks.sort().join('|'));
  const r=(await (await send(path+'/finish',owner,'POST',{manifest})).json()).model;
  assert.equal(r.state,'ready');
  await send(path,owner,'DELETE',{pending:true},409);
  return r;
 };
 let r=await assemble(files,m.triangles);
 const path='admin/'+r.id;
 const gallery=async()=> (await (await send('gallery')).json()).rows.some(m=>m.token===r.token);
 const change=async(access,more={})=>{
  const b={title:'Beispiel',folder:'Teile',revision:r.revision,access,expiry:0,...more};
  const old=r.token;
  r=(await (await send(path,owner,'PATCH',b)).json()).model;
  await send(path,owner,'PATCH',b,409);
  if(old!==r.token)await send('model/'+old+'/3mf','','GET',undefined,404);
 };
 const verify=async(cookie='',status=200)=>{
  for(const k of Object.keys(files)){
   const res=await send('model/'+r.token+'/'+k,cookie,'GET',undefined,status);
   if(status===200){
    assert.equal(hash(Buffer.from(await res.arrayBuffer())),hash(files[k]));
    if(k!=='png')assert.match(res.headers.get('content-disposition'),/^attachment/);
   }
  }
 };
 await verify('',404);await verify(owner);assert.ok(!await gallery());
 await change('link');await verify();assert.ok(!await gallery());
 await change('public');await verify();assert.ok(await gallery());
 const salt=key(),proof=pbkdf2Sync('Testwort',salt,600000,32,'sha256').toString('hex');
 await change('password',{proof,salt});await verify('',401);assert.ok(!await gallery());
 await send('model/'+r.token+'/unlock','','POST',{proof:hash('wrong')},403);
 const grant=(await send('model/'+r.token+'/unlock','','POST',{proof})).headers.get('set-cookie').split(';')[0];
 await verify(grant);await change('password',{renew:true});await verify(grant,401);
 await change('link',{expiry:Date.now()+1400});await verify();
 await new Promise(resolve=>setTimeout(resolve,1500));await verify('',404);
 await change('private');await verify('',404);
 await send(path,owner,'DELETE',{revision:r.revision});
 await verify(owner,404);
 console.log('OK: 3MF, STL, login, owner, upload, integrity, public, link, password, expiry, rotate, revoke, delete');
 const body=files.stl.subarray(84);
 files.stl=Buffer.concat([files.stl,body,body]);files.stl.writeUInt32LE(m.triangles*3,80);
 r=await assemble(files,m.triangles*3);await verify(owner);
 await send('admin/'+r.id,owner,'DELETE',{revision:r.revision});
 console.log('OK: multipart round trip',files.stl.length);
})().catch(e=>{console.error(e.message,e.stack?.slice(0,340));process.exitCode=1;});
