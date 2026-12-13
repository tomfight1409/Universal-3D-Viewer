'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Auto=require('../surface-auto-v214');
const Field=require('../surface-field-v214');
const Fit=require('../surface-fit-v214');

const ids=(...f)=>Uint32Array.from(f);
// Isolate arbitration from fitting. Each test supplies an already validated
// candidate and verifies exactly which source and witness faces survive.
function plan(t,seeds,point=false){
 const idx=[],xyz=[];
 for(let i=0;i<5;i++){
  const x=i*8;idx.push(3*i,3*i+1,3*i+2);xyz.push(x,0,0,x+1,0,0,x,1,0);
 }
 const g=build({xyz:Float32Array.from(xyz),idx:ids(...idx)});
 const moves=new Map();
 if(point){
  moves.set(0,[0,0,.25]);
  t.mock.method(Fit,'guardLift',(_g,r)=>assert.deepEqual([...r.keys()],[0]));
 }
 const fieldSites=seeds.map(([f,w])=>({f,w,region:ids(w,f)}));
 t.mock.method(Field,'rebuild',(_g,{f,w},opt)=>{
  assert.deepEqual(opt.current,ids(w+1,f+1));
  assert.deepEqual(opt.original,ids(w+5,f+5));
  const positions=g.xyz.slice(9*f,9*f+9);positions[2]=.25;
  return {patch:{replace:ids(f),parents:ids(f),positions},supportFaces:ids(w),stats:{maxDisplacement:.25}};
 });
 return Auto.repair(g,{options:{maxMove:1,sensitivity:1},faces:ids(0,1,2,3,4),moves,fieldSites,stats:{}},
  {maxMove:1,current:ids(1,2,3,4,5),original:ids(5,6,7,8,9)}).fit;
}
test('reserves both the sources and stationary witnesses across independent basin fits',t=>{
 const out=plan(t,[[0,1],[0,2],[1,2],[2,0],[3,1]]);
 assert.equal(out.stats.fieldPatches,2);
 assert.deepEqual(out.patch.replace,ids(0,3));
 assert.deepEqual(out.patch.parents,ids(0,3));
});
test('a later field can neither displace a prior point correction nor rely on it as a stationary wall',t=>{
 const out=plan(t,[[0,2],[1,0],[2,3]],true);
 assert.equal(out.stats.fieldPatches,1);
 assert.deepEqual(out.vertices,ids(0));
 assert.deepEqual(out.patch.replace,ids(2));
});
