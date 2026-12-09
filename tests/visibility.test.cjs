// Run: node tests/visibility.test.cjs
const assert=require('node:assert/strict');
require('../visibility.js');
const V=globalThis.FaceVisibility;
let p=new Uint8Array([0,1,0,0]),s=new Uint8Array([1,0,0,0]);
let a=V.change(p,s,4,'hide'),b=V.change(p,s,4,'isolate');
assert.deepEqual([...a.mask],[1,1,0,0]);assert.equal(a.changed,1);
assert.deepEqual([...b.mask],[0,1,1,1]);assert.deepEqual([...p],[0,1,0,0]);
assert.deepEqual([...V.vertexMask(a.mask,0,3)],[1,1,1,1,1,1,0,0,0]);
assert.equal(V.vertexMask(a.mask,2,2),null);
let v=V.visibleIDs(new Uint8Array([0,0,1,255,0,0,1,255,0,0,3,255,0,0,0,255]),4);
assert.equal(v.count,2);assert.deepEqual([...v.mask],[1,0,1,0]);
const n=2268770,sel=new Uint8Array(n);sel.fill(1,100000,150000);
const large=V.change(null,sel,n,'hide');
assert.equal(large.total,50000);assert.equal(V.change(large.mask,sel,n,'isolate').total,n);
assert.equal(V.vertexMask(large.mask,100000,50000).byteLength,150000);
console.log('Visibility mask tests passed.');
