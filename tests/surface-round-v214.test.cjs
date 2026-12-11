const test = require('node:test');
const assert = require('node:assert/strict');
const { build } = require('../surface-analysis-v214');
const { rebuild } = require('../surface-round-v214');
const { validateReplacement } = require('../surface-remesh-v214');

function grid(shape, omit = () => false) {
  const size = 41, xyz = [], idx = [], selected = [];
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    xyz.push(...shape((i - 20) / 5, (j - 20) / 5));
  }
  for (let j = 0; j < size - 1; j++) for (let i = 0; i < size - 1; i++) {
    const x = (i - 19.5) / 5, y = (j - 19.5) / 5;
    if (omit(x, y)) continue;
    if (Math.abs(x) < 3 && Math.abs(y) < 3) selected.push(idx.length / 3, idx.length / 3 + 1);
    const a = i + size * j;
    idx.push(a, a + 1, a + size, a + 1, a + size + 1, a + size);
  }
  const faces = Uint32Array.from(selected);
  return { g: build({ xyz: Float32Array.from(xyz), idx: Uint32Array.from(idx) }), faces,
    opt: { maxMove: 1, strength: 1, fillSensitivity: 1, current: faces.map(() => 0xc32f12), original: faces.map(() => 0x26458e) } };
}

function heightAt(positions, x, y) {
  let z = -Infinity;
  for (let i = 0; i < positions.length; i += 9) {
    const [xa, ya, za, xb, yb, zb, xc, yc, zc] = positions.subarray(i, i + 9);
    const det = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya);
    if (Math.abs(det) < 1e-10) continue;
    const b = ((x - xa) * (yc - ya) - (y - ya) * (xc - xa)) / det;
    const c = ((xb - xa) * (y - ya) - (yb - ya) * (x - xa)) / det;
    if (Math.min(b, c, 1 - b - c) >= -1e-6) z = Math.max(z, za + b * (zb - za) + c * (zc - za));
  }
  return z;
}
const pit = (x, y) => .45 * Math.max(0, 1 - (x*x + y*y) / .55**2) ** 2;
const form = (x, y) => -.085*x*x + .018*x*y + .017*y*y;
const damaged = (x, y) => [x, y, form(x, y) - pit(x, y)];

