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
