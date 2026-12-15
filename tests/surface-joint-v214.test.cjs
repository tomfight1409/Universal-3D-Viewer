'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {build}=require('../surface-analysis-v214');
const Joint=require('../surface-joint-v214');

// An oval stem, a flared joint, a dent, and an optional neighbouring sheet.
// The seed faces stand in for the already validated solid sleeve.
function fixture({wide=true,opening=false,obstacle=false,depth=.03,bore=false}={}){
 const xyz=[],idx=[],N=80,tip=34*N,replace=[];
 for(let i=0;i<64;i++)for(let j=0;j<N;j++){
  const theta=2*Math.PI*j/N;
  const r=(bore?2+(i*N+j===tip?depth:0):1+(wide?Math.min(1,Math.max(0,(i-8)/11)):0)-(i*N+j===tip?depth:0));
  xyz.push(r*Math.cos(theta),r*.94*Math.sin(theta),(i-4)/10);
 }
 for(let i=0;i<63;i++)for(let j=0;j<N;j++){
  const a=i*N+j,b=i*N+(j+1)%N;
  if(opening&&a===tip)continue;
  if(i===3)replace.push(idx.length/3,idx.length/3+1);
  if(bore)idx.push(a,b+N,b,a,a+N,b+N);
  else idx.push(a,b,b+N,a,b+N,a+N);
 }
 if(obstacle){
  const k=xyz.length/3;
  xyz.push(2,-.18,2.8,2,.18,2.8,2,0,3.2);
  idx.push(k,k+1,k+2);
 }
 const mesh=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const plans=[{axis:{n:[0,0,1],r:1,ends:[[0,0,-.1],[0,0,0]]},patch:{replace}}],all=new Set();
 Joint.collect(mesh,plans,all);
 const faces=Uint32Array.from(all).sort();
 const opt={current:faces.map(()=>2),original:faces.map(()=>1),deepStrength:1,maxMove:.04};
 const empty=new Uint32Array(),patch={replace,positions:new Float32Array(),parents:empty};
 const base={stats:{depth:{}},faces:Uint32Array.from(replace),fit:{vertices:empty,positions:new Float32Array(),patch}};
 const run=(opts,stationary)=>Joint.apply(mesh,plans,base,faces,{...opt,...opts},stationary);
 const height=out=>{
  const i=out.fit.vertices.indexOf(tip);
  return i<0?0:out.fit.positions[3*i]-mesh.xyz[3*tip];
 };
 return {run,height,base,tip,mesh,opt,faces,plans};
}
test('Anschluss hebt nur die Delle an und lässt die frühere Rekonstruktion intakt',()=>{
 const {run,height,base,mesh,tip}=fixture(),before=mesh.xyz.slice();
 const out=run(),strong=height(out),weak=height(run({deepStrength:.25}));
 assert.ok(strong>weak&&weak>0&&strong<=.03);
 assert.equal(out.fit.patch,base.fit.patch);
 assert.ok(out.fit.vertices.includes(tip));
 assert.equal(out.fit.vertices.length,out.stats.depth.joint.raised);
 assert.equal(base.fit.vertices.length,0);
 assert.deepEqual(mesh.xyz,before);
 assert.equal(run({deepStrength:0}),base);
 assert.equal(height(run({maxMove:.00001})),0);
});
test('Keine Ergänzung an schmaler Fortsetzung, offener Kante oder naher Fremdfläche',()=>{
 for(const option of [{wide:false},{opening:true},{obstacle:true},{depth:0}]){
  const {run,height}=fixture(option);
  assert.equal(height(run()),0,JSON.stringify(option));
 }
});
test('Sperren, Stützflächen, beide Farbgrenzen und ältere Verschiebungen bleiben erhalten',()=>{
 const {run,height,tip,mesh,base,opt,faces}=fixture();
 const f=mesh.inc[mesh.offsets[tip]];
 assert.equal(height(run({lockedVertices:[tip]})),0);
 assert.equal(height(run({},new Set([f]))),0);
 for(const key of ['current','original']){
  const values=opt[key].slice();
  values[faces.indexOf(f)]=3;
  assert.equal(height(run({[key]:values})),0);
 }
 base.fit.vertices=Uint32Array.of(tip);
 base.fit.positions=mesh.xyz.slice(3*tip,3*tip+3);
 base.fit.positions[0]+=.001;
 assert.equal(height(run()),height(base));
});

test('Auch eine breite konkave Innenwand mit Gegenwand weit außerhalb der Delle bleibt stehen',()=>{
 const {run,base,plans}=fixture({bore:true});
 assert.ok(plans[0].joints.some(z=>z.wide.size>1));
 assert.equal(run(),base);
});
test('Bei erschöpfter Prüfung bleibt der ganze gesicherte Ausgangsstand erhalten',t=>{
 const {run,base}=fixture();
 t.mock.method(require('../surface-fit-v214'),'guardLift',()=>{throw Error('Prüfbudget für Wandabstände erreicht.');});
 const result=run();
 assert.equal(result.stats.limited,true);
 assert.equal(result.fit.vertices,base.fit.vertices);
 assert.equal(result.fit.patch,base.fit.patch);
 assert.equal(result.faces,base.faces);
 assert.equal(base.stats.limited,undefined);
});
