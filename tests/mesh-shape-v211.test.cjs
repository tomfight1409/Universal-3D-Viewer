// Run: node tests/mesh-shape-v211.test.cjs
const assert=require('node:assert/strict');
require('../mesh-shape-v211.js');
const K=MeshShape211;
function plane(n){let xyz=[],idx=[];for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)xyz.push(x,y,0);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=y*(n+1)+x,b=a+1,c=a+n+1,d=c+1;idx.push(a,b,d,a,d,c);}return {xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)};}
const m=plane(8),original=m.xyz.slice(),a=K.prepare(m.xyz,m.idx);
assert.equal(a.n,128);assert.equal(a.stats.analysisBytes,128*28);assert.deepEqual(a.levels.map(l=>l.level),[0,5,10,20,30,45,60]);
const r=K.candidates(a,0);assert(r.list.some(c=>c.ids.length===128));assert(r.list.every(c=>c.ids.includes(0)));
let blocked=new Uint8Array(128);blocked.fill(1,64);
assert(K.candidates(a,0,{blocked}).list.every(c=>c.ids.every(t=>t<64)));
assert.equal(K.candidates(a,100,{blocked}).list.length,0);assert.deepEqual(m.xyz,original);
assert.deepEqual(K.candidates(a,0).list.map(c=>[...c.ids]),r.list.map(c=>[...c.ids]));
console.log('MeshShape211 regression tests passed.');
