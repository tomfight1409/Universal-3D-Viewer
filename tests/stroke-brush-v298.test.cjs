// Run: node tests/stroke-brush-v298.test.cjs
const assert=require('node:assert/strict');
require('../stroke-brush-v298.js');
const SB=globalThis.StrokeBrush;
(async()=>{
 let data=new Uint8Array(4*6*3);for(let y=0;y<3;y++)for(let x=0;x<6;x++)data[(y*6+x)*4+2]=x<2?1:x<4?2:3;
 let group={},nb=new Int32Array([1,-1,-1,0,-1,-1,-1,-1,-1]),lookup=id=>id<0?null:{g:group,t:id},noop=()=>{},yieldFn=async()=>{};
 let a=await SB.collect(data,6,3,[[1.5,1.5]],2,lookup,async()=>nb,(g,t)=>t===0,()=>1,{same:true},noop,yieldFn);
 let b=await SB.collect(data,6,3,[[1.5,1.5]],2,lookup,async()=>nb,(g,t)=>t===0,(g,t)=>t,{same:true},noop,yieldFn);
 let c=await SB.collect(data,6,3,[[1.5,1.5]],2,lookup,async()=>nb,()=>false,()=>1,{same:true},noop,yieldFn);
 assert.deepEqual([...a.get(group)],[1]);assert.equal(b.size,0);assert.deepEqual([...c.get(group)].sort(),[0,1]);
 assert.equal((await SB.collect(data,6,3,[[-2,1.5]],3,lookup,async()=>nb,()=>false,()=>1,{},noop,yieldFn)).size,0);
 console.log('V2.9.8 stroke tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
