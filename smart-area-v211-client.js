/* V2.11 experimental adapter; legacy color mode remains unchanged. */
(function(root){
'use strict';
const legacy=root.SmartArea;
if(!legacy)throw Error('Vorheriges Auswahlmodul fehlt');
let worker=null,mesh=null,ready=null,serial=0,pending=new Map();
function dispose(reason='Formanalyse beendet'){if(worker)worker.terminate();worker=null;mesh=null;ready=null;for(let p of pending.values())p.reject(Error(reason));pending.clear();}
function start(){worker=new Worker('./mesh-shape-worker-v211.js');worker.onmessage=e=>{let m=e.data,p=pending.get(m.id);if(!p)return;if(m.progress){p.progress?.(m.progress.fraction,m.progress.phase);return;}pending.delete(m.id);if(m.error)p.reject(Error(m.error));else p.resolve(m.result);};worker.onerror=e=>dispose(e.message||'Formanalyse-Worker fehlgeschlagen');worker.onmessageerror=()=>dispose('Formanalyse-Antwort konnte nicht gelesen werden');}
function request(type,data,transfer=[],progress){return new Promise((resolve,reject)=>{let id=++serial;pending.set(id,{resolve,reject,progress});try{worker.postMessage({id,type,...data},transfer);}catch(err){pending.delete(id);reject(err);}});}
async function candidates(g,graph,seed,G,opt={},progress=()=>{},yieldFn=()=>new Promise(r=>setTimeout(r,0))){if(opt.same)return legacy.candidates(g,graph,seed,G,opt,progress,yieldFn);
 if(!Number.isInteger(seed)||seed<0||seed>=g.idx.length/3||opt.blocked?.(seed)||opt.visible&&!opt.visible(seed))return {list:[],index:0};
 if(mesh!==g||!worker){dispose();start();mesh=g;let xyz=g.xyz.slice(),idx=g.idx.slice();ready=request('init',{xyz,idx},[xyz.buffer,idx.buffer],progress);}
 let activeWorker=worker;try{await ready;}catch(e){if(worker===activeWorker)dispose(e.message);throw e;}if(worker!==activeWorker)throw Error('Modell geändert');
 let blocked=null;if(opt.blocked&&!opt.unrestricted){let a=new Uint8Array(g.idx.length/3),count=0;for(let t=0;t<a.length;t++){if(opt.blocked(t)){a[t]=1;count++;}if(t&&t%65536===0)await yieldFn();}if(count)blocked=a;}
 if(worker!==activeWorker)throw Error('Modell geändert');let transfer=blocked?[blocked.buffer]:[];progress(1,'Formkandidaten');return request('select',{seed,blocked,planeTolerance:opt.planeTolerance??.3},transfer,progress);
}
root.SmartArea={...legacy,candidates,dispose,geometryWorker:true};
})(globalThis);
