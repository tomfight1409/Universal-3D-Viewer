// Run: node tests/section-orientation.test.cjs
const assert=require('node:assert/strict');
require('../section-orientation.js');
require('../clip-drag.js');
const O=globalThis.SectionOrientation,CD=globalThis.ClipDrag;
const m=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],p=O.triangle([0,0,0,1,0,0,0,1,0],m,200,200,125,75,CD);
assert.ok(Math.abs(p.anchor[0]-.25)<1e-9&&Math.abs(p.anchor[1]-.25)<1e-9);
assert.ok(Math.abs(O.normal([0,1,0],90,0)[0]+1)<1e-9);
assert.ok(Math.abs(Math.abs(O.normal([0,1,0],0,90)[2])-1)<1e-9);
assert.ok(Math.abs(Math.hypot(...O.normal([1,1,1],32,48))-1)<1e-9);
assert.equal(O.hidden([1,0,0],[1,0,0],0,false),true);
assert.equal(O.hidden([1,0,0],[1,0,0],0,true),false);
assert.equal(O.hiddenDirection([1,0,0],true)[0],-1);
console.log('Section orientation tests passed.');
