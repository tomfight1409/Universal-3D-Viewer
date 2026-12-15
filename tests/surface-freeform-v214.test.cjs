'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {build}=require('../surface-analysis-v214');
const Free=require('../surface-freeform-v214');
const Mesh=require('../surface-remesh-v214');

// Same irregular cavity on different closed solids. The sample heights
// are known before damaging the surface. The data contain no tube track.
function specimen(shape='plane',mode='dent'){
 const xyz=[],idx=[],N=12;
 let pin;
 const height=(x,y)=>({
  plane:0,rectangular:0,ridge:-.56*Math.abs(x),oval:.8*(Math.sqrt(1-(x/1.5)**2)-1),
  bent:-.17*x*x+.14*y*y+.04*x*y,
  organic:.06*Math.sin(2.8*x+1.6*y)-.06*x*x+.12*x*y-.08*y*y,
  dome:Math.sqrt(2.25-x*x-y*y)-1.5
 })[shape];
 const place=(x,y,z)=>{xyz.push(x,y,z);return xyz.length/3-1;};
 const ring=(r,z)=>Array.from({length:N},(_,i)=>{
  const a=i*2*Math.PI/N,c=Math.cos(a),s=Math.sin(a);
  const k=shape==='rectangular'?1/Math.max(Math.abs(c),Math.abs(s)):1;
  const x=r*k*c,y=r*k*s*(shape==='oval'?.8:1);
  return place(x,y,z(i,x,y));
 });
 function strip(a,b){
  for(let i=0;i<N;i++){
   const j=(i+1)%N;
   idx.push(a[i],b[i],b[j],a[i],b[j],a[j]);
  }
 }
 const rim=ring(.24,(i,x,y)=>height(x,y)),outer=ring(.44,(i,x,y)=>height(x,y));
 const body=ring(.9,(i,x,y)=>height(x,y)),rear=ring(.9,()=>-1);
 strip(rim,outer);strip(outer,body);strip(body,rear);
 const tunnel=mode==='through',machined=mode==='bore';
 const well=ring(.16,i=>machined||mode==='cone'?-.34:-.31+.048*Math.cos(i*2.7));
 strip(well,rim);
 if(tunnel){
  const exit=ring(.16,()=>-1);
  strip(rear,exit);strip(exit,well);
 }else{
  const c=mode==='cone'?place(0,0,-.52):place(.02,.015,machined?-.34:-.39),base=place(0,0,-1);
  for(let i=0;i<N;i++)idx.push(c,well[i],well[(i+1)%N],base,rear[(i+1)%N],rear[i]);
  if(mode==='pin'){
   // An independent closed fan touches the floor only at c. Its
   // upper half was replaced by a single flat triangle.
   const a=place(.02,.015,-.56),b=place(.04,.015,-.56),d=place(.02,.035,-.56),u=place(.025,.02,-.64);
   const i=idx.length/3;
   idx.push(c,a,b,c,b,d,c,d,a,u,b,a,u,d,b,u,a,d);
   const p=Float32Array.from([a,b,d].flatMap(v=>xyz.slice(3*v,3*v+3)));
   pin={replace:Uint32Array.of(i,i+1,i+2),positions:p,parents:Uint32Array.of(i)};
  }
 }
 if(mode==='foreign'){
  const a=place(-.02,-.01,-.1),b=place(.02,-.01,-.1),c=place(0,.01,-.1),u=place(0,0,-.08);
  idx.push(a,c,b,a,b,u,b,c,u,c,a,u);
 }
 const mesh=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const options={maxMove:1,deepStrength:1};
 const plan=Free.prepare(mesh,options);
 const faces=Uint32Array.from(plan.faces).sort();
 const opt={...options,current:faces.map(()=>5),original:faces.map(()=>3)};
 const base={stats:{depth:{}},faces:new Uint32Array(),fit:{stats:{depth:{}},vertices:new Uint32Array(),positions:new Float32Array()}};
 const run=(opts={},fixed)=>Free.apply(mesh,plan,base,faces,{...opt,...opts},fixed);
 return {mesh,plan,faces,opt,base,rim,run,height,pin};
}
for(const shape of ['plane','oval','rectangular','bent','organic','dome']){
 test('Freie Kontur ohne Rohrprofil – '+shape,()=>{
  const {mesh,plan,faces,opt,run,height}=specimen(shape),before=mesh.xyz.slice();
  const out=run(),p=out.fit.patch;
  assert.ok(p,JSON.stringify({sites:plan.sites.length,report:out.stats.depth.freeform}));
  assert.equal(out.stats.depth.freeform.accepted,1);
  for(let i=0;i<p.positions.length;i+=3){
   const [x,y,z]=p.positions.subarray(i,i+3);
   assert.ok(Math.abs(z-height(x,y))<.035);
  }
  assert.equal(out.fit.vertices.length,0);
  assert.deepEqual(mesh.xyz,before);
  Mesh.validateReplacement(mesh,faces,out.fit,opt);
 });
}
for(const mode of ['through','bore','cone','foreign']){
 test('Freiform schützt '+mode,()=>assert.ok(!specimen('plane',mode).run().fit.patch));
}
test('Freiform lässt gesperrte Punkte, Farben und Stützflächen fest',()=>{
 const {faces,run,opt,rim}=specimen();
 const f=run().fit.patch.replace[0];
 for(const channel of ['current','original']){
  const values=opt[channel].slice();values[faces.indexOf(f)]=6;
  assert.ok(!run({[channel]:values}).fit.patch);
 }
 assert.ok(!run({lockedVertices:[rim[1]]}).fit.patch);
 assert.ok(!run({maxMove:.1}).fit.patch);
 assert.ok(!run({},new Set([f])).fit.patch);
});

