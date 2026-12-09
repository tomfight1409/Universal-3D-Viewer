// Run: node tests/visible-readback.test.cjs
const assert=require('node:assert/strict');
require('../visible-readback.js');
let calls=0,max=0;
const r=VisibleReadback.readVisible(3200,2100,4,(x,y,w,h,d)=>{calls++;max=Math.max(max,d.length);d.fill(0);for(let i=0;i<d.length;i+=4)d[i+2]=y<1000?1:3;});
assert.deepEqual([...r.mask],[1,0,1,0]);assert.equal(r.count,2);assert.equal(calls,7);assert.ok(max<=4*1024*1024);
console.log('Retina visibility readback test passed.');
