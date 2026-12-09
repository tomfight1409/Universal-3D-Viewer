// Run: node tests/clip-drag.test.cjs
const assert=require('node:assert/strict');
require('../clip-drag.js');
const D=globalThis.ClipDrag,m=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),axis=D.axis(m,0,.5,400,300);
assert.ok(Math.abs(D.drag(axis,.5,50,0,300)-.75)<1e-8);
assert.ok(Math.abs(D.drag(axis,.5,-50,0,300)-.25)<1e-8);
assert.equal(D.drag(axis,.5,10000,0,300),1);
assert.equal(D.axis(m,2,.5,400,300),null);
assert.equal(D.drag(null,.5,0,-95,300),1);
assert.ok(Math.abs(D.screenToFraction(D.fractionToScreen(.37,{w:1},{w:2}),{w:1},{w:2})-.37)<1e-10);
assert.ok(D.plane(m,0,0,[.5,.5,.5],400,300).every(x=>x.x===200));
console.log('Clip drag core tests passed.');
