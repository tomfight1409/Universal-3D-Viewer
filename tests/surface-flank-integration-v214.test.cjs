'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Auto=require('../surface-auto-v214');
const Round=require('../surface-round-v214');
const Flank=require('../surface-flank-v214');

const ids=(...f)=>Uint32Array.from(f);
// Each triangle lies in an inclined plane x+y=constant. Their axis-aligned
// boxes overlap even when the complete change volumes are strictly disjoint.
const triangle=offset=>Float32Array.of(offset,0,0,offset+2,-2,0,offset,0,1);
function replacement(f,positions){
 return {patch:{replace:ids(f),parents:ids(f),positions},stats:{maxDisplacement:0}};
}
function run(t,from,to,baseline=true,supportFaces=ids()){
 const xyz=new Float32Array(18);xyz.set(triangle(0));xyz.set(triangle(from),9);
 const g=build({xyz,idx:ids(0,1,2,3,4,5)}),primary=replacement(0,triangle(0)),next=replacement(1,triangle(to));
 next.supportFaces=supportFaces;
 t.mock.method(Round,'rebuildPockets',()=>baseline?primary:null);
 t.mock.method(Flank,'rebuildOppositeFlank',(_g,faces,options,previous)=>{
  assert.deepEqual(faces,ids(1,0));assert.equal(previous?.patch,baseline?primary.patch:undefined);
  assert.deepEqual(options.current,ids(8,7));assert.deepEqual(options.original,ids(18,17));assert.deepEqual(options.lockedVertices,ids(5));
  return next;
 });
 return Auto.repair(g,{options:{maxMove:3,sensitivity:1},faces:ids(0,1),moves:new Map(),
  pockets:[{faces:ids(0),region:ids(0),flankRegion:ids(1,0)}],stats:{}},
  {maxMove:3,fillSensitivity:1,current:ids(7,8),original:ids(17,18),lockedVertices:ids(5)});
}
test('allows an independently validated second flank across a diagonal clearance',t=>{
 const out=run(t,.5,.75);assert.deepEqual(out.fit.patch.replace,ids(0,1));
 assert.equal(out.stats.pocketPatches,1);assert.equal(out.stats.oppositeFlanks,1);
});
test('opposing edits that cross between their disjoint end positions preserve the earlier cap',t=>{
 const out=run(t,-.5,.75);assert.deepEqual(out.fit.patch.replace,ids(0));
 assert.equal(out.stats.oppositeFlanks,0);
});
test('a witnessed pocket can seed a separate validated flank when its own cap fails',t=>{
 const out=run(t,.5,.75,false);assert.deepEqual(out.fit.patch.replace,ids(1));
 assert.equal(out.stats.pocketPatches,0);assert.equal(out.stats.oppositeFlanks,1);
});

function meetAtCorner(t,kind){
 const g=build({xyz:Float32Array.of(0,0,0, -2,1,-1, 1,-2,0, 2,-1,0, -1,2,1, 0,0,0),
  idx:ids(0,1,2,kind==='duplicate'?5:0,3,4)});
 const geometry=f=>Float32Array.from([...g.idx.subarray(f*3,f*3+3)].flatMap(v=>Array.from(g.xyz.subarray(3*v,3*v+3))));
 const a=replacement(0,geometry(0)),q=geometry(1);
 if(kind==='moved')q[0]=-.8;
 const b=replacement(1,q);
 t.mock.method(Round,'rebuildPockets',()=>a);
 t.mock.method(Flank,'rebuildOppositeFlank',()=>b);
 return Auto.repair(g,{options:{maxMove:3,sensitivity:1},faces:ids(0,1),moves:new Map(),
  pockets:[{faces:ids(0),region:ids(0),flankRegion:ids(1,0)}],stats:{}},
  {maxMove:3,fillSensitivity:1,current:ids(7,7),original:ids(17,17)});
}
test('allows opposite swept half-spaces meeting only at the identical pinned seam index',t=>{
 assert.deepEqual(meetAtCorner(t,'fixed').fit.patch.replace,ids(0,1));
});
test('refuses incidental contact at equal coordinates with different original vertex identities',t=>{
 assert.deepEqual(meetAtCorner(t,'duplicate').fit.patch.replace,ids(0));
});
test('refuses overlapping change volumes when the allegedly pinned vertex moves',t=>{
 assert.deepEqual(meetAtCorner(t,'moved').fit.patch.replace,ids(0));
});

test('a rear wall used as evidence cannot be replaced by an earlier primary cap',t=>{
 assert.deepEqual(run(t,2,2.1,true,ids(0)).fit.patch.replace,ids(0));
});
test('opposing caps must preserve clearance across the channel even when final boxes are disjoint',t=>{
 const plane=x=>Float32Array.of(x,0,0,x,1,0,x,0,1);
 const xyz=new Float32Array(18);xyz.set(plane(0));xyz.set(plane(1),9);
 const g=build({xyz,idx:ids(0,1,2,3,4,5)});
 const a=replacement(0,plane(.5)),b=replacement(1,plane(.50000006));
 a.stats.maxDisplacement=b.stats.maxDisplacement=.5;
 t.mock.method(Round,'rebuildPockets',()=>a);
 t.mock.method(Flank,'rebuildOppositeFlank',()=>b);
 const out=Auto.repair(g,{options:{maxMove:1,sensitivity:1},faces:ids(0,1),moves:new Map(),
  pockets:[{faces:ids(0),region:ids(0),flankRegion:ids(1)}],stats:{}},
  {maxMove:1,fillSensitivity:1,current:ids(7,7),original:ids(17,17)});
 assert.deepEqual(out.fit.patch.replace,ids(0));
});
