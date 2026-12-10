'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const analysis=require('../surface-analysis-v214.js'),{hole,refine}=require('../surface-remesh-v214.js');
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
