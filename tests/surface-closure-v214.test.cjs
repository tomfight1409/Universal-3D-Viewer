'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const C=require('../surface-closure-v214');
const {closedFoldedCrater,foldedCrater}=require('./surface-folded-fixture.cjs');

function run(g,overrides={},setup){
 const faces=Uint32Array.from({length:g.faces},(_,i)=>i);
 const opt={current:faces.map(()=>123),original:faces.map(()=>456),deepStrength:1,fillSensitivity:3,maxMove:1,...overrides};
 const plan=C.prepare(g,opt),pos=new Map(Array.from(faces,f=>[f,f])),walls=new Set(),locked=new Set();
 const stats={depth:{maxShift:0},maxDisplacement:0};
 if(setup)setup({g,plan,opt,pos,walls,locked});
 const base={faces:new Uint32Array(),fit:{vertices:new Uint32Array(),positions:new Float32Array(),stats},stats};
 const r=C.apply(g,plan,opt,pos,locked,base,walls);
 return {r,plan,report:r.stats.depth.closure};
}

// Turn the same pit into a through passage by removing the two fans at
// the floor and the underside and joining their rims with a sleeve.
function passage(n){
 const g=closedFoldedCrater(n),idx=[],xyz=Array.from(g.xyz);
 const lower=g.vertices-1-n,exit=g.vertices;
 for(let f=n;f<g.faces;f++){
  const t=g.idx.subarray(f*3,f*3+3);
  if(!t.includes(g.vertices-1))idx.push(...t);
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n;
  xyz.push(g.xyz[(i+1)*3],g.xyz[(i+1)*3+1],-.95);
  idx.push(i+1,j+1,exit+j,i+1,exit+j,exit+i,
   lower+i,exit+j,lower+j,lower+i,exit+i,exit+j);
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}

for(const n of [5,7,9,11]){
 test('seals a folded blind cavity with '+n+' sectors and preserves the same mouth with a passage',()=>{
  const g=closedFoldedCrater(n),xyz=g.xyz.slice(),index=g.idx.slice();
  const {r,report}=run(g);
  assert.equal(report.accepted,1);
  const {replace,parents,positions}=r.fit.patch;
  assert.equal(report.source,replace.length);
  assert.equal(report.children,parents.length);
  assert.equal(positions.length,9*parents.length);
  assert.deepEqual(replace,r.faces);
  assert.ok(parents.every(f=>replace.includes(f)));
  // Entire floor is gone. Check actual depths, including rim samples.
  for(let f=0;f<n;f++)assert.ok(replace.includes(f));
  assert.ok(g.xyz[2]<-.5);
  for(let i=2;i<positions.length;i+=3)assert.ok(Math.abs(positions[i])<.05);
  assert.deepEqual(g.xyz,xyz);assert.deepEqual(g.idx,index);
  const bore=passage(n);
  assert.ok(bore.neighbors.every(i=>i>=0));
  assert.equal(run(bore).r.faces.length,0);
  assert.equal(run(foldedCrater(n).g).r.faces.length,0);
 });
}
test('search is independent of RGB, final closure respects both color streams, fixed witnesses and maximum travel',()=>{
 const g=closedFoldedCrater(9),{plan}=run(g);
 for(const key of ['original','current']){
  const c=Uint32Array.from({length:g.faces},(_,i)=>i?124:125);
  const blocked=run(g,{[key]:c});
  assert.deepEqual(blocked.plan.sites,plan.sites);
  assert.equal(blocked.report.accepted,0);
 }
 for(const setup of [s=>s.walls.add(0),s=>s.locked.add(0),s=>s.pos.delete(0)]){
  assert.equal(run(g,{},setup).r.faces.length,0);
 }
 assert.equal(run(g,{maxMove:.05}).r.faces.length,0);
 assert.equal(run(g,{deepStrength:0}).r.faces.length,0);
});
test('a separate obstacle immediately over the cavity is never buried',()=>{
 const g=closedFoldedCrater(7),i=g.vertices;
 const obstacle=build({
  xyz:Float32Array.from([...g.xyz,.02,.02,.15,.025,.02,.15,.02,.025,.15,.02,.02,.16]),
  idx:Uint32Array.from([...g.idx,i,i+2,i+1,i,i+1,i+3,i+1,i+2,i+3,i+2,i,i+3])});
 const {r,report}=run(obstacle);
 assert.ok(report.reasons.clearance>0);
 assert.equal(r.faces.length,0);
});
test('a capped search reports its limit even when the candidate list is empty',()=>{
 const {r}=run(closedFoldedCrater(7),{},({plan})=>{plan.stats.limited=true;plan.sites=[];});
 assert.equal(r.stats.limited,true);
 assert.equal(r.stats.depth.limited,true);
 assert.equal(r.faces.length,0);
});

test('filter uses the final 3D rim and leaves every decision before the filter unchanged',()=>{
 const fixture=closedFoldedCrater(9);
 const g=build({xyz:fixture.xyz.map(x=>x*.1),idx:fixture.idx});
 const original=run(g),replaced=new Set(original.r.faces),rim=new Set();
 for(const f of replaced)for(let k=0;k<3;k++){
  if(replaced.has(g.neighbors[3*f+k]))continue;
  rim.add(g.idx[3*f+k]);rim.add(g.idx[3*f+(k+1)%3]);
 }
 let span=0;
 for(const i of rim)for(const j of rim)
  span=Math.max(span,Math.hypot(...[0,1,2].map(k=>g.xyz[3*i+k]-g.xyz[3*j+k])));
 assert.ok(span>.12&&span<.13);
 for(const [min,max,mmPerUnit,accepted] of [[0,100,1,1],[12,13,1,1],[0,12,1,0],[13,100,1,0],
   [0,0,1,0],[0,100,10,0],[0,1,.001,1],[0,100,1000,0]]){
  const {report,plan,r}=run(g,{craterRange:{min,max,mmPerUnit}});
  assert.deepEqual(plan.sites,original.plan.sites);
  assert.equal(report.checked,original.report.checked);
  assert.deepEqual(report.reasons,original.report.reasons);
  assert.equal(report.accepted,accepted);
  assert.equal(report.filtered,1-accepted);
  if(accepted)assert.deepEqual(r.fit.patch,original.r.fit.patch);
  else{
   assert.equal(r.faces.length,0);
   assert.equal(r.fit.patch,undefined);
   assert.equal(r.stats.depth.maxShift,0);
  }
 }
});

test('one millimeter is a real upper bound, not a bypass for larger craters or through holes',()=>{
 const craterRange={min:0,max:100,mmPerUnit:1};
 const g=closedFoldedCrater(7);
 assert.equal(run(g).report.accepted,1);
 assert.equal(run(g,{craterRange}).report.filtered,1);
 // Place the physical rim just below and just above 1 mm. Rounding
 // either measurement to two decimal places would yield the same label.
 const fixture=closedFoldedCrater(9);
 for(const [scale,expected] of [[.783,1],[.785,0]]){
  const scaled=build({xyz:fixture.xyz.map(x=>x*scale),idx:fixture.idx});
  const {report}=run(scaled,{craterRange:{...craterRange,min:99}});
  assert.equal(report.accepted,expected);
  assert.equal(report.filtered,1-expected);
 }
 const bore=passage(7);
 assert.equal(run(bore,{craterRange:{...craterRange,mmPerUnit:.1}}).r.faces.length,0);
 for(const change of [{min:-1},{max:101},{min:5,max:4},{max:1.5},{mmPerUnit:0},{mmPerUnit:NaN}])
  assert.throws(()=>run(g,{craterRange:{...craterRange,...change}}),/Größenbereich/);
});

test('residual height raises a new blind pocket toward the same rim with immutable face ancestry',()=>{
 const g=closedFoldedCrater(14),xyz=g.xyz.slice(),idx=g.idx.slice();
 const baseline=run(g),off=run(g,{fillHeight:0});
 assert.deepEqual(off.r.faces,baseline.r.faces);
 assert.equal(off.r.faces.length,0);
 assert.equal(off.r.stats.depth.height,undefined);
 const high=run(g,{fillHeight:1}),mid=run(g,{fillHeight:.85});
 assert.equal(high.r.stats.depth.height.accepted,1);
 assert.equal(high.report.accepted,0);
 const a=mid.r.fit.patch,b=high.r.fit.patch;
 assert.deepEqual(a.replace,b.replace);
 assert.deepEqual(a.parents,b.parents);
 assert.ok(b.parents.every(f=>b.replace.includes(f)));
 const set=new Set(b.replace),rim=new Set();
 for(const f of set)for(let k=0;k<3;k++)if(!set.has(g.neighbors[f*3+k])){
  const id=g.idx[3*f+k];rim.add(g.xyz.slice(id*3,id*3+3).join(','));
 }
 assert.ok(rim.size>4);
 let rise=0;
 for(let i=0;i<a.positions.length;i+=3){
  const u=a.positions.slice(i,i+3),v=b.positions.slice(i,i+3);
  if(rim.delete(u.join(',')))assert.deepEqual(u,v);
  rise=Math.max(rise,v[2]-u[2]);
 }
 assert.equal(rim.size,0);
 assert.ok(rise>.04);
 assert.deepEqual(g.xyz,xyz);assert.deepEqual(g.idx,idx);
 // A partial cap can be too steep. Never substitute the full one.
 assert.equal(run(g,{fillHeight:.5}).r.faces.length,0);
 for(const fillHeight of [NaN,Infinity,-.05,1.05,'1'])assert.throws(()=>run(g,{fillHeight}),/Füllhöhe/);
});

test('height cannot bypass a through passage, prior repair, protected wall, color or width',()=>{
 const g=closedFoldedCrater(14),opt={fillHeight:1};
 for(const n of [7,12,14])assert.equal(run(passage(n),opt).r.faces.length,0);
 for(const key of ['current','original'])assert.equal(run(g,opt,({opt})=>opt[key][0]++).r.faces.length,0);
 assert.equal(run(g,opt,({walls})=>walls.add(0)).r.faces.length,0);
 const before=run(closedFoldedCrater(9)),after=run(closedFoldedCrater(9),opt);
 assert.deepEqual(before.r.fit.patch,after.r.fit.patch);
 const craterRange={min:0,max:100,mmPerUnit:1};
 const excluded=run(g,{...opt,craterRange});
 assert.equal(excluded.r.stats.depth.height.filtered,1);
 assert.equal(excluded.r.faces.length,0);
 assert.equal(run(g,{...opt,craterRange:{...craterRange,mmPerUnit:.1}}).r.stats.depth.height.accepted,1);
 const earlier=run(closedFoldedCrater(9),{...opt,craterRange});
 assert.equal(earlier.report.filtered,1);assert.equal(earlier.r.faces.length,0);
 assert.ok(earlier.r.stats.depth.height.reasons.taken>0);
});

test('a folded lip does not authorize removal of a machined flat floor',()=>{
 const g=closedFoldedCrater(14);
 const flat=build({xyz:g.xyz.map((x,i)=>i%3===2&&i<3*15?-.52:x),idx:g.idx});
 const opt={fillHeight:1};
 assert.equal(run(flat,opt).r.faces.length,0);
 // Even explicitly proposing the same disk must fail at the floor test.
 const {heightSites}=run(g,opt).plan;
 const {r}=run(flat,opt,({plan})=>{plan.heightSites=heightSites;});
 assert.ok(r.stats.depth.height.reasons.detail>0);
 assert.equal(r.faces.length,0);
});

// Two blind pockets meet only at a vertex. The narrow underside pocket
// must remain connected to its own rim, including its original tip.
function pinched(count,scale){
 const g=closedFoldedCrater(count),end=g.vertices-1,idx=[],xyz=Array.from(g.xyz.slice(0,-3));
 for(let k=2;k<xyz.length;k+=3)xyz[k]*=scale;
 for(let f=0;f<g.faces;f++){
  const t=g.idx.subarray(f*3,f*3+3);
  if(!t.includes(end))idx.push(...t);
 }
 for(let i=0;i<count;i++){
  const a=3*(end-count+i);
  xyz.push(g.xyz[a]*.025,g.xyz[a+1]*.025,-.95*scale);
  const j=(i+1)%count,p=end-count+i,q=end-count+j;
  idx.push(p,end+i,end+j,p,end+j,q,end+i,0,end+j);
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}

test('a point contact keeps both cycles separate and the rear pocket intact',()=>{
 const g=pinched(8,1.5),opt={fillHeight:1,maxMove:2};
 const Foot=require('../surface-footprint-v214');
 const cycles=Foot.splitFans(g,0),xyz=g.xyz.slice(),idx=g.idx.slice();
 assert.deepEqual(cycles.map(c=>c.length),[8,8]);
 const {r,plan}=run(g,opt);
 assert.ok(plan.isolated.length);
 assert.equal(r.stats.depth.height.accepted,1);
 const patch=r.fit.patch;
 assert.ok(cycles[0].every(f=>patch.replace.includes(f)));
 assert.ok(cycles[1].every(f=>!patch.replace.includes(f)&&!patch.parents.includes(f)));
 assert.deepEqual(g.xyz,xyz);assert.deepEqual(g.idx,idx);
 assert.equal(run(g,{...opt,fillHeight:0}).r.faces.length,0);
 assert.equal(run(g,{...opt,craterRange:{min:0,max:10,mmPerUnit:1}}).r.faces.length,0);
 for(const key of ['current','original']){
  assert.equal(run(g,opt,({opt})=>opt[key][cycles[1][0]]++).r.faces.length,0);
 }
 assert.equal(run(g,opt,({locked})=>locked.add(0)).r.faces.length,0);
 assert.equal(run(g,opt,({walls})=>walls.add(0)).r.faces.length,0);
 // A broken or ambiguous edge is never a second complete cycle.
 const broken={...g,neighbors:g.neighbors.slice()},q=cycles[1][0]*3;
 broken.neighbors[q+g.idx.subarray(q,q+3).indexOf(0)]=-1;
 assert.equal(Foot.splitFans(broken,0),undefined);
 assert.equal(run(broken,opt).r.faces.length,0);
});

test('a point contact alone cannot certify a floating object as a rear wall',()=>{
 const g=pinched(8,1.5),opt={fillHeight:1,maxMove:2};
 const {r}=run(g,opt),set=r.fit.patch.replace;
 const solid=closedFoldedCrater(8),a=solid.vertices;
 const xyz=Float32Array.from([...solid.xyz.map((x,i)=>i%3===2?1.5*x:x),
  -.03,-.03,-1.2,.03,-.03,-1.2,0,.03,-1.2]);
 const idx=Uint32Array.from([...solid.idx,0,a,a+1,0,a+1,a+2,0,a+2,a,a,a+2,a+1]);
 const floating=build({xyz,idx}),Foot=require('../surface-footprint-v214');
 assert.equal(Foot.splitFans(floating,0).length,2);
 const backed=(mesh,isolated)=>Foot.verifyBackedDisk(mesh,set,
  Uint32Array.from({length:mesh.faces},(_,i)=>i),[0,0,1],
  {walk:62000,rays:{left:1000000}},new Set(),isolated);
 assert.equal(backed(g,null),false);
 assert.equal(backed(g,{r:.45}),true);
 assert.equal(backed(floating,{r:.45}),false);
 assert.equal(run(floating,opt).r.faces.length,0);
});

test('exhausting the point-contact index leaves ordinary height proposals intact',()=>{
 const original=closedFoldedCrater(14),xyz=[...original.xyz],idx=[...original.idx];
 // Opposite tetrahedra touch only at their shared apex.
 for(let i=0;i<16001;i++){
  const a=xyz.length/3,x=5+i*3;
  xyz.push(x,0,0,x,1,1,x+1,-1,1,x-1,-1,1,x,-1,-1,x+1,1,-1,x-1,1,-1);
  for(const p of [a+1,a+4])idx.push(a,p,p+1,a,p+1,p+2,a,p+2,p,p,p+2,p+1);
 }
 const mesh=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const opt={fillHeight:1,maxMove:1,fillSensitivity:3,deepStrength:1};
 const plan=C.prepare(mesh,opt),initial=C.prepare(original,opt);
 assert.ok(initial.heightSites.length);
 assert.equal(plan.heightLimited,true);
 assert.deepEqual(plan.isolated,[]);
 assert.deepEqual(plan.heightSites.filter(set=>set[0]<original.faces),initial.heightSites);
});