test('reconstructs the floor of a crater on a curved face up to its independently known shoulder', () => {
  const { g, faces, opt } = grid(damaged), before = g.xyz.slice(), idx = g.idx.slice();
  const result = rebuild(g, faces, opt);
  assert.ok(result?.patch);
  const height = heightAt(result.patch.positions, 0, 0);
  assert.ok(Math.abs(height - form(0, 0)) < .045, 'remaining central deviation ' + height);
  assert.ok(result.stats.maxDisplacement <= opt.maxMove);
  assert.ok(validateReplacement(g, faces, result, opt).checks > 0);
  assert.deepEqual(g.xyz, before);
  assert.deepEqual(g.idx, idx);
  assert.ok([...result.patch.replace].every(f => faces.includes(f)));
});
test('retains the sharp continuous crease, smooth bowl and open through-hole of manufactured shapes', () => {
  for (const [height, omit] of [
    [(x, y) => .08*(x*x+y*y)],
    [(x, y) => -.7 * Math.max(0, 1 - Math.abs(x) / .8)],
    [(x, y) => -.55 * Math.max(0, 1 - Math.hypot(x, y) / 1.65)],
    [(x, y) => -.4 * Math.max(0, 1 - Math.hypot(x, y) / 1.4), (x, y) => Math.hypot(x, y) < .6],
  ]) {
    const {g, faces, opt} = grid((x, y) => [x, y, height(x, y)], omit);
    assert.equal(rebuild(g, faces, opt), null);
  }
});
test('fixed source colors and displacement limits protect a crater from an unsupported full replacement', () => {
  const {g, faces, opt} = grid(damaged);
  opt.original = faces.map((_, i) => i % 2 ? 0x223344 : 0x445566);
  assert.equal(rebuild(g, faces, opt), null);
  opt.original.fill(0x445566);
  assert.equal(rebuild(g, faces, {...opt, maxMove:.00001}), null);
  const locked = Uint32Array.from({ length:g.xyz.length / 3 }, (_, v) => v);
  assert.equal(rebuild(g, faces, {...opt, lockedVertices:locked}), null);
});
test('a separate small sheet inside the swept material prevents capping that volume', () => {
  const { g: base, faces, opt } = grid(damaged);
  const xyz = new Float32Array(base.xyz.length + 12), idx = new Uint32Array(base.idx.length + 6);
  xyz.set(base.xyz); idx.set(base.idx);
  const sheet = base.xyz.length / 3;
  xyz.set([-.14,-.14,-.1, .14,-.14,-.1, .14,.14,-.1, -.14,.14,-.1], base.xyz.length);
  idx.set([sheet,sheet+1,sheet+2, sheet,sheet+2,sheet+3], base.idx.length);
  const g = build({xyz,idx}), result = rebuild(g, faces, opt);
  if (result) assert.equal(heightAt(result.patch.positions, 0, 0), -Infinity);
});
test('selectivity changes a depth decision and leaves the fully confirmed height unchanged', () => {
  const {g, faces, opt} = grid((x, y) => [x, y, form(x, y) - .58*pit(x,y)]);
  const full = rebuild(g, faces, opt);
  assert.ok(full);
  const low = rebuild(g, faces, {...opt,fillSensitivity:0});
  assert.equal(low, null);
});
function foldedCrater(count=21, witnessRings=3, boundary=-Infinity) {
  const xyz=[0,0,-.52], idx=[], faces=[], pocket=[];
  const radii=[.14,.36,.29,.45,.57,.73,.92,1.12,1.38,1.70], heights=[-.49,-.40,-.22,-.04,0,0,0,0,0,0];
  const id=(r,a)=>1+r*count+(a+count)%count;
  for(let r=0;r<radii.length;r++)for(let a=0;a<count;a++){
    const base=2*Math.PI*a/count,t=base+(r<4?.06*Math.sin(4*base+r*1.1):0),wave=.12*Math.sin(5*t+.24*Math.min(r,4))+.09*Math.sin(3*t+.4);
    const radius=radii[r]*(1+wave);
    xyz.push(radius*Math.cos(t),radius*Math.sin(t),heights[r]+(r<4?.050*Math.cos(4*t+1.5*r)+.034*Math.sin(7*t+r):0));
  }
  for(let a=0;a<count;a++){pocket.push(idx.length/3);idx.push(0,id(0,a),id(0,a+1));}
  for(let r=0;r<radii.length-1;r++)for(let a=0;a<count;a++){
    if(r<witnessRings)pocket.push(idx.length/3,idx.length/3+1);
    idx.push(id(r,a),id(r+1,a),id(r+1,a+1), id(r,a),id(r+1,a+1),id(r,a+1));
  }
  const witness=new Set(pocket);
  for(let f=0;f<count+2*count*(radii.length-2);f++){
    const meanX=idx.slice(3*f,3*f+3).reduce((sum,v)=>sum+xyz[3*v],0)/3;
    if(witness.has(f)||meanX>boundary)faces.push(f);
  }
  const g=build({xyz:Float32Array.from(xyz), idx:Uint32Array.from(idx)}), selection=Uint32Array.from(faces);
  const opt={strength:1,maxMove:.8, current:selection.map(()=>7),original:selection.map(()=>9),
    pockets:[{faces:Uint32Array.from(pocket),normal:[0,0,1]}]};
  return {g,selection,pocket,opt};
}
test('a folded crater becomes one connected membrane across the original disk with a fixed seam', () => {
  const {g,selection,pocket,opt}=foldedCrater();
  const result=rebuild(g,selection,opt);
  assert.ok(result?.patch);
  const replace=new Set(result.patch.replace);
  assert.ok(pocket.every(f=>replace.has(f)));
  assert.ok(Math.abs(heightAt(result.patch.positions,0,0))<.035);
  assert.ok(validateReplacement(g,selection,result,opt).checks>0);
});
test('a supported flank of a folded pocket can be filled up to a partially unmarked shoulder', () => {
  const {g,selection,pocket,opt}=foldedCrater(23,2,-.25);
  const result=rebuild(g,selection,opt);
  assert.ok(result?.patch);
  const selected=new Set(selection),changed=new Set(result.patch.replace);
  assert.ok([...changed].every(f=>selected.has(f)));
  assert.ok(pocket.filter(f=>changed.has(f)).length>=pocket.length/2);
  assert.ok(heightAt(result.patch.positions,.08,0)>-.20);
  assert.ok(validateReplacement(g,selection,result,opt).checks>0);
});
test('a raised sector in an otherwise healthy shoulder does not create a spurious new floor', () => {
  for(const centralDepth of [0,1]){
    const {g,faces,opt}=grid((x,y)=>{
      const r=Math.hypot(x,y),a=Math.atan2(y,x);
      const bulge=.48*Math.max(0,1-((r-.78)/.38)**2)**2*Math.max(0,1-(a/1.35)**2)**2;
      return [x,y,form(x,y)+bulge-centralDepth*pit(x,y)];
    });
    const result=rebuild(g,faces,opt);
    if(result){
      const z=heightAt(result.patch.positions,0,0);
      if(Number.isFinite(z))assert.ok(z<.045 && (centralDepth || Math.abs(z)<.015));
    }
  }
});
test('a topological handle retains its tunnel even when its visible rim is a single closed contour', () => {
  const rings=23, segments=27, xyz=[], idx=[], id=(r,s)=>(r%rings)*segments+s%segments;
  for(let r=0;r<rings;r++)for(let s=0;s<segments;s++){
    const a=2*Math.PI*r/rings,b=2*Math.PI*s/segments,radius=2+.57*Math.cos(b);
    xyz.push(radius*Math.cos(a),radius*Math.sin(a),.57*Math.sin(b));
  }
  for(let r=0;r<rings;r++)for(let s=0;s<segments;s++)
    idx.push(id(r,s),id(r+1,s),id(r,s+1),id(r+1,s),id(r+1,s+1),id(r,s+1));
  const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)}),faces=Uint32Array.from({length:idx.length/3-1},(_,i)=>i);
  const witness=faces.slice(0,1199),opt={strength:1,maxMove:2,current:faces.map(()=>5),original:faces.map(()=>7),
    pockets:[{faces:witness,normal:[0,0,1]}]};
  const edges=new Map(),vertices=new Set();
  for(const f of witness)for(let k=0;k<3;k++){
    const a=idx[3*f+k],b=idx[3*f+(k+1)%3],h=a<b?a+'/'+b:b+'/'+a;
    edges.set(h,(edges.get(h)||0)+1);vertices.add(a);
  }
  assert.equal(vertices.size-edges.size+witness.length,-1);
  assert.ok(!rebuild(g,faces,opt)?.patch);
});

