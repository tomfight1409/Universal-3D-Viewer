'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Mesh=require('../surface-remesh-v214.js');
const A=require('../surface-analysis-v214.js'),B=require('../surface-basin-v214.js');
// The top is an irregular height field with a steep central pit. The
// lower sheet is reachable only by walking around a side of the slab.
function slab(seed,mode='pit'){
 const xyz=[],idx=[],N=19,L=N*N,mid=(N-1)/2;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=i-mid+.36*random(),y=j-mid+.36*random(),r=Math.hypot(x,y);
  const a=random(),b=random();
  let z=-.34*Math.exp(-((r/3.2)**4))+(r<3?.32:.03)*a;
  if(r<1.95)z-=1.75+1.85*b;
  if(mode==='smallBore')z=r<1.3?-2:0;
  if(mode==='bore')z=r<1.95?-2:0;
  xyz.push(x,y,z);
 }
 for(let i=0;i<L;i++)xyz.push(xyz[i*3],xyz[i*3+1],-5);
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
  if(mode==='passage'&&i>=mid-1&&i<mid+1&&j>=mid-1&&j<mid+1)continue;
  const a=i+j*N,b=a+1,c=a+N,d=c+1;
  for(const [x,y,z] of [[a,b,d],[a,d,c]]){
   idx.push(x,y,z);
   if(mode!=='open')idx.push(L+x,L+z,L+y);
  }
 }
 if(mode!=='open')for(let i=0;i<N-1;i++)for(const [x,y] of [[i,i+1],[i*N+N-1,i*N+2*N-1],[L-1-i,L-2-i],[i*N+N,i*N]]){
  idx.push(y,x,L+x,y,L+x,L+y);
 }
 if(mode==='passage'){
  const o=mid*N+mid;
  const ring=[o-N-1,o-N,o-N+1,o+1,o+N+1,o+N,o+N-1,o-1];
  ring.forEach((x,i)=>{
   const y=ring[(i+1)%ring.length];idx.push(x,y,L+x,L+x,y,L+y);
  });
 }
 if(mode==='island'){
  // A small isolated tetrahedron between floor and proposed cap. A
  // triangle intersection test alone would miss this enclosed component.
  const a=xyz.length/3,b=a+1,c=a+2,d=a+3;
  xyz.push(0,0,-1,.08,0,-1,0,.08,-1,0,0,-.92);
  idx.push(a,c,b,a,b,d,a,d,c,b,c,d);
 }
 return A.build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)});
}
function repair(g,modify=()=>{}){
 const faces=Uint32Array.from({length:g.faces},(_,i)=>i),pos=new Map(Array.from(faces,f=>[f,f]));
 const opt={fillSensitivity:3,deepStrength:1,maxMove:5,current:faces.map(()=>2),original:faces.map(()=>3)};
 const stats={depth:{reasons:{},maxShift:0},maxDisplacement:0},stationary=new Set(),locked=new Set();
 const base={stats,faces:new Uint32Array(),fit:{stats,vertices:new Uint32Array(),positions:new Float32Array()}};
 modify({opt,stationary,pos,locked,base});
 const result=B.apply(g,{fieldSites:[{region:faces}]},opt,pos,locked,base,stationary);
 return result;
}

