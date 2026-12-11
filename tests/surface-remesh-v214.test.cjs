'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const analysis=require('../surface-analysis-v214.js'),{hole,refine,validateReplacement}=require('../surface-remesh-v214.js');
const {materialize,colors}=require('../surface-rows-v214.js');require('../editor-core.js');
function group(xyz,idx){
  const g=analysis.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)}),p=new Float32Array(idx.length*3);
  idx.forEach((v,i)=>p.set(g.xyz.subarray(3*v,3*v+3),3*i));
  const chunk={local:0,n:idx.length/3,p,c:new Uint8Array(p.length),original:new Uint8Array(p.length)};
  for(let f=0;f<chunk.n;f++){
    PaintCore.flatColor(chunk.c,f*9,0x02855c);PaintCore.flatColor(chunk.original,f*9,0x12cbbe);
  }
  g.chunks=[chunk];g.top=g;g.part=1;g.label='Probe';return g;
}
function sheet(omit,curve=0){
  const xyz=[],idx=[],roi=[];const n=32;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)xyz.push(i,j,curve*((i-16)**2+(j-16)**2));
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    if(omit(i,j))continue;
    const a=j*(n+1)+i,b=a+1,d=a+n+1;
    if(i>5&&j>5&&i<26&&j<26)roi.push(idx.length/3,idx.length/3+1);
    idx.push(a,b,d,b,d+1,d);
  }
  return {g:group(xyz,idx),roi:Uint32Array.from(roi)};
}
const empty={vertices:new Uint32Array(),positions:new Float32Array(),zones:{fixed:[]}};
for(const [name,omit,curve] of [
  ['groß', (i,j)=>i>=10&&i<22&&j>=10&&j<22,0],
  ['gekrümmt', (i,j)=>i>=10&&i<22&&j>=10&&j<22,.012],
  ['konkav', (i,j)=>i>=10&&i<22&&j>=10&&j<22&&(i<16||j<16),0],
  ['schmaler Riss', (i,j)=>i>=9&&i<23&&j===15,0]
])test('Explizite Einzelöffnung '+name,async()=>{
  const {g,roi}=sheet(omit,curve),options={targetSize:1.75,...colors(g,roi,PaintCore)};
  const res=hole(g,roi,options);assert.ok(res.patch?.parents.length>2,res.reason);
  const c=g.chunks[0],rows=materialize(g,roi,res),after=rows.get(c);
  const top=await PaintCore.indexGroup([after]),net=analysis.build(top);
  assert.equal(net.neighbors.filter(v=>v===-1).length,128);
  assert.equal(net.neighbors.filter(v=>v< -1).length,0);
  assert.equal(net.areas.filter(v=>!(v>0)).length,0);
  for(let i=0;i<after.p.length/9;i++){
    assert.ok(PaintCore.sameFlat(after.c,9*i,0x02855c));
    assert.ok(PaintCore.sameFlat(after.original,9*i,0x12cbbe));
  }
  const holes=new Set(res.patch.parents);let out=0;
  // Every existing face remains bit-for-bit equal, including the ring.
  for(let f=0;f<g.faces;f++){
    assert.deepEqual(after.p.subarray(out,out+9),c.p.subarray(9*f,9*f+9));out+=9;
    if(holes.has(f))out+=9*res.patch.parents.filter(p=>p===f).length;
  }
});
test('Unmarkierte Durchgänge, offene Auswahl und unterschiedliche Randfarben',()=>{
  const {g,roi}=sheet((i,j)=>i>=10&&i<22&&j>=10&&j<22);
  const arrays=colors(g,roi,PaintCore),i=roi.findIndex(f=>g.neighbors.subarray(f*3,f*3+3).includes(-1));
  assert.equal(hole(g,[],{}).patch,undefined);
  assert.equal(hole(g,[roi[i]],{current:[0],original:[0]}).patch,undefined);
  arrays.original[i]++;assert.equal(hole(g,roi,arrays).patch,undefined);
});
test('Konforme Teilung mit beiden Farbströmen und Schutz des festen Randes',async()=>{
  const {g,roi}=sheet(()=>false),c=g.chunks[0];
  for(let f=0;f<c.n;f++)if(f%2){PaintCore.flatColor(c.c,f*9,0x903493);PaintCore.flatColor(c.original,f*9,0x409013);}
  const options={...colors(g,roi,PaintCore),targetSize:.55};
  const fixed=new Set();
  for(const f of analysis.zones(g,roi).fixed)for(const v of g.idx.subarray(f*3,f*3+3))fixed.add(v);
  const patch=refine(g,roi,{...empty,zones:{fixed}},options);
  assert.ok(patch.parents.length);
  for(const f of patch.replace)for(const v of g.idx.subarray(f*3,f*3+3))assert.ok(!fixed.has(v));
  const after=materialize(g,roi,{...empty,patch}).get(c),top=analysis.build(await PaintCore.indexGroup([after]));
  assert.equal(top.neighbors.filter(v=>v===-1).length,128);assert.equal(top.neighbors.filter(v=>v< -1).length,0);
  const src=new Set(patch.replace);let out=0;
  for(let f=0;f<c.n;f++)for(let j=0;j<(src.has(f)?patch.parents.filter(v=>v===f).length:1);j++){
    for(const k of ['c','original'])assert.deepEqual(after[k].subarray(out,out+9),c[k].subarray(9*f,9*f+9));out+=9;
  }
});
test('Zwei Flips erzeugen keine gemeinsame neue Diagonale',()=>{
  const g=group([-1,0,0,1,0,0,0,2,0,0,-2,0,0,0,2,0,0,-2],[2,3,0,3,2,1,4,5,0,5,4,1]);
  const ids=Uint32Array.of(0,1,2,3),p=refine(g,ids,empty,{...colors(g,ids,PaintCore),targetSize:3});
  assert.equal(p.replace.length,2);
});
test('Kappe berührt eine freistehende Spitze in der Innenfläche',()=>{
  const {g,roi}=sheet((i,j)=>i>=10&&i<22&&j>=10&&j<22),n=g.xyz.length/3;
  const conflict=group([...g.xyz,13.2,13.8,0,13,14,-1,14,14,-1],[...g.idx,n,n+1,n+2]);
  const fit=hole(conflict,roi,{targetSize:2,...colors(conflict,roi,PaintCore)});
  assert.equal(fit.patch,undefined);assert.match(fit.reason,/Konflikt/);
});

