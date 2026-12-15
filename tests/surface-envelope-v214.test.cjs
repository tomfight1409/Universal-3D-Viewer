'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const E=require('../surface-envelope-v214');
const slab=require('./surface-slab-v214.cjs');

function run({kind='dome',mode='defect',seed=1,sign=1,base,opts={},walls=[],blocked=[],setup,change,withheld}={}){
 const sample=slab(kind,seed,sign,mode);
 const g=change?change(sample.g):sample.g;
 const faces=Uint32Array.from({length:g.faces},(_,i)=>i);
 const opt={current:faces.map(()=>123),original:faces.map(()=>456),deepStrength:1,fillSensitivity:3,maxMove:1,...opts};
 const plan=E.prepare(g,faces,opt),pos=new Map(Array.from(faces,f=>[f,f]));
 const stats={depth:{maxShift:0},maxDisplacement:0};
 if(setup)setup(g,plan,opt);
 const input=base||{faces:new Uint32Array(),fit:{vertices:new Uint32Array(),positions:new Float32Array(),stats},stats};
 const r=E.apply(g,plan,opt,pos,new Set(blocked),input,new Set(walls),undefined,[],withheld);
 return {g,r,plan,ref:sample.ref,report:r.stats.depth.envelope};
}
for(const [kind,seed] of [['plane',2],['dome',1],['curved',4]]){
 test('connected '+kind+' pit loses depth and retains its exact seam and face ancestry',()=>{
  const {g,r,ref,report}=run({kind,seed});
  assert.equal(report.accepted,1);
  const {parents,positions,replace}=r.fit.patch;
  assert.equal(positions.length,9*parents.length);
  assert.deepEqual(replace,r.faces);
  const set=new Set(replace),rim=new Set();
  for(const f of replace)for(let k=0;k<3;k++)if(!set.has(g.neighbors[f*3+k])){
   const id=g.idx[3*f+k];
   rim.add(g.xyz.slice(id*3,id*3+3).join(','));
  }
  assert.ok(rim.size>4);
  assert.ok(parents.every(f=>set.has(f)));
  const depth=([x,y,z])=>ref(x,y)-z;
  let before=0,after=0;
  for(const f of replace)for(const v of g.idx.subarray(f*3,f*3+3))before=Math.max(before,depth(g.xyz.subarray(3*v,3*v+3)));
  for(let i=0;i<positions.length;i+=3){
   const p=positions.subarray(i,i+3);
   rim.delete(p.join(','));
   after=Math.max(after,depth(p));
  }
  assert.equal(rim.size,0);
  assert.ok(before>.35&&after<before*.5);
  assert.deepEqual(g.xyz,slab(kind,seed).g.xyz);
 });
}
test('rejects designed floors, slots, smooth features, exposed sheets and protrusions',()=>{
 for(const kind of ['plane','dome','curved','edge']){
  for(const mode of ['cylinder','slot','smooth','open']){
   assert.equal(run({kind,mode}).report.accepted,0,kind+' '+mode);
  }
  assert.equal(run({kind,sign:-1}).report.accepted,0);
 }
});
test('a narrow obstacle in front of a pit blocks filling even between center rays',()=>{
 const change=g=>{
  const i=g.vertices;
  const xyz=Float32Array.from([...g.xyz, .01,.01,.25, .011,.01,.25, .01,.011,.25, .01,.01,.26]);
  const idx=Uint32Array.from([...g.idx,i,i+2,i+1,i,i+1,i+3,i+1,i+2,i+3,i+2,i,i+3]);
  return build({xyz,idx});
 };
 const {g,report}=run({change});
 assert.ok(g.neighbors.every(f=>f>=0));
 assert.ok(report.reasons.clearance>0);
 assert.equal(report.accepted,0);
});
test('the pit floor with a through passage stays open on a closed mesh',()=>{
 const change=g=>{
  // Cut out one grid cell from both sides. Reconnect with four vertical walls.
  const a=12*25+12,n=625,ring=[a,a+1,a+26,a+25],idx=[];
  for(let f=0;f<g.faces;f++){
   const t=g.idx.subarray(3*f,3*f+3);
   if(!t.every(v=>ring.includes(v%n)))idx.push(...t);
  }
  for(let i=0;i<4;i++){
   const x=ring[i],y=ring[(i+1)%4];
   idx.push(x,y,y+n,x,y+n,x+n);
  }
  return build({xyz:g.xyz,idx:Uint32Array.from(idx)});
 };
 const {g,r}=run({change});
 assert.ok(g.neighbors.every(f=>f>=0));
 assert.equal(r.faces.length,0);
});
test('locked vertices, prior wall witnesses, both color seams and travel limits are binding',()=>{
 const {r}=run();
 for(const key of ['current','original']){
  const altered=run({setup(g,plan,opt){opt[key][r.faces[0]]++;}});
  assert.equal(altered.report.accepted,0);
 }
 for(const opt of [{blocked:[312]},{walls:r.faces},{opts:{maxMove:.03}},{opts:{deepStrength:0}}]){
  assert.equal(run(opt).r.faces.length,0);
 }
});
test('a second lift retires all prior children once and never duplicates face IDs',()=>{
 const {r}=run(),first=r.fit.patch;
 const {r:second,report}=run({base:r});
 assert.equal(report.refined,1);
 assert.ok(report.reasons.partial>0);
 assert.deepEqual(second.faces,r.faces);
 assert.equal(new Set(second.faces).size,second.faces.length);
 assert.deepEqual(second.fit.patch.parents,first.parents);
 assert.notDeepEqual(second.fit.patch.positions,first.positions);
 assert.deepEqual(run({base:r,walls:r.faces}).r.fit.patch,first);
 assert.throws(()=>run({base:{...r,fit:{...r.fit,patch:{...first,parents:Uint32Array.of(0)}}}}),/Flächenbezug/);
});
test('a later lift inherits an exclusion without releasing a competing candidate',()=>{
 const {r:base}=run(),withheld=new Set([base.faces[0]]);
 const {r,report}=run({base,withheld});
 assert.equal(report.accepted,0);
 assert.deepEqual(withheld,new Set(base.faces));
 const filtered=require('../surface-groove-v214').withoutDisks(r,withheld);
 assert.equal(filtered.fit.patch,undefined);
 assert.equal(filtered.faces.length,0);
});
