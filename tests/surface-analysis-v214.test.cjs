const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../surface-analysis-v214.js'),S=require('../surface-spatial-v214.js');
const mesh=(xyz,idx)=>A.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
function grid(n,height=()=>0){
  const xyz=[],idx=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)xyz.push(i,j,height(i,j));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=i*(n+1)+j,b=a+n+1;
    idx.push(a,b,b+1,a,b+1,a+1);
  }
  return mesh(xyz,idx);
}
function tube(n,m,xOffset=0){
  const xyz=[],idx=[];
  for(let x=0;x<=m;x++)for(let j=0;j<n;j++){
    const a=2*Math.PI*j/n;xyz.push(x+xOffset,Math.cos(a),Math.sin(a));
  }
  for(let x=0;x<m;x++)for(let j=0;j<n;j++){
    const a=x*n+j,b=x*n+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n);
  }
  return {xyz,idx};
}
const findings=g=>Object.fromEntries(A.analyze(g).kinds.map(k=>[k.key,k]));
test('Connected brushes and lasso do not jump to a nearby disconnected tube or the reverse wall',()=>{
  const a=tube(32,12),b=tube(32,12);
  for(let i=1;i<b.xyz.length;i+=3)b.xyz[i]+=2.01;
  const g=mesh(a.xyz.concat(b.xyz),a.idx.concat(b.idx.map(i=>i+a.xyz.length/3)));
  const seed=32*12;
  const selection=mode=>A.select(g,{seed,radius:5,sensitivity:1,mode}).faces;
  const brush=selection('brush');
  assert(brush.length>5);assert(selection('detail').length<brush.length);
  for(const f of brush)assert(f<a.idx.length/3&&g.normals[3*f+1]>-.2);
  assert(selection('smart').length<=brush.length);
  const two=new Uint32Array([seed,seed+1,seed+a.idx.length/3]);
  assert.deepEqual([...A.lasso(g,{seed,faces:two}).faces],[seed,seed+1]);
  assert.deepEqual([...A.select(g,{seed,radius:5,allowed:two}).faces],[seed,seed+1]);
  assert.throws(()=>A.select(g,{seed:-1,radius:5}));
});
test('A visible brush follows changes of local slope across the start normal hemisphere',()=>{
  const a=tube(32,5),b=tube(32,5),offset=a.idx.length/3;
  for(let i=1;i<b.xyz.length;i+=3)b.xyz[i]+=2.01;
  const g=mesh(a.xyz.concat(b.xyz),a.idx.concat(b.idx.map(i=>i+a.xyz.length/3)));
  const seed=2*(2*32+1),target=2*(2*32+14),allowed=Uint32Array.from({length:g.faces},(_,i)=>i);
  const brush={seed,allowed,radius:15,sensitivity:.55,mode:'brush'};
  assert(!A.select(g,brush).faces.includes(target));
  const view={direction:[0,0,1]},selected=A.select(g,{...brush,surfaceView:view}).faces;
  assert(selected.includes(target),'same visible side, more than 90° away from starting slope');
  assert(selected.every(f=>f<offset&&g.normals[3*f+2]>0),'nearby tube and reverse wall excluded');
  const gap=allowed.filter(f=>Math.floor(f/2)%32!==8);
  assert(!A.select(g,{...brush,allowed:gap,surfaceView:view}).faces.includes(target),'no bridge across missing raster IDs');
  const small=A.select(g,{...brush,radius:.35,surfaceView:view}).faces;
  assert(small.length<selected.length&&!small.includes(target),'physical radius still applies');
  assert.throws(()=>A.select(g,{...brush,allowed:undefined,surfaceView:view}));
  assert.throws(()=>A.select(g,{...brush,surfaceView:{direction:[0,0,0]}}));
});
test('visible detail strokes can include a steeper hit at maximum sensitivity',()=>{
  const a=82*Math.PI/180;
  const g=mesh([0,0,0,1,0,0,0,1,0,0,-Math.cos(a),Math.sin(a)], [0,1,2,1,0,3]);
  const stroke={seed:0,radius:10,mode:'detail',allowed:new Uint32Array([0,1]),surfaceView:{direction:[0,0,1]}};
  assert.deepEqual([...A.select(g,{...stroke,sensitivity:.775}).faces],[0]);
  assert.deepEqual([...A.select(g,{...stroke,sensitivity:1}).faces],[0,1]);
  assert.deepEqual([...A.select(g,{...stroke,allowed:new Uint32Array([0]),sensitivity:1}).faces],[0]);
});
test('A raster-hit brush reaches both axial faces within a planar disk regardless of triangle diagonals',()=>{
  const g=grid(5),allowed=Uint32Array.from({length:g.faces},(_,f)=>f);
  const brush={seed:0,allowed,radius:2.1,mode:'brush'},view={direction:[0,0,1]};
  // Faces 4 and 20 have exactly the same shape as the seed, offset by
  // (0,2,0) and (2,0,0). The centroid walk zigzags along their diagonals.
  const walked=A.select(g,brush).faces,visible=A.select(g,{...brush,surfaceView:view}).faces;
  assert(!walked.includes(4)&&!walked.includes(20));
  assert(visible.includes(4)&&visible.includes(20));
  assert(!visible.includes(6)&&!visible.includes(30));
});
test('A perspective brush tests orientation against the actual eye at each face',()=>{
  const a=tube(32,5),g=mesh(a.xyz,a.idx),allowed=Uint32Array.from({length:g.faces},(_,i)=>i);
  const seed=2*(2*32+7),target=2*(2*32+2),base={seed,allowed,radius:15,mode:'brush'};
  assert(A.select(g,{...base,surfaceView:{direction:[0,0,1]}}).faces.includes(target));
  const near=A.select(g,{...base,surfaceView:{eye:[2,0,1.08]}}).faces;
  assert(near.includes(seed)&&!near.includes(target));
  assert.throws(()=>A.select(g,{...base,surfaceView:{direction:[0,0,1],eye:[0,0,5]}}));
});
test('Zones preserve the outside one-ring, split an interior transition and contain only confirmed faces',()=>{
  const g=grid(15),roi=A.select(g,{seed:226,radius:6}).faces;
  const {inner,transition,fixed}=A.zones(g,roi);
  assert(inner.length&&transition.length&&fixed.length);
  assert.deepEqual([...inner,...transition,...fixed].sort((a,b)=>a-b),[...roi]);
  const all=new Set(roi);
  for(const f of [...inner,...transition])for(const v of g.idx.subarray(f*3,f*3+3)){
    for(const n of g.inc.subarray(g.offsets[v],g.offsets[v+1]))assert(all.has(n));
  }
});
test('Circular tube rims are ambiguous openings, a regular wall has no crater or bump',()=>{
  const {xyz,idx}=tube(24,7),g=mesh(xyz,idx),d=findings(g);
  assert.equal(d.open.count,48);assert.equal(d.regular.count,48);
  assert.deepEqual(d.open.bounds,[0,-1,-1,7,1,1]);
  assert.equal(d.crater.count,0);assert.equal(d.bump.count,0);
  assert.equal(d.nonmanifold.count,0);assert.equal(d.intersection.count,0);
});
test('Signed bending and curvature variation flag a depression, protrusion and nearby contrasting curvature independently of RGB',()=>{
  const g=grid(12,(x,y)=>x===5&&y===6?-1:x===6&&y===6?1:0);
  const d=findings(g);
  assert(d.crater.count&&d.bump.count&&d.porous.count);
  Object.defineProperty(g,'colors',{get(){throw Error('RGB read');}});
  assert.deepEqual(d.crater,findings(g).crater);
});
test('Explicit crossing, overlapping coplanar faces, thin opposed sheets, degenerate and nonmanifold edges',()=>{
  const xyz=[0,0,0,2,0,0,0,2,0,.4,.4,-1,.4,.4,1,.4,1.4,0];
  const crossing=mesh(xyz,[0,1,2,3,4,5]);assert.equal(findings(crossing).intersection.count,2);
  const tri=[[0,0,0],[1,0,0],[0,1,0]];
  assert(S.intersects(tri,tri));assert(!S.intersects(tri,[[1,0,0],[0,1,0],[1,1,0]],true));
  const g=mesh([0,0,0,2,0,0,0,2,0,0,0,-.05,2,0,-.05,0,2,-.05],[0,1,2,3,5,4]);
  assert.equal(findings(g).wall.count,2);assert.equal(findings(g).intersection.count,0);
  const fan=mesh([...xyz,1,2,0],[0,1,2,1,0,3,1,0,6]);assert.equal(findings(fan).nonmanifold.count,3);
  assert.equal(findings(mesh(xyz,[0,1,2,0,1,5])).orientation.count,2);
});
test('Narrow opposed open borders are reported as possible cracks, and poor triangulation can be diagnosed locally',()=>{
  const g=mesh([0,0,0,3,0,0,0,1,0,0,-.1,0,3,-.1,0,0,-1,0],[0,1,2,4,3,5]);
  assert.equal(findings(g).crack.count,2);
  const h=mesh([0,0,0,20,0,0,0,.01,0,0,-10,0],[0,1,2,1,0,3]);
  assert(findings(h).sliver.count);assert.equal(findings(h).irregular.count,2);
  const r=A.analyze(h,Uint32Array.of(0));
  assert.equal(r.examined,1);assert.deepEqual([...r.kinds.find(k=>k.key==='irregular').faces],[0]);
});
test('Spatial range queries include long triangles whose centroid is outside; budgets fail explicitly',()=>{
  const g=grid(4),out=[];
  assert(S.queryGroup(g,[.05,.05,-1,.1,.1,1],id=>{out.push(id);},{left:200}));
  assert.deepEqual(out.sort(),[0,1]);assert.equal(S.queryGroup(g,g.bounds,()=>{}, {left:0}),false);
  assert.throws(()=>mesh([0,0,0,NaN,0,0,1,0,0],[0,1,2]));
});
test('Two closed shells sharing only a vertex have a non-manifold vertex even though all edges are manifold',()=>{
  const tetra=[0,2,1,0,1,3,1,2,3,2,0,3],map=[0,4,5,6];
  const g=mesh([0,0,0,1,0,0,0,1,0,0,0,1,-1,0,0,0,-1,0,0,0,-1],tetra.concat(tetra.map(v=>map[v])));
  const d=findings(g);
  assert.equal(d.open.count,0);assert.equal(d.nonmanifold.count,0);
  assert.equal(d.pinch.count,6);assert.equal(d.pinch.regions,2);
});
test('One longitudinal stroke captures both sides of one tube and rejects a disconnected stroke',()=>{
  const n=32,a=tube(n,20),b=tube(n,20);
  for(let i=1;i<b.xyz.length;i+=3)b.xyz[i]+=2.01;
  const g=mesh(a.xyz.concat(b.xyz),a.idx.concat(b.idx.map(i=>i+a.xyz.length/3)));
  const path=Uint32Array.from([4,6,8,10,12,14],x=>x*n*2);
  const result=A.tubeStrip(g,{path}).faces;
  assert(result.length>=9*n*2&&result.every(f=>f<a.idx.length/3));
  assert(result.includes(8*n*2+n));
  path[2]+=a.idx.length/3;
  assert.throws(()=>A.tubeStrip(g,{path}));
  assert.throws(()=>A.tubeStrip(grid(30),{path:Uint32Array.of(140,310,501)}));
});
