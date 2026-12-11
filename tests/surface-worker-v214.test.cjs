const test=require('node:test');
const assert=require('node:assert/strict');
const {Worker}=require('node:worker_threads'),path=require('node:path');
function makeWorker(){
  const worker=new Worker(`
    const {parentPort,workerData}=require("node:worker_threads"),fs=require("node:fs"),vm=require("node:vm"),path=require("node:path");
    globalThis.self=globalThis;
    globalThis.importScripts=(...names)=>names.forEach(n=>vm.runInThisContext(fs.readFileSync(path.join(workerData,n.split("?")[0]),"utf8"),{filename:n}));
    globalThis.postMessage=data=>parentPort.postMessage(data);
    importScripts("./surface-worker-v214.js");
    parentPort.on("message",data=>self.onmessage({data}));`,
    {eval:true,workerData:path.resolve(__dirname,'..')});
  let id=0;
  const ask=(type,payload={})=>new Promise((resolve,reject)=>{
    const seq=++id;
    const finish=()=>{worker.off('message',onMessage);worker.off('error',onError);worker.off('exit',onExit);};
    const onMessage=m=>{if(m.id!==seq||m.progress!==undefined)return;finish();m.error?reject(Error(m.error)):resolve(m.result);};
    const onError=e=>{finish();reject(e);};
    const onExit=()=>{finish();reject(Error('abgebrochen'));};
    worker.on('message',onMessage).once('error',onError).once('exit',onExit);
    worker.postMessage({id:seq,type,...payload});
  });
  return {ask,worker};
}
test('Worker indexes expanded chunks, keeps canonical buffers, and drops prior geometry on failed reinitialization',async()=>{
  const {ask,worker}=makeWorker();
  try{
    const p=new Float32Array([0,0,0,1,0,0,0,1,0,1,0,0,0,0,0,0,0,0]);
    const r=await ask('init',{positions:[p]});
    assert.equal(r.degenerate,1);assert.equal(r.faces,2);assert.equal(r.vertices,3);
    r.idx.fill(99);
    assert.deepEqual([...(await ask('select',{seed:0,radius:2})).faces],[0]);
    assert.deepEqual(await ask('obstacles',{boxes:new Float32Array([0,0,0,1,1,0])}),{blocked:true});
    assert.deepEqual(await ask('obstacles',{boxes:new Float32Array([0,0,2,1,1,3])}),{blocked:false});
    const first=Float32Array.of(0,0,0,1,1,1, 4,0,0,5,1,1);
    assert.deepEqual(await ask('sweptContact',{first,second:Float32Array.of(2,0,0,3,1,1)}),{blocked:false});
    assert.deepEqual(await ask('sweptContact',{first,second:Float32Array.of(1,1,1,2,2,2)}),{blocked:true});
    await assert.rejects(ask('init',{xyz:new Float32Array(3),idx:new Uint32Array([0,1,2])}));
    await assert.rejects(ask('select',{seed:0,radius:1}),/vorbereitet/);
  }finally{await worker.terminate();}
});
test('Terminating an active worker discards the in-flight response; a fresh group starts uninitialized',async()=>{
  const first=makeWorker(),p=new Float32Array(9*4096);
  const pending=assert.rejects(first.ask('init',{positions:[p]}),/abgebrochen/);
  await first.worker.terminate();await pending;
  const next=makeWorker();
  try{await assert.rejects(next.ask('analyze'),/vorbereitet/);}finally{await next.worker.terminate();}
});
test('Reconstruction refines a fitted plane even with zero moved vertices; a second uncertain patch blocks the whole proposal',async()=>{
  const {ask,worker}=makeWorker();
  const xyz=[],idx=[],roi=[];const n=22;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)xyz.push(i,j,0);
  for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){
    const a=i*n+j,b=a+n;
    if(i>2&&i<17&&j>2&&j<17)roi.push(idx.length/3,idx.length/3+1);
    idx.push(a,b,b+1,a,b+1,a+1);
  }
  const prep=async ids=>ask('preview',{faces:Uint32Array.from(ids),options:{
    tool:'reconstruct',strength:1,maxMove:1,targetSize:.6,current:new Uint32Array(ids.length),original:new Uint32Array(ids.length)
  }});
  try{
    await ask('init',{xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
    const fit=await prep(roi);assert.equal(fit.shape,'Ebene');assert.equal(fit.vertices.length,0);assert(fit.patch.parents.length>0);
    await assert.rejects(prep([0,...roi]),/Teilfläche/);
  }finally{await worker.terminate();}
});

test('a newly recognized fine patch preserves the point repair available at 100 percent',async()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const replies=[],calls=[],round={vertices:[],patch:{parents:[1]},stats:{baselineRoundPatches:0}};
  let baselineVertices=[42];
  const worker={
    importScripts(){},
    postMessage(m){if(m.result||m.error)replies.push(m);},
    SurfaceAnalysis214:{build:()=>({faces:8,vertices:6,bounds:[]})},
    SurfaceRound214:{rebuild:()=>round},
    SurfaceFit214:{preview(mesh,faces,options){
      calls.push(options.fillSensitivity);return {vertices:baselineVertices,stats:{}};
    }},
    SurfaceRemesh214:{validateReplacement(){calls.push('validate');}}
  };
  worker.self=worker;
  vm.runInNewContext(fs.readFileSync(require.resolve('../surface-worker-v214.js'),'utf8'),worker);
  await worker.onmessage({data:{id:1,type:'init'}});
  const preview=async()=>{await worker.onmessage({data:{id:2,type:'preview',faces:[1],options:{tool:'fill',restoreRounding:true,fillSensitivity:2}}});return replies.at(-1).result;};
  const retained=await preview();
  assert.deepEqual(retained.vertices,[42]);assert.equal(retained.stats.usedDefaultSensitivity,true);
  assert.deepEqual(calls,[1]);calls.length=0;baselineVertices=[];
  assert.equal(await preview(),round);assert.deepEqual(calls,[1,'validate']);
  calls.length=0;round.stats.baselineRoundPatches=1;
  assert.equal(await preview(),round);assert.deepEqual(calls,['validate']);
});

test('automatic geometry search is group-bound, checks color evidence, and consumes each plan once',async()=>{
 const {ask,worker}=makeWorker();
 const source={xyz:new Float32Array([0,0,0,1,0,0,0,1,0]),idx:new Uint32Array([0,1,2])};
 const options={fillSensitivity:3,maxMove:.1},colors={current:new Uint32Array(),original:new Uint32Array()};
 try{
  await ask('init',source);
  const old=await ask('scanModel',{options});
  assert.equal(old.stats.scannedFaces,1);assert.equal(old.stats.remainingCandidates,0);
  await ask('init',source);
  await assert.rejects(ask('autoModel',{scanId:old.id,options:{...options,...colors}}),/nicht mehr aktuell/);
  const second=await ask('scanModel',{options});
  await assert.rejects(ask('autoModel',{scanId:second.id,options}),/Farbbelege/);
  const fresh=await ask('scanModel',{options});
  const result=await ask('autoModel',{scanId:fresh.id,options:{...options,...colors}});
  assert.equal(result.fit.vertices.length,0);assert.equal(result.stats.acceptedVertices,0);
  await assert.rejects(ask('autoModel',{scanId:fresh.id,options:{...options,...colors}}),/nicht mehr aktuell/);
 }finally{await worker.terminate();}
});
