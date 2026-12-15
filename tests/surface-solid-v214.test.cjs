'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {build}=require('../surface-analysis-v214');
const Solid=require('../surface-solid-v214');
const options={deepStrength:1,maxMove:1,solid:true,contour:true};
// A measured oval track, four winding tunnels with two surface mouths
// each. No model-specific coordinates or colour cues enter the search.
function fixture({foreign=false,missing=false,count=4,channel,deepStrength=1,tip=0}={}){
 const xyz=[],idx=[],N=56,M=81;
 function vertex(i,j,r=1){
  const a=2*Math.PI*j/N;
  xyz.push(r*Math.cos(a),r*.94*Math.sin(a),.093*(i-40));
  return xyz.length/3-1;
 }
 const tunnels=[[27,35,3],[28,38,12],[30,37,29],[26,33,45]].slice(0,count);
 function quad(a,b,c,d){idx.push(a,b,d,b,c,d);}
 function rim(i,j){
  const a=i*N+j,b=i*N+(j+1)%N;
  return [a,b,b+N,a+N];
 }
 for(let i=0;i<M;i++)for(let j=0;j<N;j++){
  const damaged=count===4&&i===32&&[6,9,16,19,23,26,34,38,42,49].includes(j);
  const v=vertex(i,j,damaged ? .79 : 1);
  if(tip&&i===19)xyz[3*v+2]=-1.991;
  if(tip&&i===40)xyz[3*v+2]=-.02;
 }
 for(let i=0;i<M-1;i++)for(let j=0;j<N;j++){
  if(tunnels.some(([a,b,k])=>j===k&&(a===i||b===i)))continue;
  if(missing&&i===32&&j===5)continue;
  // The cut at -1.992 grazes the end of a fold attached at -1.991.
  if(tip&&i===19&&j===0){
   const [a,b,c,d]=rim(i,j),v=xyz.length/3;
   xyz.push(1.012,.03,-1.992-tip);
   idx.push(a,b,v,b,d,v,d,a,v,b,c,d);
   continue;
  }
  quad(...rim(i,j));
 }
 for(const [a,b,j] of tunnels){
  const ring=(i,r)=>[vertex(i,j,r),vertex(i,j+1,r),vertex(i+1,j+1,r),vertex(i+1,j,r)];
  const reverse=r=>[r[3],r[2],r[1],r[0]];
  const rows=[rim(a,j),ring(a+.25,.79),[vertex(a+1.4,j,.69),vertex(a+1.4,j+1,.69),vertex(a+1.4,j+1,.81),vertex(a+1.4,j,.81)],
   [vertex(b-.4,j,.69),vertex(b-.4,j+1,.69),vertex(b-.4,j+1,.81),vertex(b-.4,j,.81)],reverse(ring(b-.25,.79)),reverse(rim(b,j))];
  for(let i=1;i<rows.length;i++)for(let k=0;k<4;k++){
   const p=rows[i-1],q=rows[i],l=(k+1)%4;
   quad(p[k],p[l],q[l],q[k]);
  }
 }
 const ordinary=idx.length/3;
 if(channel!==undefined){
  const first=xyz.length/3;
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){
   const k=vertex(i,j,.12);
   xyz[3*k]+=channel;
   if(i+1===M)continue;
   const a=first+i*N+j,b=first+i*N+(j+1)%N;
   quad(a,a+N,b+N,b);
  }
 }
 if(foreign){
  const a=xyz.length/3;xyz.push(0,0,0,.01,0,0,0,.01,0,0,0,.01);
  idx.push(a,a+2,a+1,a,a+1,a+3,a+1,a+2,a+3,a+2,a,a+3);
 }
 const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const cuts=[-1.812,tip?0:.033,1.832].map(h=>({h,r:1,cx:0,cy:0,faces:[idx.findIndex((v,i)=>i%3===0&&v===40*N)/3]}));
 const model={cuts,r:1,F:{n:[0,0,1],u:[1,0,0],v:[0,1,0],origin:[0,0,0]}};
 const scan=Solid.prepare(g,[{model}],{...options,deepStrength});
 return {g,scan,ordinary};
}
test('Closed outside sleeve preserves the oriented mesh seam and both colour streams',()=>{
 const {g,scan}=fixture();
 assert.equal(scan.plans.length,1,JSON.stringify(scan.reasons));
 const p=scan.plans[0];
 assert.equal(p.handles,4);
 assert.equal(p.euler,8);
 assert.ok(p.volume>0&&p.maxGauge<.04);
 const ids=[...scan.faces],pos=new Map(ids.map((f,i)=>[f,i]));
 const opt={...options,current:new Uint32Array(ids.length).fill(17),original:new Uint32Array(ids.length).fill(8)};
 scan.extra=[];
 const i=pos.get(p.patch.replace[0]);
 for(const k of ['current','original']){
  const value=opt[k][i];opt[k][i]=0xffffffff;
  assert.equal(Solid.reserve(g,scan,opt,pos,new Set()).length,0);
  opt[k][i]=value;
 }
 assert.equal(Solid.reserve(g,scan,opt,pos,new Set([g.idx[p.patch.replace[0]*3]])).length,0);
 const accepted=Solid.reserve(g,scan,opt,pos,new Set());
 assert.equal(accepted.length,1);
 const base={faces:new Uint32Array(),fit:{stats:{depth:{}},vertices:new Uint32Array(),positions:new Float32Array()}};
 const out=Solid.combine(g,base,accepted);
 assert.deepEqual(out.faces,p.patch.replace);
 assert.ok(out.fit.patch.parents.every(f=>p.patch.replace.includes(f)));
 assert.equal(Solid.combine(g,out,accepted),out);
});
test('Reject a single through hole, open seam, intact shaft or enclosed foreign component',()=>{
 for(const args of [{count:1},{count:0},{missing:true},{foreign:true},{channel:0}]){
  const {scan}=fixture(args);
  assert.equal(scan.plans.length,0,JSON.stringify(args));
 }
});
test('A grazing cut permits one independent measurement, never a solid on an intact tube',t=>{
 const sections=require('../surface-sections-v214');
 const spy=t.mock.method(sections,'track');
 const small=fixture({count:0,tip:.00001});
 assert.equal(small.scan.plans.length,0);
 assert.equal(spy.mock.callCount(),1,JSON.stringify(small.scan.reasons));
 assert.equal(spy.mock.calls[0].arguments[3],768);
 const branch=fixture({count:0,tip:.015});
 assert.equal(branch.scan.plans.length,0);
 assert.equal(spy.mock.callCount(),1);
});
test('The replacement is solid around the entire profile and leaves the adjacent passage alone',()=>{
 for(const deepStrength of [.25,1]){
  const {scan,ordinary}=fixture({channel:1.28,deepStrength});
  assert.equal(scan.plans.length,1,JSON.stringify(scan.reasons));
  const {patch}=scan.plans[0];
  assert.ok(patch.replace.every(f=>f<ordinary)&&patch.parents.every(f=>f<ordinary));
  // Intersect a plane in the damaged area and count independent radial
  // intersections on the actual Float32 replacement, including the back.
  const segments=[],h=-.713;
  for(let i=0;i<patch.positions.length;i+=9){
   const section=[];
   for(let j=0;j<3;j++){
    const a=patch.positions.subarray(i+3*j,i+3*j+3),b=i+3*((j+1)%3);
    if((a[2]<h)===(patch.positions[b+2]<h))continue;
    const t=(h-a[2])/(patch.positions[b+2]-a[2]);
    section.push([0,1].map(k=>a[k]+t*(patch.positions[b+k]-a[k])));
   }
   if(section.length)segments.push(section);
  }
  for(let j=0;j<144;j++){
   const t=(j+.129)*Math.PI/72,x=Math.cos(t),y=Math.sin(t),hits=[];
   for(const [[a,b],[c,d]] of segments){
    const det=x*(d-b)-y*(c-a),s=(a*y-b*x)/det,r=(a*d-b*c)/det;
    if(s>=0&&s<1&&r>0)hits.push(r);
   }
   assert.equal(hits.length,1);
   assert.ok(hits[0]>.82&&hits[0]<1.02);
  }
 }
});
