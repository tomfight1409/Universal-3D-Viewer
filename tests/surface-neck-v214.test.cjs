const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const {enclose}=require('../surface-neck-v214');
function narrowedCup(scale){
  const count=16,xyz=[0,0,-1.2*scale],idx=[],radii=[.7,.8,.25,.9,1.1,1.3,1.5,1.7,1.9,2.1,2.3];
  const id=(r,j)=>1+count*r+(j%count);
  for(const [r,radius] of radii.entries())for(let j=0;j<count;j++){
    const angle=j*2*Math.PI/count;
    xyz.push(scale*radius*Math.cos(angle),scale*radius*Math.sin(angle),scale*Math.min(0,-1.2+.22*r));
  }
  for(let j=0;j<count;j++)idx.push(0,id(0,j),id(0,j+1));
  for(let r=1;r<radii.length;r++)for(let j=0;j<count;j++){
    idx.push(id(r-1,j),id(r,j),id(r,j+1),id(r-1,j),id(r,j+1),id(r-1,j+1));
  }
  return {g:build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)}),seed:Uint32Array.from({length:count},(_,i)=>i),count};
}
test('minimum cut encloses the hidden wider wall exactly up to the narrow lip',()=>{
  for(const scale of [.001,1,100]){
    const {g,seed,count}=narrowedCup(scale);
    const inner=Uint32Array.from({length:5*count},(_,i)=>i);
    for(const order of [seed,seed.slice().reverse()])assert.deepEqual(enclose(g,order,14),inner);
  }
});
test('a folded seed on an exposed boundary or without a surrounding ring cannot certify a neck',()=>{
  const {g,seed}=narrowedCup(1);
  assert.equal(enclose(g,[g.faces-2]).length,0);
  assert.equal(enclose(g,[seed[0],seed[0]]).length,0);
  assert.equal(enclose(g,seed,24).length,0);
});
