'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Width=require('../repair-width-v214');
const Groove=require('../surface-groove-v214');
const {build}=require('../surface-analysis-v214');
require('../mesh-repair-v2133');
const range=(min=0,max=100,mmPerUnit=1)=>({min,max,mmPerUnit});

function groove(angle,rows,radius=1){
 const points=[],idx=[];
 for(const [low,high] of rows){
  const n=points.length;
  for(const [x,y] of [[-2,low],[2,low],[2,high],[-2,high]]){
   points.push([x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle),-1]);
  }
  idx.push(n,n+1,n+2,n,n+2,n+3);
 }
 const chart={radius,p2:v=>points[v]};
 return Groove.width({idx},{chart,set:new Set(Array.from({length:idx.length/3},(_,f)=>f))},{at:()=>0,error:0});
}
test('rotated and parallel channels measure transverse spans, not length or intervening material',()=>{
 for(const a of [0,.38,1.5,2.1])assert(Math.abs(groove(a,[[-.2,.2]])-.4)<1e-12);
 assert(Math.abs(groove(0,[[-.5,-.25],[.25,.5]],2)-.5)<1e-12);
 assert.equal(groove(.6,[[.2,.2]]),null);
});
test('depression measurement clips both slopes above fitted noise, ignores the healthy collar',()=>{
 const points=[],idx=[];
 for(const [y,z] of [[-4,.1],[-1,0],[0,-1],[1,0],[4,.1]]){
  const n=points.length;
  points.push([-5,y,z],[5,y,z]);if(n)idx.push(n-2,n-1,n,n,n-1,n+1);
 }
 const width=Groove.width({idx},{chart:{radius:1,p2:v=>points[v]},set:new Set([0,1,2,3,4,5,6,7])},{at:()=>0,error:.25});
 assert(Math.abs(width-1)<1e-12);
});
test('groove range is inclusive in mm without rounding threshold decisions',()=>{
 assert(Groove.accepts(range(10,100,10),.01));
 assert(Groove.accepts(range(100,100),1));
 for(const w of [1.00001,null,0,NaN,.199999])assert(!Groove.accepts(range(20,100),w));
 for(const r of [range(90,10),range(-1),range(0,101),range(0,100,0)])assert.throws(()=>Groove.accepts(r,.1));
});

async function slot(width,length=5,filter=range(),span=400,colors=()=>({current:1,original:2})){
 const idx=[],xyz=[0,0,0,length,0,0,length,width,0,0,width,0,-200,-10,0,200,-10,0,200,10,0,-200,10,0];
 for(let i=0;i<4;i++){const j=(i+1)%4;idx.push(4+i,4+j,j,4+i,j,i);}
 const top=build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)});
 const plan=await MeshRepair2133.analyze(top,{adjacency:async()=>{}},0,colors,undefined,async()=>{},Width.crackLimit(span,filter));
 Width.filterCracks(plan,filter);
 return {top,plan};
}
test('actual crack analysis checks both ends, 1 mm, aspect, length, scale and both colour streams',async()=>{
 for(const [w,l,r,count] of [[1,5,range(100),1],[1,5,range(0,99),0],[.5,5,range(51),0],
   [.5,5,range(50,50),1],[1.01,6,range(),0],[1,4.99,range(),0],[1,6.1,range(),0],[.125,.7,range(0,100,10),0]]){
  const item=await slot(w,l,r);
  await Width.guardCracks([item],async()=>{});
  assert.equal(item.plan.cracks.length,count,JSON.stringify([w,l,r]));
  if(count)assert.equal(item.plan.cracks[0].faces.length,2);
 }
 assert.equal((await slot(1,5,range(),200)).plan.cracks.length,0);
 for(const key of ['original','current']){
  const item=await slot(1,5,range(),400,f=>({original:1,current:2,[key]:f}));
  assert.equal(item.plan.cracks.length,0);
 }
 assert.throws(()=>Width.crackLimit(400,range(0,100,NaN)));
});
test('a separate triangle across the proposed slot vetoes the repair',async()=>{
 const item=await slot(1);
 const other=build({idx:Uint32Array.of(0,1,2),xyz:Float32Array.of(1,.5,-1,1,.5,1,3,.5,1)});
 assert.equal(item.plan.cracks.length,1);
 assert.equal(await Width.guardCracks([item,{top:other,plan:{cracks:[]}}],async()=>{}),1);
 assert.equal(item.plan.cracks.length,0);
});

test('unfiltered, full, split and empty ranges keep the same prior geometry through validation',t=>{
 const Auto=require('../surface-auto-v214'),Depth=require('../surface-depth-v214');
 const Round=require('../surface-round-v214'),Flank=require('../surface-flank-v214'),Basin=require('../surface-basin-v214');
 const ids=(...f)=>Uint32Array.from(f);
 const g=build({xyz:Float32Array.from([0,5,10,15].flatMap(x=>[x,0,0,x+1,0,0,x,1,0])),
  idx:Uint32Array.from({length:12},(_,i)=>i)});
 function result(replace,width){
  const parents=ids(...replace,...replace);
  const positions=Float32Array.from([...parents].flatMap(f=>Array.from(g.xyz.subarray(9*f,9*f+9))));
  return {patch:{replace:ids(...replace),parents,positions},grooveWidth:width,stats:{maxDisplacement:.1}};
 }
 t.mock.method(Round,'rebuildPocketAndGroove',()=>({...result([0,1],.25),baselineFit:result([0]),stats:{maxDisplacement:.1,groovePatches:1}}));
 t.mock.method(Flank,'rebuildOppositeFlank',()=>result([2],.5));
 t.mock.method(Flank,'additionalFits',()=>[result([3],.75)]);
 t.mock.method(Depth,'apply',(_g,_plan,_options,base)=>{
  assert.deepEqual(base.faces,ids(0,1,2,3));
  assert.deepEqual(base.fit.patch.parents,ids(0,1,0,1,2,2,3,3));
  return base;
 });
 t.mock.method(Basin,'apply',(_g,_s,_p,_pos,_lock,base)=>base);
 const faces=ids(0,1,2,3),color=faces.map(()=>5);
 const run=grooveRange=>Auto.repair(g,{options:{maxMove:1,sensitivity:1},faces,moves:new Map(),stats:{},depth:{faces},
   pockets:[{faces:ids(0),region:ids(0,1),baseRegion:ids(0),flankRegion:faces}]},
  {maxMove:1,fillSensitivity:1,current:color,original:color,deep:true,deepStrength:1,grooveRange});
 const full=run(range()),a=run(range(0,50)),b=run(range(51,100)),none=run(range(0,0));
 assert.deepEqual(full.fit.patch,run().fit.patch);
 assert.deepEqual(a.fit.patch.replace,ids(0,1,2));assert.deepEqual(a.fit.patch.parents,ids(0,1,0,1,2,2));
 assert.deepEqual(a.fit.patch.positions,full.fit.patch.positions.slice(0,54));
 assert.deepEqual(b.fit.patch.replace,ids(3));assert.deepEqual(b.fit.patch.parents,ids(3,3));
 assert.deepEqual(b.fit.patch.positions,full.fit.patch.positions.slice(54));
 assert.equal(b.stats.oppositeFlanks,0);assert.equal(b.stats.grooveSections,2);
 assert.equal(none.fit.patch,undefined);assert.equal(none.faces.length,0);assert.equal(none.stats.grooveFiltered,2);
});
