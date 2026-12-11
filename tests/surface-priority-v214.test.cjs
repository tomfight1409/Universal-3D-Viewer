'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Auto=require('../surface-auto-v214');
const Round=require('../surface-round-v214');
const Fit=require('../surface-fit-v214');
const Tools=require('../surface-tools-v214');

const ids=(...f)=>Uint32Array.from(f);

// Stand in only for the already validated local fits. The product combines
// the two exact result buffers, including spatial bounds and parent IDs.
function replacement(g,faces){
 const positions=[];
 for(const f of faces)for(const v of g.idx.subarray(3*f,3*f+3))
  positions.push(...g.xyz.subarray(3*v,3*v+3));
 return {patch:{replace:ids(...faces),parents:ids(...faces),positions:Float32Array.from(positions)},
  stats:{maxDisplacement:0}};
}

test('reserves both disjoint approved disks before expanding either groove',t=>{
 const g=build({xyz:Float32Array.of(0,0,0,1,0,0,0,1,0, 1,0,0,2.7,0,0,1,1,0,
  2.5,1,0,3.5,1,0,3.5,.5,0),idx:ids(0,1,2,3,4,5,6,7,8)});
 const first=replacement(g,[0]),second=replacement(g,[2]),extended=replacement(g,[0,1]);
 const upgraded={...extended,baselineFit:first,stats:{maxDisplacement:0,groovePatches:1}};
 t.mock.method(Round,'rebuildPocketAndGroove',()=>upgraded);
 t.mock.method(Round,'rebuildPockets',()=>second);
 const a={faces:ids(0),baseRegion:ids(0),region:ids(0,1)},b={faces:ids(2),region:ids(2)};
 const faces=ids(0,1,2),settings={maxMove:1,sensitivity:1},c=faces.map(()=>7);
 const run=pockets=>Auto.repair(g,{options:settings,faces,moves:new Map(),pockets,stats:{}},
  {maxMove:1,fillSensitivity:1,current:c,original:c});
 assert.deepEqual(run([a]).fit.patch,extended.patch,'a disjoint extension is eligible on its own');
 for(const pockets of [[a,b],[b,a]]){
  const out=run(pockets);
  assert.equal(out.stats.pocketPatches,2);
  assert.equal(out.stats.groovePatches,0);
  assert.equal(out.stats.rejectedPockets,0);
  assert.deepEqual(out.fit.patch.replace,ids(0,2));
  assert.deepEqual(out.faces,ids(0,2));
  // Parent order follows discovery, while the actual original disks and
  // their per-face geometry must survive in both orders.
  const chunks=[...out.fit.patch.parents].map((f,i)=>[f,out.fit.patch.positions.slice(9*i,9*i+9)]).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(chunks,[[0,first.patch.positions],[2,second.patch.positions]]);
 }
});

test('retains the validated manual base movement and patch when optional features overlap it or lie farther away',t=>{
 const xyz=[],idx=[];
 for(const offset of [0,20]){
  const start=xyz.length/3;
  for(let y=0;y<5;y++)for(let x=0;x<5;x++)xyz.push(x+offset,y,x===2&&y===2?-.12:0);
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   const a=start+5*y+x;idx.push(a,a+1,a+5,a+1,a+6,a+5);
  }
 }
 const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)}),faces=Uint32Array.from({length:g.faces},(_,i)=>i);
 const primary=12,near=13,far=37,target=(v,z)=>[g.xyz[3*v],g.xyz[3*v+1],Math.fround(z)];
 const checked=new Map([[primary,target(primary,-.08)]]);
 Fit.guardLift(g,checked,{wallBlocked:0,reducedSteps:0,foldBlocked:0});
 assert.ok(checked.has(primary));
 // Face 10 is just outside the primary fan. Its stationary cap is within
 // the clearance box of the primary point, which the base has already fitted.
 assert.ok(!g.idx.subarray(30,33).includes(primary));
 const cap=replacement(g,[10]).patch,original=Float32Array.from(checked.get(primary));
 const base={vertices:ids(primary),positions:original.slice(),patch:cap,stats:{maxDisplacement:.04}};
 const feat={moves:new Map([[primary,target(primary,-.1)],[near,target(near,.02)],[far,target(far,-.09)]]),
  tools:new Map([[primary,'smooth'],[near,'remove'],[far,'smooth']]),stats:{}};
 t.mock.method(Tools,'features',()=>feat);
 const options={maxMove:1,fillSensitivity:1,current:faces.map(()=>7),original:faces.map(()=>9)};
 const out=Auto.markedFeatures(g,faces,options,base);
 assert.equal(out.patch,cap);
 assert.deepEqual(out.vertices,ids(primary,far));
 assert.deepEqual(out.positions.slice(0,3),original);
 assert.deepEqual(out.positions.slice(3),Float32Array.from(feat.moves.get(far)));
 assert.deepEqual(out.featureVertices,ids(far));
 assert.equal(out.stats.smoothed,1);assert.equal(out.stats.removed,0);
 assert.deepEqual(base.positions,original);
});
