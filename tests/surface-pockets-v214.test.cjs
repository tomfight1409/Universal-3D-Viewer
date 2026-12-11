const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const {find}=require('../surface-pockets-v214');
const {closedFoldedCrater,foldedCrater}=require('./surface-folded-fixture.cjs');

const sectors=19;
function copy(g,xyz,idx=g.idx){return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});}
function throughBore(){
 // Keep the entire overhanging wall, including the jagged mouth, but give
 // its floor an actual passage to the far side of the solid.
 const g=closedFoldedCrater(),xyz=Array.from(g.xyz),idx=[];
 const upper=g.faces-3*sectors,outerBottom=g.vertices-1-sectors;
 for(let f=sectors;f<upper;f++)idx.push(...g.idx.subarray(3*f,3*f+3));
 const innerBottom=xyz.length/3;
 for(let k=0;k<sectors;k++){
  const i=3*(1+k);xyz.push(xyz[i],xyz[i+1],-.95);
 }
 for(let k=0;k<sectors;k++){
  const j=(k+1)%sectors,top=upper+k*3;
  idx.push(...g.idx.subarray(3*top,3*top+6));
  idx.push(1+k,1+j,innerBottom+j,1+k,innerBottom+j,innerBottom+k);
  idx.push(outerBottom+k,innerBottom+j,outerBottom+j,outerBottom+k,innerBottom+k,innerBottom+j);
 }
 return copy(g,xyz,idx);
}
test('finds a blind folded crater from the full mesh and returns its original collar IDs',()=>{
 const g=closedFoldedCrater(),old=g.xyz.slice(),progress=[];
 const found=find(g,{},f=>progress.push(f));
 assert.equal(found.stats.scannedFaces,g.faces);
 assert.ok(found.pockets.length>0);
 const p=found.pockets[0];
 assert.ok(p.faces.length>=25&&p.region.length>p.faces.length);
 const included=new Set(p.region);
 for(const f of p.faces){assert.ok(included.has(f));for(const n of g.neighbors.subarray(3*f,3*f+3))assert.ok(included.has(n));}
 assert.ok(progress.every((n,i)=>n>=0&&n<=1&&(i===0||n>=progress[i-1])));
 assert.deepEqual(g.xyz,old);
 // Rotate all coordinates, translate them and change the physical scale.
 const xyz=g.xyz.slice();
 for(let i=0;i<xyz.length;i+=3){
  const [x,y,z]=xyz.subarray(i,i+3),a=Math.PI/5,b=.71;
  const u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a);
  xyz.set([3*u+11,3*(v*Math.cos(b)-z*Math.sin(b))-7,3*(v*Math.sin(b)+z*Math.cos(b))+18],i);
 }
 assert.ok(find(copy(g,xyz)).pockets.length>0);
});
test('retains a true passage even with a folded damaged-looking mouth',()=>{
 const g=throughBore();
 assert.ok(g.neighbors.every(n=>n>=0),'closed, consistently oriented through-hole fixture');
 assert.equal(find(g).pockets.length,0);
});
test('a disconnected rear plate cannot certify a blind pocket on an open sheet',()=>{
 const {g}=foldedCrater(sectors),xyz=[...g.xyz],idx=[...g.idx],a=g.vertices;
 xyz.push(-2,-2,-.8,2,-2,-.8,2,2,-.8,-2,2,-.8);
 idx.push(a,a+2,a+1,a,a+3,a+2);
 assert.equal(find(copy(g,xyz,idx)).pockets.length,0);
});
test('the raised mirror of the same corrugated shape is retained',()=>{
 const g=closedFoldedCrater(),xyz=g.xyz.slice();
 for(let i=2;i<3*(g.vertices-sectors-1);i+=3)xyz[i]=-xyz[i];
 assert.equal(find(copy(g,xyz)).pockets.length,0);
});

test('preserves a machined axisymmetric recess with an undercut lip',()=>{
 const g=closedFoldedCrater(),xyz=g.xyz.slice();
 const ringCount=(g.vertices-2)/sectors;
 for(let row=0;row<ringCount;row++){
  let r=0,z=0;
  for(let k=0;k<sectors;k++){
   const j=3*(1+row*sectors+k);r+=Math.hypot(xyz[j],xyz[j+1])/sectors;z+=xyz[j+2]/sectors;
  }
  for(let k=0;k<sectors;k++){
   const j=3*(1+row*sectors+k),a=2*Math.PI*k/sectors;
   xyz[j]=r*Math.cos(a);xyz[j+1]=r*Math.sin(a);xyz[j+2]=z;
  }
 }
 assert.equal(find(copy(g,xyz),{fillSensitivity:3}).pockets.length,0);
});

test('reports individual graph work limits without returning an unverified partial pocket',t=>{
 const neck=require('../surface-neck-v214');
 t.mock.method(neck,'enclose',(_g,_seed,_rings,status)=>{
  status.steps=10;status.limited=true;return new Uint32Array();
 });
 const result=find(closedFoldedCrater());
 assert.equal(result.pockets.length,0);assert.equal(result.stats.limited,true);
 assert.ok(result.stats.localLimits>0);assert.equal(result.stats.skippedSeeds,0);
 assert.equal(result.stats.flowSteps,result.stats.localLimits*10);
});
