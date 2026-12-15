'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Analysis=require('../surface-analysis-v214');
const Fair=require('../surface-fair-v214');
const Auto=require('../surface-auto-v214');

const N=21,C=N*N,V=(C-1)/2;
function slab(shape='dent',thickness=.62,rotate=false){
 const xyz=[],idx=[];
 for(let side=0;side<2;side++)for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
  const h=shape==='junction'?(x===0||y===0?-.056:0):
   shape==='blind'?(x===0&&y>=0?-.056:0):
   shape==='groove'?(x===0?-.056:0):
   shape==='bowl'?.004*(x*x+y*y):
   shape==='plane'?0:shape==='crease'?.038*Math.abs(x):
   shape==='seat'?-.05*Math.max(0,1-Math.hypot(x,y)/2):
   x===0&&y===0?-.054:x===1&&y===0?-.019:x===0&&y===1?-.012:0;
  const z=side?-thickness:h;
  if(rotate)xyz.push(z,x/10,y/10);else xyz.push(x/10,y/10,z);
 }
 const edge=(a,b)=>idx.push(a,a+C,b,b,a+C,b+C);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,j=i+C;
  if(x<N-1&&y<N-1){
   idx.push(i,i+1,i+N+1,i,i+N+1,i+N);
   if(shape!=='open')idx.push(j,j+N+1,j+1,j,j+N,j+N+1);
  }
  if(shape==='open')continue;
  if(y===0&&x<N-1)edge(i,i+1);
  if(y===N-1&&x<N-1)edge(i+1,i);
  if(x===0&&y<N-1)edge(i+N,i);
  if(x===N-1&&y<N-1)edge(i,i+N);
 }
 return Analysis.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
function run(g,alter=()=>{}){
 const opt={deepStrength:1,maxMove:.1};
 const scan=Fair.prepare(g,[V],opt);
 const faces=Uint32Array.from(scan.faces).sort();
 opt.current=faces.map(()=>0xfeaa00);opt.original=faces.map(()=>0x222222);
 const base={stats:{},fit:{stats:{depth:{}},vertices:new Uint32Array(),positions:new Float32Array()},faces:new Uint32Array()};
 const fixed=new Set();
 alter(opt,base,fixed);
 return Fair.apply(g,scan,base,faces,opt,fixed);
}
function height(g,t){
 const i=t.fit.vertices.indexOf(V);
 assert.ok(i>=0,'centre remains a real, independently validated correction');
 return t.fit.positions[3*i+2]-g.xyz[3*V+2];
}
test('local closing, bounded fairing and strength preserve the rest of the mesh',()=>{
 const g=slab(),xyz=g.xyz.slice(),idx=g.idx.slice();
 const t=run(g),delta=height(g,t),half=height(g,run(g,o=>o.deepStrength=.5));
 assert.ok(delta>.015&&delta<=.054);
 assert.ok(half>0&&half<delta);
 assert.ok(t.fit.vertices.length<10&&t.fit.vertices.every(v=>v<C));
 assert.equal(t.fit.patch,undefined);
 assert.deepEqual(g.xyz,xyz);assert.deepEqual(g.idx,idx);
 assert.equal(run(g,o=>o.deepStrength=0).fit.vertices.length,0);
 const rot=run(slab('dent',.62,true));
 assert.ok(Math.abs(rot.fit.positions[3*rot.fit.vertices.indexOf(V)]+.054-delta)<.00001);
});
test('plane, constant groove, crease, quadratic bowl, conical seat and missing or thin backing stay fixed',()=>{
 for(const shape of ['plane','groove','junction','blind','crease','bowl','seat','open'])
  assert.equal(run(slab(shape)).fit.vertices.length,0,shape);
 assert.equal(run(slab('dent',.056)).fit.vertices.length,0);
});
test('respect both colour streams, locks, supports and older changes',()=>{
 const g=slab(),f=g.inc[g.offsets[V]];
 for(const edit of [o=>o.current[0]=42,o=>o.original[0]=42,o=>o.current.fill(0xffffffff),
     o=>o.lockedVertices=[V],(o,b,s)=>s.add(f)])
  assert.equal(run(g,edit).fit.vertices.length,0);
 const result=run(g,(o,b)=>{
  b.faces=g.inc.slice(g.offsets[V],g.offsets[V+1]);
  b.fit.vertices=Uint32Array.of(V);b.fit.positions=Float32Array.of(0,0,-.045);
 });
 assert.deepEqual(result.fit.vertices,Uint32Array.of(V));
 assert.deepEqual(result.fit.positions,Float32Array.of(0,0,-.045));
});
test('the ball bound is extensive and invariant under a height offset',()=>{
 const p=[[0,0,-.6],[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]];
 const top=Fair.closing(p,p.length,3.8);
 assert.ok(top[0]>-.6&&top[0]<0);
 const q=Fair.closing(p.map(([x,y,z])=>[x,y,z+2]),p.length,3.8);
 p.forEach((v,i)=>{assert.ok(top[i]>=v[2]);assert.ok(Math.abs(q[i]-top[i]-2)<1e-10);});
});

test('only whole-model outer contour gathers the extra colour evidence',()=>{
 const g=slab(),opt={solid:true,deep:true,contour:true,deepStrength:1,maxMove:.1,
  fillSensitivity:3,toolStrengths:{fill:1,reconstruct:1,smooth:0,remove:0}};
 const s=Auto.scan(g,opt);
 assert.ok(s.fair&&s.fair.sites.length>0);
 const colors=s.faces.map(()=>0xff2345);
 const out=Auto.repair(g,s,{...opt,original:colors,current:colors});
 assert.ok(out.fit.stats.depth.fair);
 assert.equal(Auto.scan(g,{...opt,solid:false,contour:false}).fair,undefined);
});