test('Rundung prüft die ganze Ersatzfläche, ihre Zuordnung, beide Farbströme und den Weg zur Originalnaht',()=>{
  const {g}=sheet(()=>false),first=2*(16*32+16),faces=Uint32Array.of(first,first+1);
  const a=[16,16,0],b=[17,16,0],c=[17,17,0],d=[16,17,0],p=[16.5,16.5,.125];
  const cap=[[a,b,p],[b,c,p],[c,d,p],[d,a,p]],options={...colors(g,faces,PaintCore),maxMove:.2};
  function result(triangles,parents=[first,first+1,first+1,first]){
    return {...empty,patch:{replace:faces,parents:Uint32Array.from(parents),positions:Float32Array.from(triangles.flat(2))}};
  }
  assert.doesNotThrow(()=>validateReplacement(g,faces,result(cap),options));
  assert.throws(()=>validateReplacement(g,faces,result(cap),{...options,maxMove:.1}),/Abstand/);
  for(const key of ['current','original']){
    const changed=options[key].slice();changed[1]++;
    assert.throws(()=>validateReplacement(g,faces,result(cap),{...options,[key]:changed}),/Farbgrenze/);
  }
  assert.throws(()=>validateReplacement(g,faces,result(cap,[first,first+1,0,first]),options),/Farbquelle/);
  assert.throws(()=>validateReplacement(g,faces,result([cap[0],cap[1],cap[2]],[first,first+1,first+1]),options),/Kante|Naht|Topologie/);
  // An extra closed tetrahedron touches the cap at just one point. Its own
  // valid edges and unchanged outer seam do not establish a surface joint.
  const x=[16.4,16.6,.15],y=[16.6,16.6,.15],z=[16.5,16.7,.18];
  const extra=[[p,x,y],[p,z,x],[p,y,z],[x,z,y]];
  assert.throws(()=>validateReplacement(g,faces,result(cap.concat(extra),Array(8).fill(first)),options),/Originalnaht/);
  // An unrelated tiny closed part between the original plane and the cap
  // misses both original face centroids and all final triangles.
  const n=g.vertices,ball=[[16.22,16.30,.02],[16.23,16.30,.02],[16.22,16.31,.02],[16.22,16.30,.03]];
  const indices=[0,2,1,0,1,3,1,2,3,2,0,3].map(i=>n+i);
  const obstacle=group([...g.xyz,...ball.flat()],[...g.idx,...indices]);
  assert.throws(()=>validateReplacement(obstacle,faces,result(cap),options),/einschließen/);
});

test('Abstandslimit erfasst die Mitte einer gedrehten Diagonale zwischen geprüften Eckpunkten und Schwerpunkten',()=>{
  const {g:flat}=sheet(()=>false),first=2*(16*32+16),faces=Uint32Array.of(first,first+1);
  const xy=flat.xyz.slice();xy[3*(17*33+17)+2]=.4;
  const g=group(xy,flat.idx),options={...colors(g,faces,PaintCore),maxMove:.15};
  const a=[16,16,0],b=[17,16,0],c=[17,17,.4],d=[16,17,0];
  const flipped={...empty,patch:{replace:faces,parents:faces,positions:Float32Array.from([...a,...b,...c,...a,...c,...d])}};
  // All four corners match and all four centroids are within 0.134 of the
  // other surface. At the middle of the diagonals the nearest face is >0.17 away.
  assert.throws(()=>validateReplacement(g,faces,flipped,options),/Abstand/);
  assert.doesNotThrow(()=>validateReplacement(g,faces,flipped,{...options,maxMove:.21}));
});
