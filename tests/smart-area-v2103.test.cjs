// Run: node tests/smart-area-v2103.test.cjs
const assert=require('node:assert/strict');
require('../smart-area-v2103.js');
(async()=>{
 const n=64,g={idx:new Uint32Array(n*3)},nb=new Int32Array(n*3).fill(-1);
 for(let t=0;t<n;t++){if(t)nb[t*3]=t-1;if(t<n-1)nb[t*3+1]=t+1;}
 const graph={nb},G={face:(g,t)=>({p:[t*.01,0,0],n:t<32?[0,0,1]:[0,1,0],area:1})},opt={span:1,visible:t=>t<16,retainOccluded:true};
 const run=(o)=>SmartArea.candidates(g,graph,0,G,{...opt,...o},()=>{},async()=>{});
 const serial=q=>JSON.stringify([q.index,q.list.map(x=>[x.kind,x.label,[...x.ids]])]);
 const a=await run({color:()=>1}),b=await run({color:t=>t%3}),c=await run({color:()=>{throw Error('RGB read in geometric mode')}});
 assert.equal(serial(a),serial(b));assert.equal(serial(b),serial(c));
 assert(a.list.some(x=>x.kind==='plane'&&x.ids.length===32));
 assert(a.list.every(x=>x.kind!=='color-patch'));
 const d=await run({same:true,color:t=>t<8?1:2});assert(d.list.every(x=>x.ids.every(t=>t<8)));
 console.log('Color-independent geometry tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
