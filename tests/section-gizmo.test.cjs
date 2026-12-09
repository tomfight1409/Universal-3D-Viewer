// Run: node tests/section-gizmo.test.cjs
const assert=require('node:assert/strict');
require('../section-gizmo.js');
const G=globalThis.SectionGizmo;
assert.equal(G.angle('yaw',10,20,0),23);
assert.equal(G.angle('tilt',0,0,-20),13);
assert.equal(G.angle('tilt',89,0,-100),90);
assert.equal(G.angle('yaw',0,10,0,true),1.2);
assert.equal(G.parseDecimal('-12,5'),-12.5);
assert.equal(G.parseDecimal('12.5'),12.5);
assert.ok(Number.isNaN(G.parseDecimal('1,2.3')));
assert.equal(G.layout(75,60,150,125),null);
let count=0;
for(let w of [160,180,240,320,400,1024])for(let h of [125,150,240,500])for(let x of [26,w/2,w-26])for(let y of [26,h/2,h-26]){
 const p=G.layout(x,y,w,h);assert.ok(p);
 assert.ok(p.yaw.x>=23&&p.yaw.x<=w-23&&p.yaw.y>=23&&p.tilt.y<=h-23);
 assert.ok(p.tilt.y-p.yaw.y>=46&&Math.abs(p.yaw.x-x)>=48);count++;
}
console.log('Section gizmo tests passed: '+count+' layout combinations.');
