'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {build}=require('../surface-analysis-v214');
const T=require('../surface-throat-v214');
const S=require('../surface-sections-v214');

function fixture(mode='pit',rotate=false,scale=1){
 const xyz=[],idx=[],N=6;
 const point=(x,y,z)=>{
  xyz.push(...(rotate?[y,z,x]:[x,y,z]).map(a=>scale*a));return xyz.length/3-1;
 };
 const ring=(r,h,rough=0)=>Array.from({length:N},(_,i)=>{
  const t=2*Math.PI*i/N,x=r*Math.cos(t),y=r*Math.sin(t);
  return point(x,y,h+rough*Math.cos(i*2.7));
 });
 const strip=(a,b)=>{
  for(let i=0;i<N;i++){
   const j=(i+1)%N;
   idx.push(a[i],b[i],b[j],a[i],b[j],a[j]);
  }
 };
 const rim=ring(.075,0,.005),outer=ring(.19,-.01),body=ring(.6,-.035),back=ring(.6,-.75);
 strip(rim,outer);strip(outer,body);strip(body,back);
 const start=idx.length/3;
 const throat=ring(.058,-.085,.024),bulb=ring(mode==='bore'?.058:.22,-.20,.042);
 const floor=ring(.06,-.34,mode==='bore'?0:.037);
 strip(throat,rim);strip(bulb,throat);strip(floor,bulb);
 if(mode==='through'||mode==='tiny'){
  const exit=ring(mode==='tiny'?.002:.056,-.75);
  strip(back,exit);strip(exit,floor);
 }else{
  const c=point(.01,.01,mode==='bore'?-.34:-.39),b=point(0,0,-.75);
  for(let i=0;i<N;i++)idx.push(c,floor[i],floor[(i+1)%N],b,back[(i+1)%N],back[i]);
 }
 if(mode==='foreign'){
  const a=point(-.02,0,-.10),b=point(.02,0,-.10),c=point(0,.01,-.10),d=point(0,0,-.13);
  idx.push(a,b,c,a,d,b,b,d,c,c,d,a);
 }
 const mesh=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const faces=Uint32Array.from({length:mesh.faces},(_,i)=>i);
 const plans=[{joints:[{region:new Set(faces),o:[0,0,0],r:scale,dir:[0,0,1]}]}];
 const stats={depth:{solid:[{}]}},empty=new Uint32Array();
 const base={stats,faces:empty,fit:{stats,vertices:empty,positions:new Float32Array(),
  patch:{parents:empty,positions:new Float32Array(),replace:empty}}};
 const opt={current:faces.map(()=>2),original:faces.map(()=>5),maxMove:scale,deepStrength:1};
 const run=(opts={},fixed)=>T.apply(mesh,plans,base,faces,{...opt,...opts},fixed);
 return {mesh,plans,faces,opt,base,rim,run,start,throat};
}
test('Anschluss mit schmaler Mündung und stark verbreiterter Sacktasche',()=>{
 for(const rotate of [true,false]){
  const {mesh,run,rim}=fixture('pit',rotate,rotate?3:1);
  const old=mesh.xyz.slice(),result=run(),r=result.stats.depth.throat;
  assert.equal(r.accepted,1,JSON.stringify(r));
  assert.ok(r.maxShift>.35&&r.volume>0);
  assert.equal(r.children,rim.length);
  assert.deepEqual(result.fit.patch.replace,result.faces);
  assert.equal(new Set(result.faces).size,result.faces.length);
  assert.deepEqual(mesh.xyz,old);
 }
});
test('Zweiter Ausgang, enge Bohrung, Regelkörper und eingeschlossenes Fremdteil',()=>{
 for(const name of ['through','tiny','bore','foreign']){
  const {base,run}=fixture(name);
  assert.equal(run().fit.patch,base.fit.patch,name);
 }
});
test('Geschützte Wand, unbekannte Farben und Verschiebungsgrenzen verhindern einen Ersatz',()=>{
 const {run,base,opt,rim,start}=fixture();
 const current=opt.current.slice(),original=opt.original.slice();
 current[start]=4;original[start]=4;
 for(const opts of [{current},{original},{lockedVertices:rim},{maxMove:.09},{deepStrength:.1},{deepStrength:0}])
  assert.equal(run(opts).fit.patch,base.fit.patch);
 assert.equal(run({},new Set([start])).fit.patch,base.fit.patch);
});
test('Bereits angehobener Rand bleibt bitgleich und Face-IDs bleiben eindeutig',()=>{
 const {mesh,base,run,rim}=fixture();
 const id=rim[0],p=S.point(mesh,id);p[2]=Math.fround(p[2]+.001);
 base.fit.vertices=Uint32Array.of(id);base.fit.positions=Float32Array.from(p);
 base.faces=mesh.inc.slice(mesh.offsets[id],mesh.offsets[id+1]).sort();
 const out=run();
 assert.equal(out.stats.depth.throat.accepted,1);
 assert.equal(out.fit.positions,base.fit.positions);
 assert.equal(out.faces.length,new Set(out.faces).size);
 assert.ok(base.faces.every(f=>out.faces.includes(f)));
 const q=out.fit.patch.positions;
 assert.ok(q.some((x,i)=>i%3===0&&p.every((y,j)=>y===q[i+j])));
});
test('Kein Ersatz bei fehlenden Seitenflächen oder verbrauchtem Suchbudget',()=>{
 const {mesh,faces,plans,run,base,start}=fixture();
 assert.deepEqual(T.find(mesh,new Set(faces),{left:0}),[]);
 plans[0].joints[0].region.delete(start);
 assert.equal(run().fit.patch,base.fit.patch);
});
test('Zwei freie Mündungen bleiben unabhängig, ein gegenüberliegender Körper sperrt die Reparatur',()=>{
 const {mesh,plans,opt,base}=fixture();
 for(const facing of [false,true]){
  const xyz=new Float32Array(mesh.xyz.length*2),idx=new Uint32Array(mesh.idx.length*2);
  xyz.set(mesh.xyz);idx.set(mesh.idx);
  for(let i=0;i<mesh.xyz.length;i+=3){
   const [x,y,z]=mesh.xyz.subarray(i,i+3);
   xyz.set(facing?[x,-y,.5-z]:[x+1.5,y,z],i+mesh.xyz.length);
  }
  idx.set(mesh.idx.map(i=>i+mesh.xyz.length/3),mesh.idx.length);
  const g=build({xyz,idx}),faces=Uint32Array.from({length:g.faces},(_,i)=>i);
  plans[0].joints[0].region=new Set(faces);
  const result=T.apply(g,plans,base,faces,{...opt,current:faces.map(()=>2),original:faces.map(()=>5)});
  assert.equal(result.stats.depth.throat.accepted,facing?0:2,JSON.stringify(result.stats.depth.throat));
 }
});
test('Durchlass oder Bohrung neben einer Tasche bleibt vollständig erhalten',()=>{
 const {mesh,plans,opt,base}=fixture();
 for(const kind of ['tiny','through','bore']){
  const neighbor=fixture(kind).mesh;
  const xyz=Float32Array.from([...mesh.xyz,...neighbor.xyz.map((x,i)=>i%3?x:x+1.21)]);
  const idx=Uint32Array.from([...mesh.idx,...neighbor.idx.map(i=>i+mesh.xyz.length/3)]);
  const g=build({xyz,idx}),faces=Uint32Array.from({length:g.faces},(_,i)=>i);
  plans[0].joints[0].region=new Set(faces);
  const out=T.apply(g,plans,base,faces,{...opt,current:faces.map(()=>2),original:faces.map(()=>5)});
  assert.equal(out.stats.depth.throat.accepted,1,kind);
  assert.ok(out.fit.patch.replace.every(i=>i<mesh.faces));
  assert.ok(out.fit.patch.parents.every(i=>i<mesh.faces));
 }
});
test('Mehrdeutige Zuordnung bereits geänderter Faces stoppt den Zusatzschritt',()=>{
 const {base,run}=fixture();
 base.faces=Uint32Array.of(0,0);
 const out=run();
 assert.equal(out.fit.patch,base.fit.patch);
 assert.equal(out.stats.depth.throat.reasons.duplicateInput,1);
});
