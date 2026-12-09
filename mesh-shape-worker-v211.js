/* V2.11 experimental worker: isolated geometry analysis, exact input indices. */
'use strict';
importScripts('./mesh-shape-v211.js');
let analysis=null,cache=new Map(),cacheBytes=0;
const MAX_CACHE=32*1024*1024,MAX_ENTRIES=16;
function clearCache(){cache.clear();cacheBytes=0;}
function cloneResult(r){return {...r,list:r.list.map(c=>({...c,ids:c.ids.slice()}))};}
function remember(key,r){let bytes=r.list.reduce((s,c)=>s+c.ids.byteLength,0);if(bytes>MAX_CACHE)return;while(cache.size&&(cache.size>=MAX_ENTRIES||cacheBytes+bytes>MAX_CACHE)){let k=cache.keys().next().value;cacheBytes-=cache.get(k).bytes;cache.delete(k);}cache.set(key,{r:cloneResult(r),bytes});cacheBytes+=bytes;}
self.onmessage=e=>{let m=e.data,id=m.id;try{
 if(m.type==='init'){analysis=null;clearCache();analysis=MeshShape211.prepare(m.xyz,m.idx,(phase,fraction)=>self.postMessage({id,progress:{phase,fraction}}));self.postMessage({id,result:analysis.stats});return;}
 if(m.type!=='select'||!analysis)throw Error('Formanalyse nicht vorbereitet');
 // Masked selections never reuse results from a different clipping or visibility scope.
 let key=m.blocked?null:`${m.seed}:${m.planeTolerance??.3}`,cached=key===null?null:cache.get(key),r;
 if(cached){cache.delete(key);cache.set(key,cached);r=cloneResult(cached.r);}else{r=MeshShape211.candidates(analysis,m.seed,{planeTolerance:m.planeTolerance,blocked:m.blocked});if(key!==null)remember(key,r);}
 self.postMessage({id,result:r},r.list.map(c=>c.ids.buffer));
 }catch(err){self.postMessage({id,error:err?.message||String(err)});}};