test('depth repair replaces a backed pit with a higher disk and a watertight oriented seam',()=>{
 const g=slab(1),input=g.xyz.slice(),index=g.idx.slice();
 let settings;
 const {fit,faces,stats}=repair(g,({opt})=>{settings=opt;});
 assert.equal(stats.depth.basins,1);
 const p=fit.patch;
 assert.deepEqual(faces,p.replace);
 assert.equal(p.parents.length,stats.depth.basinNew);
 assert.equal(p.replace.length,stats.depth.basinSource);
 assert.ok(p.parents.every(f=>p.replace.includes(f)));
 assert.ok(Math.min(...p.positions.filter((_,i)=>i%3===2))> -0.6);
 assert.ok(Math.min(...g.xyz.subarray(0,g.xyz.length/2).filter((_,i)=>i%3===2))< -2);
 assert.ok(stats.depth.maxShift>1&&stats.depth.maxShift<=settings.maxMove);
 assert.equal(fit.pocketBounds.length,6);
 assert.equal(fit.vertices.length,0);
 Mesh.validateReplacement(g,Uint32Array.from(settings.current.keys()),fit,settings);
 assert.deepEqual(g.xyz,input);assert.deepEqual(g.idx,index);
});
test('uncertain backing, a connected through-hole, a level machined floor and enclosed material are protected',()=>{
 assert.equal(repair(slab(5,'smallBore')).fit.patch,undefined);
 for(const mode of ['open','passage','bore','island']){
  const g=slab(1,mode);
  if(mode!=='open')assert.ok(g.neighbors.every(n=>n>=0),mode);
  const {fit,stats}=repair(g);
  assert.equal(fit.patch,undefined,mode);
  if(mode==='open')assert.ok(stats.depth.reasons.wall);
  if(mode==='island')assert.ok(stats.depth.reasons.contact);
 }
});
test('rejects missing evidence, current and import seams, locked vertices, reserved supports and excessive rise',()=>{
 const g=slab(1),source=repair(g).fit.patch.replace[14],v=g.idx[3*source];
 for(const modify of [
  ({opt})=>{opt.current[source]=77;},({opt})=>{opt.original[source]=5;},
  ({stationary})=>stationary.add(source),({locked})=>locked.add(v),
  ({pos})=>pos.delete(source),({opt})=>{opt.maxMove=.1;},({opt})=>{opt.deepStrength=0;}
 ]){
  assert.equal(repair(g,modify).fit.patch,undefined,String(modify));
 }
});
test('disk reconstruction follows a rotated and uniformly scaled part',()=>{
 const g=slab(1),xyz=new Float32Array(g.xyz.length);
 for(let i=0;i<xyz.length;i+=3)xyz.set([2*g.xyz[i+2]+26,2*g.xyz[i]-4,2*g.xyz[i+1]],i);
 const r=repair(A.build({xyz,idx:g.idx}));
 assert.equal(r.stats.depth.basins,1);
 assert.ok(r.stats.depth.maxShift>4&&r.stats.depth.maxShift<=5);
});

test('a preceding repair inside the proposed volume vetoes the disk even if the original geometry is clear',()=>{
 const g=slab(1,'island'),v=g.vertices-4;
 const target=g.xyz.slice(v*3);
 // The original tetrahedron is above the depression. Its final position
 // in the earlier result, and only that position, is inside the fill.
 for(let i=v;i<g.vertices;i++)g.xyz[i*3+2]+=12;
 assert.equal(repair(g).stats.depth.basins,1);
 const result=repair(g,({base})=>{
  base.faces=Uint32Array.from({length:4},(_,i)=>g.faces-4+i);
  base.fit.vertices=Uint32Array.from({length:4},(_,i)=>v+i);
  base.fit.positions=target;
 });
 assert.equal(result.fit.patch,undefined);
 assert.ok(result.stats.depth.reasons.contact);
 assert.deepEqual(result.fit.positions,target);
});
test('two distant pits keep their independent seams and color provenance',()=>{
 const g=slab(1),xyz=Array.from(g.xyz),idx=Array.from(g.idx);
 for(let i=0;i<g.xyz.length;i+=3)xyz.push(g.xyz[i]+24,g.xyz[i+1],g.xyz[i+2]);
 for(const v of g.idx)idx.push(v+g.vertices);
 const pair=A.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 let options;
 const {fit,stats}=repair(pair,({opt})=>{
  options=opt;
  opt.current.fill(9,g.faces);opt.original.fill(12,g.faces);
 });
 assert.equal(stats.depth.basins,2);
 assert.equal(fit.pocketBounds.length,12);
 const {parents,positions}=fit.patch;
 for(let i=0;i<parents.length;i++){
  const right=positions[i*9]>12;
  assert.equal(options.current[parents[i]],right?9:2);
  assert.equal(options.original[parents[i]],right?12:3);
 }
 Mesh.validateReplacement(pair,Uint32Array.from(options.current.keys()),fit,options);
});
