// Run with: node tests/stroke-brush.test.cjs
const assert=require('node:assert/strict');
require('../stroke-brush.js');
const B=globalThis.StrokeBrush;
(async()=>{
 let data=new Uint8Array(4*6*3);for(let y=0;y<3;y++)for(let x=0;x<6;x++)data[(y*6+x)*4+2]=x<2?1:x<4?2:3;
 let group={},nb=new Int32Array([1,-1,-1,0,-1,-1,-1,-1,-1]),lookup=id=>id<0?null:{g:group,t:id},noop=()=>{},yieldFn=async()=>{};
 let a=await B.collect(data,6,3,[[.5,1.5],[3.5,1.5]],2,lookup,async()=>nb,()=>false,()=>1,{same:true},noop,yieldFn);
 let b=await B.collect(data,6,3,[[1.5,1.5]],2,lookup,async()=>nb,(g,t)=>t===1,()=>1,{},noop,yieldFn);
 let c=await B.collect(data,6,3,[[1.5,1.5]],2,lookup,async()=>nb,()=>false,(g,t)=>t,{same:true},noop,yieldFn);
 assert.deepEqual([...a.get(group)].sort(),[0,1]);assert.deepEqual([...b.get(group)],[0]);assert.deepEqual([...c.get(group)],[0]);assert.equal(B.resample([[0,0],[10,0]],2).length,6);assert.equal(B.idAt(data,6,3,-1,0),-1);
 console.log('Stroke brush: all 5 core regression checks passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
