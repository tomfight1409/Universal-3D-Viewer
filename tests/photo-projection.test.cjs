// Run: node tests/photo-projection.test.cjs
const assert=require('node:assert/strict');
require('../photo-projection.js');
const P=globalThis.PhotoProjection;
(async()=>{
const camera=[[1.4,.15,.1,.07],[-.12,1.3,.25,-.1],[.12,.15,.38,1]],points=[[-.5,-.4,-.3],[.6,-.4,-.2],[-.5,.5,.1],[.6,.5,-.1],[-.2,.1,.65],[.4,.15,.4],[.1,-.6,.3],[-.3,.6,-.4],[.2,.3,-.6]];
const pairs=points.map(p=>{const q=P.project(camera,p);return {p,uv:[q.u,q.v]};}),fit=P.calibrate(pairs,1000,800);
assert.ok(fit.rms<1e-6);assert.ok(fit.P.flat().every((x,i)=>Math.abs(x-camera.flat()[i])<1e-6));
assert.throws(()=>P.calibrate(pairs.map(x=>({...x,p:[x.p[0],x.p[1],0]})),1000,800));
const affine=P.calibrate(points.map(p=>({p,uv:[p[0]+.2*p[2],p[1]-.1*p[2]]})),1000,800,'affine');assert.ok(affine.rms<1e-6);
const m=P.clipMatrix(fit,.3,1.7),v=[.1,.2,.3,1],p=P.project(camera,v.slice(0,3)),q=[0,0,0,0];for(let j=0;j<4;j++)for(let k=0;k<4;k++)q[j]+=m[k*4+j]*v[k];assert.ok(Math.abs(q[0]/q[3]-p.u)<1e-6&&Math.abs(q[1]/q[3]-p.v)<1e-6);
const ids=new Uint8Array([0,0,1,255,0,0,1,255,0,0,2,255,0,0,2,255]),photo=new Uint8Array([10,20,200,255,10,20,200,255,210,10,20,255,210,10,20,255]),palette=[{sample:[10,20,200],target:0x123456},{sample:[210,10,20],target:0xff0000}];
const r=await P.vote(ids,photo,2,2,3,palette,{minPixels:2,consensus:.8,blocked:t=>t===1},()=>{},async()=>{});
assert.equal(r.observed,2);assert.equal(r.protectedCount,1);assert.equal(r.proposals.length,1);assert.equal(r.proposals[0].t,0);assert.equal(r.proposals[0].k,0xff0000);
assert.equal(P.classify(100,100,100,[{sample:[100,100,99]},{sample:[100,100,101]}],90,10),-1);
console.log('Photo projection core tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