test('R5 repair remains byte-identical up to 100 percent, including its legacy default', () => {
  const {createHash}=require('node:crypto'),{g,faces,opt}=grid(damaged);
  // R5 fe723ee7, hashes of replace, parents and Float32 child positions in order.
  for(const fillSensitivity of [0,.38,.72,1,undefined]){
    const result=rebuild(g,faces,{...opt,fillSensitivity}),p=result.patch;
    const hash=createHash('sha256');
    for(const field of [p.replace,p.parents,p.positions])hash.update(Buffer.from(field.buffer,field.byteOffset,field.byteLength));
    assert.equal(hash.digest('hex'),'46d0a9e3795800cd1386216fd85738bae3c3180f925ac19ff483c23b3237c17c');
    assert.equal(result.stats.baselineRoundPatches,undefined);
  }
});
test('higher sensitivity can resolve a shallow crater while every detected height stays within its physical reference', () => {
  const {g,faces,opt}=grid((x,y)=>[x,y,form(x,y)-.25*pit(x,y)]);
  assert.equal(rebuild(g,faces,opt),null);
  const mid=rebuild(g,faces,{...opt,fillSensitivity:1.5}),high=rebuild(g,faces,{...opt,fillSensitivity:2});
  assert.equal(high.stats.baselineRoundPatches,0);
  assert.ok(mid?.patch);
  const z=heightAt(high.patch.positions,0,0);
  assert.ok(z>-.035&&z<=.002,'depth at original center '+z);
  assert.equal(heightAt(mid.patch.positions,0,0),z);
  assert.ok(validateReplacement(g,faces,high,opt).checks>0);
});
test('a single grid outlier next to a real crater stays fixed at maximum sensitivity', () => {
  const x0=1.6,pitch=.2;
  const {g,faces,opt}=grid((x,y)=>[x,y,-pit(x,y)-(Math.abs(x-x0)<.01&&Math.abs(y)<.01?.1*pitch:0)]);
  const result=rebuild(g,faces,{...opt,fillSensitivity:3});
  assert.ok(result?.patch);
  assert.equal(heightAt(result.patch.positions,x0,0),-Infinity);
});
test('supplementary detection retains a nearby groove and through-hole with sloped shoulders', () => {
  for(const hole of [false,true]){
    const profile=hole?(x,y)=>-.36*Math.max(0,1-Math.hypot(x-1.6,y)/.8):x=>-.6*Math.max(0,1-Math.abs(x-1.6)/.55);
    const omit=hole?(x,y)=>Math.hypot(x-1.6,y)<.4:()=>false;
    const {g,faces,opt}=grid((x,y)=>[x,y,profile(x,y)-pit(x,y)],omit);
    const base=rebuild(g,faces,opt),result=rebuild(g,faces,{...opt,fillSensitivity:3});
    const old=new Set(base?.patch.replace||[]);
    for(const f of result?.patch.replace||[])if(!old.has(f))
      for(const v of g.idx.subarray(f*3,f*3+3))assert.ok(g.xyz[v*3]<.95,'changed manufactured shoulder');
  }
});