test('Gesamtmodell ohne Vollkörperprofil und ohne Markierung',()=>{
 const Auto=require('../surface-auto-v214');
 const opt={deep:true,contour:true,solid:true,maxMove:1,deepStrength:1,fillHeight:1,fillSensitivity:3,repairExcess:true,
  toolStrengths:{fill:1,reconstruct:1,remove:0,smooth:0}};
 for(const shape of ['plane','oval','rectangular','bent','organic','dome']){
  const {mesh}=specimen(shape),scan=Auto.scan(mesh,opt);
  assert.equal(scan.solid.plans.length,0);
  const out=Auto.repair(mesh,scan,{...opt,current:scan.faces.map(()=>5),original:scan.faces.map(()=>3)});
  assert.ok(out.fit.patch,shape+' '+JSON.stringify(out.fit.stats.depth.freeform));
  assert.equal(out.fit.stats.depth.freeform.accepted,1);
 }
});

test('Konstruktiver First bleibt erhalten',()=>{
 assert.ok(!specimen('ridge').run().fit.patch);
});

test('Validierungsbudget gilt auch für abgelehnte Versuche',()=>{
 const {mesh,faces,run,opt}=specimen();
 const fit=run().fit,validationBudget={left:1};
 assert.throws(()=>Mesh.validateReplacement(mesh,faces,fit,{...opt,validationBudget}),e=>e.geometryValidation);
 assert.ok(validationBudget.left<=0);
});

test('Mulde über einer Schnittnaht wird mit ursprünglichen Farbquellen zusammengesetzt',()=>{
 const {mesh,faces,base,run,opt,rim}=specimen();
 // Model a prior cut by keeping a small subset as exact original
 // triangles. Only the combined surface has the whole pocket.
 const all=run().fit.patch.replace,replace=all.slice(0,8);
 const positions=Float32Array.from(Array.from(replace).flatMap(f=>
  Array.from(mesh.idx.slice(3*f,3*f+3)).flatMap(v=>Array.from(mesh.xyz.slice(3*v,3*v+3)))));
 const patch={replace,positions,parents:replace.slice()};
 const plan={patch,axis:{r:1.2},joints:[{o:[0,0,-.41],dir:[0,0,1],r:1.2}]};
 function repair(options,locks=[],fixed=new Set()){
  const stats={depth:{solid:[{source:8,children:8,volume:0}]}};
  const source={...base,faces:replace,stats,fit:{...base.fit,patch,stats}};
  return Free.apply(mesh,{sites:[],faces:new Set(),stats:{}},source,faces,options,fixed,[plan],locks);
 }
 const out=repair(opt);
 assert.equal(out.stats.depth.freeform.seams,1);
 assert.equal(out.stats.depth.freeform.retired,8);
 assert.deepEqual(out.fit.patch.replace,all);
 assert.ok(out.fit.patch.parents.every(f=>all.includes(f)));
 Mesh.validateReplacement(mesh,faces,out.fit,opt);
 assert.equal(repair(opt,[rim[4]]).fit.patch,patch);
 assert.equal(repair(opt,[],new Set([all.at(-1)])).fit.patch,patch);
 const original=opt.original.slice();
 original[faces.indexOf(all[0])]=10;
 assert.equal(repair({...opt,original}).fit.patch,patch);
});


test('Ein bloßer Punktkontakt entfällt ausschließlich nach Ersatz des ganzen Gegenfächers',()=>{
 const {mesh,plan,faces,opt,base,pin}=specimen('plane','pin');
 const v=mesh.idx[3*pin.replace[0]];
 const f=plan.sites[0].ids.find(i=>mesh.idx.subarray(3*i,3*i+3).includes(v));
 assert.ok(Number.isInteger(f));
 const fixed={has:h=>f===h,contact:()=>pin.replace};
 const before={...base,faces:pin.replace,fit:{...base.fit,patch:pin}};
 const attempt=(source,stationary)=>Free.apply(mesh,plan,source,faces,opt,stationary).stats.depth.freeform;
 assert.equal(attempt(base,fixed).accepted,0);
 assert.equal(attempt(before,new Set([f])).accepted,0);
 assert.equal(attempt(before,{...fixed,contact:()=>pin.replace.slice(1)}).accepted,0);
 const verified=attempt(before,fixed);
 assert.equal(verified.paired,1,JSON.stringify(verified.reasons));
});
