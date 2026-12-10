/* V2.12.5: original MeshSplitter and memory-bounded fallback; copied worker replies. */
'use strict';
importScripts('./meshsplitter-original-v2125.js','./mesh-shape-v2125.js','./mesh-boundary-rank-v2126.js','./mesh-boundary-smooth-v2127.js','./mesh-thickness-v2128.js','./meshsplitter-hybrid-v2128.js');
let engine=null,cache=new Map(),cacheBytes=0,progress=()=>{};
const MAX_CACHE=24*1024*1024,MAX_ENTRIES=12;
function clear(){cache.clear();cacheBytes=0;}
function remember(k,r){
 const bytes=r.list.reduce((sum,c)=>sum+c.ids.byteLength,0);
 if(bytes>MAX_CACHE)return;
 while(cache.size&&(cache.size>=MAX_ENTRIES||cacheBytes+bytes>MAX_CACHE)){const key=cache.keys().next().value;cacheBytes-=cache.get(key).bytes;cache.delete(key);}
 cache.set(k,{r,bytes});cacheBytes+=bytes;
}
self.onmessage=e=>{const m=e.data,id=m.id;try{
 progress=(phase,fraction)=>self.postMessage({id,progress:{phase,fraction}});
 if(m.type==='init'){engine=null;clear();engine=MeshSplitterHybrid2128.create(m.xyz,m.idx,(phase,fraction)=>progress(phase,fraction),m.limit);self.postMessage({id,result:engine.stats});return;}
 if(m.type!=='select'||!engine)throw Error('Formanalyse nicht vorbereitet.');
 const key=m.blocked?null:m.seed+':'+m.planeTolerance+':'+m.mmScale+':'+(m.preferBoundary!==false)+':'+(m.thickness===true);
 let r,cached=key===null?null:cache.get(key);
 if(cached){cache.delete(key);cache.set(key,cached);r=cached.r;}
 else {r=engine.select(m.seed,m);if(key!==null)remember(key,r);}
 // Structured clone, not transfer: original fillConnected and worker cache must retain all buffers.
 self.postMessage({id,result:r});
 }catch(err){self.postMessage({id,error:err?.message||String(err)});}};
