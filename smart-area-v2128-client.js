/* V2.12.5 hybrid geometry adapter; V2.11 and explicit color mode remain available. */
(function(root){
'use strict';
const prior=root.SmartArea;if(!prior)throw Error('Vorheriges Auswahlmodul fehlt.');
let worker=null,mesh=null,ready=null,serial=0,generation=0,pending=new Map(),activeLimit=0;
function dispose(reason='Formanalyse beendet'){
 generation++;if(worker)worker.terminate();worker=null;mesh=null;ready=null;activeLimit=0;
 for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();
}
function allDispose(){dispose();prior.dispose?.();}
function start(){
 prior.dispose?.();const w=new Worker('./mesh-shape-worker-v2128.js');worker=w;
 w.onmessage=e=>{if(worker!==w)return;const m=e.data,p=pending.get(m.id);if(!p)return;if(m.progress){p.progress?.(m.progress.fraction,m.progress.phase);return;}pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error));else p.resolve(m.result);};
 w.onerror=e=>{if(worker===w)fail(e.message||'Formanalyse-Worker fehlgeschlagen');};
 w.onmessageerror=()=>{if(worker===w)fail('Formanalyse-Antwort konnte nicht gelesen werden');};
}
function fail(reason){
 if(worker)worker.terminate();worker=null;mesh=null;ready=null;activeLimit=0;
 for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();
}
function request(type,data,transfer=[],progress){
 return new Promise((resolve,reject)=>{let id=++serial,timer=setTimeout(()=>fail('Formanalyse-Zeitlimit erreicht'),type==='init'?30000:90000);pending.set(id,{resolve,reject,progress,timer});try{worker.postMessage({id,type,...data},transfer);}catch(err){pending.delete(id);clearTimeout(timer);reject(err);}});
}
function budget(){return typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches?200000:400000;}
async function candidates(g,graph,seed,G,opt={},progress=()=>{},yieldFn=()=>new Promise(r=>setTimeout(r,0))){
 if(opt.same||opt.engine==='legacy'){dispose();let r=await prior.candidates(g,graph,seed,G,opt,progress,yieldFn);return {...r,engine:opt.same?'color':'legacy',reason:'Bisheriger Auswahlkern'};}
 if(!Number.isInteger(seed)||seed<0||seed>=g.idx.length/3||opt.blocked?.(seed)||opt.visible&&!opt.visible(seed))return {list:[],index:0};
 const limit=budget();let token=generation,w=worker;
 try{
  if(mesh!==g||!worker||activeLimit!==limit){dispose();token=generation;start();mesh=g;activeLimit=limit;let xyz=g.xyz.slice(),idx=g.idx.slice();ready=request('init',{xyz,idx,limit},[xyz.buffer,idx.buffer],progress);w=worker;}
  await ready;if(generation!==token||worker!==w)throw Error('Modell geändert');
  let blocked=null;if(!opt.unrestricted){let a=new Uint8Array(g.idx.length/3);if(opt.blocked)for(let t=0;t<a.length;t++){if(opt.blocked(t))a[t]=1;if(t&&t%65536===0)await yieldFn();}blocked=a;}
  if(generation!==token||worker!==w)throw Error('Modell geändert');
  return await request('select',{seed,blocked,planeTolerance:opt.planeTolerance??.3,mmScale:opt.mmScale??1,preferBoundary:opt.engine!=='original',thickness:opt.engine==='thickness'},blocked?[blocked.buffer]:[],progress);
 }catch(err){
  if(generation!==token)throw err;
  fail(err.message);progress(0,'Rückfall auf bisherigen Auswahlkern');
  const r=await prior.candidates(g,graph,seed,G,opt,progress,yieldFn);return {...r,engine:'legacy',reason:err.message};
 }
}
root.SmartArea={...prior,candidates,dispose:allDispose,geometryWorker:true};
})(globalThis);
