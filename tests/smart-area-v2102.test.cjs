// Run: node tests/smart-area-v2102.test.cjs
const assert=require('node:assert/strict');
require('../smart-area-v2102.js');
(async()=>{
 const g={idx:new Uint32Array(12)},graph={nb:new Int32Array([1,-1,-1,0,2,-1,1,3,-1,2,-1,-1])},G={face:(g,t)=>({p:[t,0,0],n:[0,0,1],area:1})},opt={span:4,visible:t=>t<2,blocked:t=>t===3,retainOccluded:true};
 const q=await SmartArea.candidates(g,graph,0,G,opt,()=>{},async()=>{});
 assert(q.list.some(x=>x.ids.join()==='0,1,2'));
 assert(q.list.every(x=>!x.ids.includes(3)));
 assert.equal((await SmartArea.candidates(g,graph,2,G,opt,()=>{},async()=>{})).list.length,0);
 console.log('Persistent whole-shape candidate tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
