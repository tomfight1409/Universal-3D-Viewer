'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const C=require('../surface-closure-v214');

// Closed, C-shaped cross section with a wrinkled hexagonal fan on
// the lower jaw. Disconnect the upper jaw to test a separate part.
function fold({separate=false,open=false,gap=1.5,relief=.14}={}){
 const xyz=[0,0,0],idx=[];
 function ring(z){
  const first=xyz.length/3;
  for(let i=0;i<6;i++)xyz.push(Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3),z+(first===1?(i%2?-1:1)*relief:0));
  return first;
 }
 const floor=ring(.06),back=ring(-1),roof=ring(gap),top=ring(gap+1);
 function quad(a,b,c,d){idx.push(a,b,c,a,c,d);}
 function side(i,j,low,high){quad(low+i,low+j,high+j,high+i);}
 for(let i=0;i<6;i++){
  const j=(i+1)%6;
  idx.push(0,floor+i,floor+j);
  if(i||separate){
   side(i,j,back,floor);side(i,j,roof,top);
  }else{
   // Split the outer face outwards so the support has positive thickness.
   const a=xyz.length/3;
   for(const v of [back+i,back+j,top+j,top+i])xyz.push(1.4*xyz[3*v],1.4*xyz[3*v+1],xyz[3*v+2]);
   quad(a,a+1,a+2,a+3);quad(back+i,back+j,a+1,a);quad(top+i,a+3,a+2,top+j);
   idx.push(back+i,a,a+3, back+i,a+3,floor+i, floor+i,a+3,roof+i, roof+i,a+3,top+i,
            back+j,a+2,a+1, back+j,floor+j,a+2, floor+j,roof+j,a+2, roof+j,top+j,a+2);
   side(j,i,floor,roof);
  }
 }
 for(let i=1;i<5;i++){
  if(!open)idx.push(back,back+i+1,back+i);
  idx.push(roof,roof+i+1,roof+i,top,top+i,top+i+1);
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
function lift(g,overrides={},setup){
 const faces=Uint32Array.from({length:g.faces},(_,i)=>i);
 const opt={current:faces.map(()=>123),original:faces.map(()=>456),deepStrength:1,fillHeight:1,fillSensitivity:3,maxMove:1,...overrides};
 const plan={sites:[],heightSites:[],rims:C.rimSites(g,3)},pos=new Map(Array.from(faces,f=>[f,f])),walls=new Set(),locked=new Set();
 const stats={depth:{maxShift:0},maxDisplacement:0,filled:0};
 if(setup)setup({g,plan,opt,pos,walls,locked});
 const base={faces:new Uint32Array(),fit:{vertices:new Uint32Array(),positions:new Float32Array(),stats},stats};
 return C.apply(g,plan,opt,pos,locked,base,walls);
}

test('a folded lip moves only the recessed centre, with a fixed opening and bounded rise',()=>{
 const g=fold(),coords=g.xyz.slice(),index=g.idx.slice();
 assert.ok(g.neighbors.every(f=>f>=0));
 const site=C.rimSites(g,3).sites;
 assert.deepEqual(site.map(q=>q.v),[0]);
 const full=lift(g);
 assert.deepEqual([...full.fit.vertices],[0]);
 assert.deepEqual(full.faces,g.inc.slice(g.offsets[0],g.offsets[1]).sort());
 const rise=full.fit.positions[2];
 assert.ok(rise>.05&&rise<.06);
 assert.equal(full.fit.patch,undefined);
 assert.equal(full.stats.depth.rims.accepted,1);
 assert.equal(full.stats.filled,1);
 for(const fillHeight of [.25,.75]){
  const r=lift(g,{fillHeight});
  assert.ok(Math.abs(r.fit.positions[2]-rise*fillHeight)<1e-6);
 }
 assert.deepEqual(g.xyz,coords);assert.deepEqual(g.idx,index);
});

test('nearby detached part, smooth surface, tight gap and missing back wall do not qualify',()=>{
 for(const options of [{separate:true},{gap:.55},{gap:3},{relief:0},{open:true}]){
  const g=fold(options);
  assert.equal(lift(g).faces.length,0);
 }
});

test('width, height, strengths, displacement, locks and both colour streams veto the lip',()=>{
 const g=fold(),craterRange={min:0,max:100,mmPerUnit:.25};
 assert.equal(lift(g,{craterRange}).faces.length,6);
 const small=lift(g,{maxMove:.01}).fit.positions;
 assert.ok(small[2]>0&&small[2]<=.01);
 for(const opt of [{fillHeight:0},{deepStrength:0},{toolStrengths:{fill:0}},
   {craterRange:{...craterRange,max:30}},{craterRange:{...craterRange,min:80}}]){
  assert.equal(lift(g,opt).faces.length,0);
 }
 for(const change of [
  ({walls})=>walls.add(0),({locked})=>locked.add(0),({locked})=>locked.add(1),
  ({pos,plan})=>pos.delete(plan.rims.sites[0].collar.at(-1)),
  ({opt,plan})=>opt.current[plan.rims.sites[0].collar.at(-1)]=0xffffffff,
  ({opt,plan})=>opt.original[plan.rims.sites[0].collar.at(-1)]=0
 ])assert.equal(lift(g,{},change).faces.length,0);
});

test('auto scan can repair just a folded lip without a prior patch or extra colour scope',()=>{
 const auto=require('../surface-auto-v214'),g=fold();
 const opt={deep:true,deepStrength:1,fillHeight:1,maxMove:1,fillSensitivity:3};
 const scan=auto.scan(g,opt),colors={current:scan.faces.map(()=>123),original:scan.faces.map(()=>456)};
 assert.equal(scan.faces.length,scan.closure.rims.additional.length);
 const r=auto.repair(g,scan,{...opt,...colors});
 assert.deepEqual([...r.fit.vertices],[0]);assert.equal(r.stats.filled,1);
 assert.equal(r.stats.depth.maxShift,r.fit.positions[2]);
 assert.equal(r.stats.depth.maxShift,r.stats.maxDisplacement);
 assert.equal(r.stats.acceptedVertices,1);
 assert.equal(auto.scan(g,{...opt,fillHeight:0}).faces.length,0);
 assert.equal(auto.scan(g,{...opt,deep:false}).faces.length,0);
 assert.throws(()=>auto.repair(g,scan,{...opt,...colors,toolStrengths:{fill:0}}),/Farbbelege/);
});

test('the identical folded lip in a sealed cavity is not an exterior defect',()=>{
 const g=fold(),xyz=[...g.xyz],idx=[...g.idx];
 // An inward-facing octahedral shell blocks every outward direction.
 const start=g.vertices;
 xyz.push(-10,0,0, 0,-10,0, 10,0,0, 0,10,0, 0,0,-10, 0,0,10);
 for(let i=0;i<4;i++){
  const a=start+i,b=start+(i+1)%4;
  idx.push(a,b,start+4,b,a,start+5);
 }
 const enclosed=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 assert.ok(enclosed.neighbors.every(f=>f>=0));
 assert.equal(C.rimSites(enclosed,3).sites.length,1);
 assert.equal(lift(enclosed).faces.length,0);
});

test('half-rays respect signed direction, ignored faces, empty leaves and exhausted budget',()=>{
 const spatial=require('../surface-spatial-v214');
 const xyz=[],idx=[];
 for(let i=0;i<49;i++){
  const z=i+1;
  xyz.push(-1,-1,z,1,-1,z,0,1,z);idx.push(3*i,3*i+1,3*i+2);
 }
 const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const clear=(p,d,skip=null,budget=100)=>spatial.clearRay(g,p,d,skip,{left:budget});
 assert.ok(!clear([0,0,0],[0,0,1]));
 assert.ok(clear([0,0,0],[0,0,-1]));
 assert.ok(!clear([0,0,50],[0,0,-1]));
 assert.ok(clear([0,0,48.5],[0,0,1],new Set([48])));
 assert.ok(clear([2,0,0],[0,0,1]));
 assert.ok(!clear([2,0,0],[0,0,1],null,0));
});
