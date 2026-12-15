'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../surface-analysis-v214'),F=require('../surface-reconstruct-v214'),Auto=require('../surface-auto-v214');
const slab=require('./surface-slab-v214.cjs');
function repair(g,whole=true,sensitivity=3,modify=()=>{}){
 const opt={fillSensitivity:sensitivity,deep:true,repairExcess:true,deepStrength:1,maxMove:1,toolStrengths:{fill:1,reconstruct:1,remove:0,smooth:0}};
 const plan=whole?Auto.scan(g,opt):F.prepare(g,opt),faces=plan.faces;
 Object.assign(opt,{current:faces.map(()=>2),original:faces.map(()=>3)});
 modify(opt,faces);
 const stats={depth:{reasons:{},maxShift:0},maxDisplacement:0};
 const base={stats,faces:new Uint32Array(),fit:{stats,vertices:new Uint32Array(),positions:new Float32Array()}};
 return whole?Auto.repair(g,plan,opt):F.apply(g,plan,opt,new Map(Array.from(faces,(f,i)=>[f,i])),new Set(),base,new Set());
}
const rebuild=g=>A.build({idx:g.idx,xyz:g.xyz});
const xyz=(arr,i)=>Array.from(arr.subarray(3*i,3*i+3));
function maximum(patch,height){
 let worst=0;
 for(let i=0;i<patch.positions.length;i+=3){
  const [x,y,z]=xyz(patch.positions,i/3);
  worst=Math.max(worst,Math.abs(z-height(x,y)));
 }
 return worst;
}
// Compare exact directed seam edges and rebuild the entire mesh after
// replacement. Each undirected edge must still have two opposite uses.
function verify(g,r){
 const patch=r.fit.patch;
 assert.equal(r.fit.vertices.length,0);
 assert.deepEqual(r.faces,patch.replace);
 assert.equal(patch.positions.length,patch.parents.length*9);
 const removed=new Set(patch.replace),before=[],after=[],unaffected=[];
 assert.equal(removed.size,patch.replace.length);
 for(const id of patch.parents)assert.ok(removed.has(id));
 for(let f=0;f<g.idx.length/3;f++)for(let k=0;k<3;k++){
  (removed.has(f)?before:unaffected).push(xyz(g.xyz,g.idx[3*f+k]));
 }
 for(let i=0;i<patch.positions.length/3;i++)after.push(xyz(patch.positions,i));
 function boundary(pts){
  const edges=new Set();
  for(let i=0;i<pts.length;i+=3)for(let k=0;k<3;k++){
   const a=pts[i+k],b=pts[i+(k+1)%3];
   assert.notDeepEqual(a,b);
   const id=a+'/'+b;
   if(!edges.delete(b+'/'+a)){assert.ok(!edges.has(id));edges.add(id);}
  }
  return edges;
 }
 assert.deepEqual(boundary(before),boundary(after));
 assert.equal(boundary([...unaffected,...after]).size,0);
}
for(const kind of ['plane','curved','dome','edge'])for(const sign of kind==='edge'?[1]:[1,-1]){
 test('Whole depth repair restores '+kind+(sign===1?' pit':' bump'),()=>{
  const {g,ref}=slab(kind,1,sign);
  const old=g.xyz.slice(),idx=g.idx.slice(),r=repair(g,true,1);
  const s=r.stats.depth.forms;
  assert.equal(s.accepted,1);
  assert.equal(s[kind==='dome'?'curved':kind],1);
  assert.equal(s.excess,Number(sign<0));
  assert.equal(s.source,30);
  assert.deepEqual(g.xyz,old);assert.deepEqual(g.idx,idx);
  verify(g,r);
  assert.ok(maximum(r.fit.patch,ref)<(kind==='plane'||kind==='edge'?1e-6:.004));
 });
}
test('Two incident faces share cuts and keep the ridge on the intersection line',()=>{
 const {g,ref}=slab('edge');
 for(let i=0;i<625;i++)if(Math.abs(g.xyz[i*3])<.02&&Math.abs(g.xyz[i*3+1])<.48)g.xyz[i*3]+=.06;
 const mesh=rebuild(g),r=repair(mesh),s=r.stats.depth.forms;
 assert.equal(s.edge,1);assert.equal(s.cuts,6);assert.equal(s.children,s.source+12);
 verify(mesh,r);
 assert.ok(maximum(r.fit.patch,ref)<1e-6);
 for(let i=0;i<r.fit.patch.positions.length;i+=9){
  const x=[0,3,6].map(k=>r.fit.patch.positions[i+k]);
  assert.ok(Math.max(...x)<1e-6||Math.min(...x)>-1e-6);
 }
});
test('Rotation and translation preserve the plane repair',()=>{
 const {g}=slab();
 for(let i=0;i<g.xyz.length/3;i++){
  const [x,y,z]=xyz(g.xyz,i);
  g.xyz.set([z+12,x-3,y],i*3);
 }
 const mesh=rebuild(g),r=repair(mesh);
 assert.equal(r.stats.depth.forms.plane,1);verify(mesh,r);
 assert.ok(r.fit.patch.positions.every((x,i)=>i%3||Math.abs(x-12)<1e-6));
});
test('The depth slider sets the displacement of the repaired plane',()=>{
 const {g}=slab(),half=repair(g,true,3,o=>{o.deepStrength=.5;});
 assert.equal(half.stats.depth.forms.plane,1);
 assert.ok(Math.abs(maximum(half.fit.patch,()=>0)+Math.min(...g.xyz.slice(0,625*3).filter((v,i)=>i%3===2))/2)<1e-6);
});
test('Standard mode and disabled removal do not opt into automatic subtraction',()=>{
 const {g}=slab('plane',1,-1),opts={fillSensitivity:3,deepStrength:1,maxMove:1};
 assert.equal(Auto.scan(g,opts).forms,undefined);
 assert.equal(F.prepare(g,opts).sites.length,0);
 assert.equal(repair(g,true,3,o=>{o.repairExcess=false;}).faces.length,0);
});
test('Neither a color boundary nor a lock can be crossed by an otherwise valid cut',()=>{
 const {g}=slab('plane',1,-1);
 for(const stream of ['current','original','lockedVertices']){
  const r=repair(g,true,3,(o,faces)=>{
   if(stream==='lockedVertices')o.lockedVertices=Uint32Array.of(312);
   else o[stream][faces.indexOf(g.inc[g.offsets[312]])]=44;
  });
  assert.equal(r.faces.length,0);
  assert.ok(r.stats.depth.forms.reasons.protected>0);
 }
});
test('An open sheet, machined recess, slot and rounded boss stay unmodified',()=>{
 for(const mode of ['open','cylinder','slot','smooth']){
  const {g}=slab('plane',1,mode==='smooth'?-1:1,mode);
  assert.equal(repair(g).faces.length,0,mode);
 }
});
test('A planar summit is protected even with highly irregular slopes',()=>{
 const {g}=slab('plane',1,-1);
 for(let i=0;i<625;i++){
  const [x,y,z]=xyz(g.xyz,i);if(z>0&&x>=0&&y>=0)g.xyz[3*i+2]=.5;
 }
 const r=repair(rebuild(g));
 assert.equal(r.faces.length,0);
 assert.ok(r.stats.depth.forms.reasons.designed>0);
});
test('Ribs between sampling rays and a thin rear wall veto removal',()=>{
 for(const rib of [false,true]){
  const {g}=slab('plane',1,-1);
  for(let i=625;i<1250;i++){
   const [x,y]=xyz(g.xyz,i),local=Math.max(Math.abs(x),Math.abs(y))<.26;
   if(rib)g.xyz.set([x*(local?.2:1)+.09,y*(local?.2:1)+.04,x||y?-3.5:-.00001],3*i);
   else g.xyz[3*i+2]=-.12;
  }
  const r=repair(rebuild(g));
  assert.equal(r.faces.length,0);
  assert.ok(r.stats.depth.forms.reasons.wall>0);
 }
});
test('Both copies of a repeated embossing are protected',()=>{
 const {g}=slab('plane',1,-1);
 const mesh=A.build({xyz:Float32Array.from([...g.xyz,...g.xyz.map((x,i)=>i%3?x:x+10)]),
  idx:Uint32Array.from([...g.idx,...g.idx.map(v=>v+g.vertices)])});
 const r=repair(mesh);
 assert.equal(r.faces.length,0);
 assert.ok(r.stats.depth.forms.reasons.designed>=2);
});
