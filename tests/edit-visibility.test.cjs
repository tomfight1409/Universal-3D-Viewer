// Run: node tests/edit-visibility.test.cjs
const assert=require('node:assert/strict');
require('../edit-visibility.js');
const E=globalThis.EditVisibility;
const p=new Float32Array([-1,0,0,-.2,1,0,-.5,0,1,-1,0,0,1,1,0,-.5,0,1,1,0,0,2,1,0,1,0,1]);
const center=[0,0,0],n=[1,0,0];
assert(E.insideTriangle(p,0,center,1,0,n,0,false));
assert(!E.insideTriangle(p,1,center,1,0,n,0,false));
assert(!E.insideTriangle(p,2,center,1,0,n,0,false));
assert(E.insideTriangle(p,2,center,1,3,n,0,true));
assert(!E.insideTriangle(p,1,center,1,3,[.707,.707,0],0,false));
const g={active:true,mode:'draw',button:0,shift:false,busy:false,navigating:false};
assert(!E.canPaintGesture(g,()=>false));
assert(E.canPaintGesture(g,()=>true));
assert(!E.canPaintGesture({...g,navigating:true},()=>{throw Error('unexpected pick');}));
assert(!E.canPaintGesture({...g,shift:true},()=>true));
assert(!E.canPaintGesture({...g,button:2},()=>true));
assert(!E.canPaintGesture({...g,busy:true},()=>true));
console.log('Edit visibility and gesture tests passed.');
