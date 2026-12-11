'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Tools=require('../surface-tools-v214');
const Fit=require('../surface-fit-v214');
const {build}=require('../surface-analysis-v214');
function grid(height,omit=()=>false){
 const n=25,xyz=[],idx=[],roi=[];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)xyz.push(j-12,i-12,height(j-12,i-12));
 for(let i=0;i<n-1;i++)for(let j=0;j<n-1;j++){
  if(omit(j-12,i-12))continue;
  const a=i*n+j,b=a+1,c=b+n,d=a+n;
  if(i>=6&&i<18&&j>=6&&j<18)roi.push(idx.length/3,idx.length/3+1);
  idx.push(a,b,d,b,c,d);
 }
 return {g:build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)}),roi:Uint32Array.from(roi),peak:12*n+12};
}
const flank={'0,0':1.6,'0,1':.65,'1,0':.3,'-1,0':.1,'0,-1':.14,'1,-1':.5,'-1,1':.5};
const peakHeight=(x,y)=>flank[[x,y]]||0;
function guarded(g,r){
 const stats={wallBlocked:0,reducedSteps:0,foldBlocked:0};
 Fit.guardLift(g,r.moves,stats,{strictWall:r.tools,localVertices:new Set(r.moves.keys())});
 return stats;
}
function levels(tool,s){return {toolStrengths:{smooth:0,fill:0,remove:0,reconstruct:0,[tool]:s},maxMove:2,fillSensitivity:3};}

test('default profile keeps R8 fill and reconstruction and disables removal and smoothing',()=>{
 assert.deepEqual(Tools.profile(),{fill:1,reconstruct:1,smooth:0,remove:0});
 assert.equal(Tools.collector(null,{toolStrengths:{remove:0,smooth:0}}),null);
 for(const a of [-.01,1.01,NaN,'0'])assert.throws(()=>Tools.profile({toolStrengths:{remove:a}}));
});

test('both local and group-wide strengths change the height of a supported irregular spike',()=>{
 const {g,roi,peak}=grid(peakHeight),z=g.xyz[3*peak+2],run=(tool,strength,faces)=>{
  const o=Tools.features(g,{...levels(tool,strength),faces});guarded(g,o);
  return z-(o.moves.get(peak)?.[2]??z);
 };
 for(const tool of ['smooth','remove']){
  for(const faces of [undefined,roi]){
   assert.equal(run(tool,0,faces),0);
   const low=run(tool,.25,faces),high=run(tool,1,faces);
   assert.ok(low>.08&&high>low+.15&&high<z,tool+' '+[low,high]);
  }
 }
 assert.ok(run('remove',1)>run('smooth',1)+.15);
 const pit=grid((x,y)=>-peakHeight(x,y));
 assert.equal(Tools.features(pit.g,levels('remove',1)).moves.size,0);
 const smoothing=Tools.features(pit.g,levels('smooth',1));guarded(pit.g,smoothing);
 assert.ok(smoothing.moves.get(pit.peak)[2]>-1.3);
});

test('a folded outer surface can still support one irregular tip on its directly adjoining shoulder faces',()=>{
 const {g,roi,peak}=grid((x,y)=>{
  const rough=Math.hypot(x,y)>3?1.66*Math.sin(x*3+y*2):0;
  const tip=x===0&&y===0?1.5:Math.exp(-(x*x+y*y))*Math.max(0,.6+.55*Math.sin(2*x-.6*y));
  return rough+tip;
 });
 const out=Tools.features(g,{...levels('remove',1),faces:roi});
 const audit=guarded(g,out),height=out.moves.get(peak)?.[2];
 assert.ok(height<1.4&&height>0,'tip remains on its original side of the measured surface');
 assert.ok(audit.angles.p95After<audit.angles.p95Before);
});

test('symmetrical boss, acute designed ridges, channels and rims remain stationary',()=>{
 for(const shape of [
  grid((x,y)=>Math.max(0,1.8-Math.hypot(x,y))),
  grid((x,y)=>Math.hypot(x,y)<2?1:0),
  grid((x,y)=>1.2*Math.max(0,1.8-Math.abs(x+.4*y))),
  grid((x,y)=>-1.2*Math.max(0,1.8-Math.abs(x-.4*y))),
  grid((x,y)=>.012*x*x+.016*y*y),
  grid((x,y)=>-.6*Math.exp(-(x*x+y*y)/7),(x,y)=>x>=-1&&x<1&&y>=-1&&y<1)
 ]){
  assert.equal(Tools.features(shape.g,{...levels('remove',1),toolStrengths:{remove:1,smooth:1}}).moves.size,0);
 }
});

test('protects the entire shown fixed border, pins and both paint streams',()=>{
 const {g,roi,peak}=grid(peakHeight),options=levels('remove',1);
 const check=opt=>Tools.features(g,{...options,faces:roi,...opt}).moves;
 assert.ok(check({}).has(peak));
 assert.ok(!check({lockedVertices:Uint32Array.of(peak)}).has(peak));
 const neighbor=g.inc[g.offsets[peak]],smaller=roi.filter(f=>f!==neighbor);
 assert.ok(!check({faces:smaller}).has(peak));
 const current=roi.map(()=>0xff3040),original=roi.map(()=>0x985241);
 for(const field of ['current','original']){
  const altered=(field==='current'?current:original).slice();altered[roi.indexOf(neighbor)]=0x123456;
  assert.ok(!check({current,original,[field]:altered}).has(peak));
 }
});

test('inward motion preserves a small sheet under a face interior outside any moving vertex ray',()=>{
 const {g,peak,roi}=grid((x,y)=>.44*Math.max(0,1-(x*x+y*y)/4)**2);
 const corner=[peak,peak+1,peak+25].map(v=>Array.from(g.xyz.subarray(3*v,3*v+3)));
 const p=Array.from(g.xyz),idx=Array.from(g.idx);
 for(const coeff of [[.33,.33,.34],[.32,.34,.34],[.34,.34,.32]]){
  const pos=[0,1,2].map(k=>coeff.reduce((s,n,i)=>s+n*corner[i][k],0));pos[2]-=.18;p.push(...pos);
 }
 idx.push(g.vertices,g.vertices+1,g.vertices+2);
 const guardedMesh=build({xyz:Float32Array.from(p),idx:Uint32Array.from(idx)});
 const moves=()=>new Map([[peak,[corner[0][0],corner[0][1],corner[0][2]-.2]]]);
 const rayOnly=moves();Fit.guardLift(guardedMesh,rayOnly,{wallBlocked:0,reducedSteps:0,foldBlocked:0});
 assert.ok(rayOnly.has(peak),'vertex ray intentionally misses the neighboring sheet');
 const strict=moves(),report=guarded(guardedMesh,{moves:strict,tools:new Set([peak])});
 assert.ok(!strict.has(peak));assert.ok(report.wallBlocked>0);
 const manual=Fit.preview(guardedMesh,roi,{tool:'remove',strength:1,maxMove:1});
 assert.ok(!manual.vertices.includes(peak));assert.ok(manual.stats.wallBlocked>0);
});
