/* One-sided fairing of small dents. The rolling ball only limits the
   height. It is never used to bridge mesh boundaries or join shells. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const {point,tri,add,dot,cross,unit,norm,quant}=S;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);

// Require a single closed fan. Walk in edge order, not by distance.
function ring(g,v,n){
 const fs=fan(g,v),q=[];
 if(fs.length<4||fs.length>13)return;
 let f=fs[0];
 for(let i=0;i<fs.length;i++){
  if(f<0||!g.areas[f]||dot(normal(g,f),n)<.42)return;
  const t=tri(g,f),k=t.indexOf(v);
  if(k<0)return;
  q.push(t[(k+1)%3]);
  f=g.neighbors[3*f+k];
  if((f===fs[0])!==(i===fs.length-1))return;
 }
 if(new Set(q).size===q.length)return q.reverse();
}
function chart(g,v,small=false){
 const fs=fan(g,v);
 if(fs.length<4||fs.length>11)return;
 let n=[0,0,0];
 for(const f of fs)n=add(n,normal(g,f));
 if(!(norm(n)>.58*fs.length))return;
 n=unit(n);
 const inner=ring(g,v,n);
 if(!inner)return;
 const origin=point(g,v),q=inner.map(a=>sub(point(g,a),origin));
 const pitch=quant(q.map(norm)),h=q.map(p=>dot(p,n));
 if(!(pitch>0)||quant(h,.5)<.055*pitch||quant(h,.75)<.115*pitch)return;
 const u=unit(cross(n,Math.abs(n[0])<.7?[1,0,0]:[0,1,0])),w=cross(n,u);
 const verts=[v,...inner],ids=new Map(verts.map((a,i)=>[a,i])),links=[];
 const count=small?1:verts.length;
 // Core, then two stationary rings. The first fixed ring contributes
 // Laplacian rows, so the outside slope enters the solution.
 let size=count;
 for(let i=0;i<size;i++){
  if(i===count-1&&verts.length>42)return;
  const r=i?ring(g,verts[i],n):inner;
  if(!r){if(!small||fan(g,verts[i]).length>13)return;links.push(null);continue;}
  links.push(r.map(a=>{
   if(!ids.has(a)){ids.set(a,verts.length);verts.push(a);}
   return ids.get(a);
  }));
  if(i===count-1)size=verts.length;
 }
 if(verts.length>82)return;
 const p=verts.map(a=>{
  const t=sub(point(g,a),origin);
  return [dot(t,u)/pitch,dot(t,w)/pitch,dot(t,n)/pitch];
 });
 let usable=0;
 for(let i=0;i<links.length;i++){
  const r=links[i];
  if(!r)continue;
  let turn=0;
  for(let j=0;j<r.length;j++){
   const a=sub(p[r[j]],p[i]),b=sub(p[r[(j+1)%r.length]],p[i]);
   const det=a[0]*b[1]-a[1]*b[0],s=a[0]*a[0]+a[1]*a[1];
   if(det<.004||s<.01||s>12){turn=0;break;}
   turn+=Math.atan2(det,a[0]*b[0]+a[1]*b[1]);
  }
  if(Math.abs(turn-2*Math.PI)>1e-5){
   if(!small||!i)return;
   links[i]=null;
  }else usable++;
 }
 if(usable<4)return;
 return {p,n,pitch,verts,count,links};
}
// Discrete non-flat morphological closing on the chart, in units of
// the local pitch. Use the same sphere footprint in both operations.
function closing(p,count,radius){
 const k=(a,b)=>{
  const d=(a[0]-b[0])**2+(a[1]-b[1])**2;
  return d<radius*radius?Math.sqrt(radius*radius-d)-radius:-Infinity;
 };
 const top=new Float64Array(count).fill(Infinity);
 for(const a of p){
  let z=-Infinity;
  for(const b of p)z=Math.max(z,b[2]+k(a,b));
  for(let i=0;i<count;i++)top[i]=Math.min(top[i],z-k(a,p[i]));
 }
 return top;
}
// Minimize the area-weighted squared discrete Laplacian. Small local
// normal equations only. Clamp every Gauss-Seidel step to its interval.
function solve(d,cap){
 const {p,links,count}=d,m=count+1,Q=new Float64Array(count*m);
 for(let i=0;i<links.length;i++){
  const r=links[i],a=p[i],row=new Float64Array(m);
  if(!r)continue;
  let area=0;
  for(let j=0;j<r.length;j++){
   const l=r[j],b=p[l];
   let weight=0;
   for(const k of [r[(j+r.length-1)%r.length],r[(j+1)%r.length]]){
    const c=p[k],x=a[0]-c[0],y=a[1]-c[1],u=b[0]-c[0],v=b[1]-c[1];
    const det=Math.abs(x*v-y*u);
    area+=det;
    weight+=(x*u+y*v)/det;
   }
   weight=Math.max(0,weight);
   if(l<count)row[l]+=weight;
   if(i<count)row[i]-=weight;
   row[count]+=weight*(b[2]-a[2]);
  }
  if(!(area>0))return;
  for(let j=0;j<count;j++)if(row[j])for(let l=0;l<m;l++)Q[j*m+l]+=row[j]*row[l]/area;
 }
 const x=new Float64Array(count);
 for(let step=0;step<40;step++){
  let peak=0;
  for(let i=0;i<count;i++){
   const a=i*m;
   if(!(Q[a+i]>0))return;
   let t=Q[a+count];
   for(let j=0;j<count;j++)if(j!==i)t+=Q[a+j]*x[j];
   const q=Math.max(0,Math.min(cap[i],-t/Q[a+i]));
   peak=Math.max(peak,Math.abs(q-x[i]));x[i]=q;
  }
  if(peak<1e-5)return x;
 }
}
// A regular concavity can support a rolling ball too. Require a
// measurable local defect relative to the surrounding quadratic sheet.
function irregular({p,links},rise){
 const rows=new Set();
 for(const r of links)if(r)for(const i of r)if(i)rows.add(i);
 if(rows.size<8)return false;
 const a=new Float64Array(36),b=new Float64Array(6);
 for(const i of rows){
  const [x,y,z]=p[i],q=[1,x,y,x*x,x*y,y*y],weight=1/(1+x*x+y*y);
  for(let j=0;j<6;j++){
   b[j]+=weight*z*q[j];
   for(let k=0;k<=j;k++)a[6*j+k]+=weight*q[k]*q[j];
  }
 }
 const fit=S.solve(a,b);
 if(!fit||fit[0]<.055)return false;
 // A blind slot or a junction can look like a bowl at the seed.
 // Trace low paths into the second ring after compensating for tilt.
 const low=([x,y,z])=>z-x*fit[1]-y*fit[2]<.30*rise;
 const rim=new Set(links[0]);
 for(const i of rim)if(low(p[i])){
  if(!links[i]||links[i].some(j=>j!==0&&!rim.has(j)&&low(p[j])))return false;
 }
 // A long straight groove or crease has essentially zero normal
 // variation along its axis. It is not an enclosed depression.
 const ring=links[0],slopes=[],gradient=[];
 let mx=0,my=0;
 for(let i=0;i<ring.length;i++){
  const [x,y,z]=p[ring[i]],[u,v,h]=p[ring[(i+1)%ring.length]];
  const det=x*v-y*u,gx=(z*v-y*h)/det,gy=(x*h-u*z)/det;
  gradient.push([gx,gy]);mx+=gx;my+=gy;
  slopes.push(z/Math.hypot(x,y));
 }
 // A machined conical seat also has varying gradients, but an
 // approximately constant slope in all radial directions.
 if(Math.max(...slopes)-Math.min(...slopes)<.12*Math.max(...slopes))return false;
 mx/=ring.length;my/=ring.length;
 let xx=0,xy=0,yy=0;
 for(const [x,y] of gradient){
  xx+=(x-mx)**2;xy+=(x-mx)*(y-my);yy+=(y-my)**2;
 }
 return xx*yy-xy*xy>.055*(xx+yy)**2;
}
function propose(g,v,opt,small=false){
 const d=chart(g,v,small);if(!d)return;
 const {verts,count,links,p,pitch,n}=d;
 const top=closing(p,count,3.8);
 if(top[0]<.08||!irregular(d,top[0]))return;
 const cap=top.map((z,i)=>Math.min(.62,opt.maxMove/pitch,z-p[i][2]));
 const x=solve(d,cap);
 if(!x||x[0]<.08)return;
 const core=new Map(),fixed=new Set();
 for(let i=0;i<count;i++){
  if(x[i]<.025)continue;
  const a=verts[i];
  core.set(a,x[i]*pitch);
  for(const f of fan(g,a))fixed.add(f);
 }
 return {core,n,pitch,faces:fixed,verts:verts.slice(0,links.length)};
}
function prepare(g,order,opt,progress=()=>{}){
 const faces=new Set(),sites=[],used=new Set();
 let examined=0,limited=false;
 for(const v of order){
  if(!(examined%2048))progress(examined/order.length,'Lokale Rundungen mit einer Kugel prüfen');
  if(examined>=160000){limited=true;break;}
  examined++;
  if(used.has(v))continue;
  const d=propose(g,v,opt);
  if(!d)continue;
  const collar=new Set();
  for(const a of d.verts)for(const h of fan(g,a))collar.add(h);
  if(sites.length>=2800||faces.size+collar.size>140000){limited=true;break;}
  for(const f of collar)faces.add(f);
  for(const a of d.core.keys())used.add(a);
  sites.push({v,collar:Uint32Array.from(collar)});
 }
 return {sites,faces,examined,limited};
}
// A height chart says nothing about the space on either side. Require
// real material behind the patch, free outward paths and no prior repair
// in the swept region. Every earlier change remains immutable.
function safe(g,d,collar,state){
 const {prior,stationary,pos,opt,locks,previous,budget,held}=state;
 const original=state.source?f=>state.source[f]:f=>f;
 const {n,core,faces}=d,first=pos.get(original(collar.values().next().value));
 if(first===undefined||opt.current[first]>0xffffff||opt.original[first]>0xffffff)return 'color';
 for(const f of collar){
  const i=pos.get(original(f));
  if(i===undefined||opt.current[i]!==opt.current[first]||opt.original[i]!==opt.original[first])return 'color';
  if(prior?.has(f)||held.has(original(f)))return 'prior';
 }
 for(const f of faces)if(stationary?.has(original(f)))return 'support';
 const points=[];
 for(const a of core.keys()){
  if(!state.source&&locks.has(a))return 'locked';
  const p=point(g,a);
  if(!Spatial.clearRay(g,p,n,new Set(fan(g,a)),budget)||
     previous&&!Spatial.clearRay(previous,p,n,null,budget))return 'occluded';
  // Include rounding perpendicular to n, even far from the origin.
  const extent=core.get(a)*4.01;
  points.push(p.map(x=>x-extent),p.map(x=>x+extent));
 }
 for(const f of faces)points.push(...Spatial.points(g,f));
 let clear=true;
 if(previous&&(!Spatial.queryGroup(previous,Basin.bounds(points),()=>{clear=false;return false;},budget)||!clear))return 'previous';
 const wall=new Set();
 if(!Foot.verifyBackedDisk(g,Array.from(faces),collar,n,{rays:budget,walk:6000},wall)||
    [...wall].some(f=>prior?.has(f)||held.has(original(f))))return 'back';
 for(const f of wall)held.add(original(f));
 for(const f of collar)held.add(original(f));
}
// On a reconstructed shoulder only the centre is variable. All slopes
// are measured on the actual resulting surface, including earlier moves.
function* shoulderSites(g,local,zones,locks,report,budget,opt){
 const {mesh,source,map}=local,seen=new Set();
 for(const {region,o,r,dir} of zones){
  const center=add(o,dir,3*r);
  for(const f of region)for(const id of tri(g,f)){
   if(!map.has(id)||locks.has(id)||seen.has(id))continue;
   if(budget.left<=0){report.limited=true;return;}
   const v=map.get(id),fs=fan(mesh,v),p=point(mesh,v);
   const t=dot(sub(p,o),dir)/r;
   if(t<.35||t>5.55||fs.length!==fan(g,id).length||fs.some(h=>!region.has(source[h])))continue;
   seen.add(id);
   const d=propose(mesh,v,opt,true);
   if(!d)continue;
   const collar=new Set();
   for(const a of d.verts)for(const h of fan(mesh,a))collar.add(h);
   if([...collar].some(h=>!region.has(source[h])))continue;
   // The entire clearance hull must lie inside the indexed neighbourhood.
   const margin=4.01*d.core.get(v);
   if(d.verts.some(a=>norm(sub(point(mesh,a),center))+margin>5.95*r))continue;
   yield {v,d,collar};
  }
 }
}
function batch(g,sites,state,local){
 const {budget,opt,report}=state;
 const moves=new Map(),limits=new Map();
 const stats={wallBlocked:0,foldBlocked:0,reducedSteps:0};
 for(const {v,collar,d:prepared} of sites){
  if(budget.left<=0||moves.size>=1500){report.limited=true;break;}
  const d=prepared||propose(g,v,opt);
  if(!d)continue;
  const why=safe(g,d,collar,state);
  if(why){report.reasons[why]=(report.reasons[why]||0)+1;continue;}
  for(const [a,limit] of d.core){
   const p=point(g,a),step=limit*opt.deepStrength;
   // Quantization may overshoot the obstacle. Round inward or abstain.
   for(const factor of [1,.999,.99,.95]){
    const target=add(p,d.n,step*factor).map(Math.fround),delta=sub(target,p);
    if(norm(delta)>step||dot(delta,d.n)<.9*step)continue;
    moves.set(a,target);limits.set(a,{step,n:d.n,seed:v});break;
   }
  }
 }
 if(budget.left<=0)report.limited=true;
 try{
  if(moves.size)Fit.guardLift(g,moves,stats,{strictWall:true,sharedBudget:budget});
 }catch(e){
  if(!/Prüfbudget|Kein stabiler überlappungsfreier Vorschlag/.test(e.message))throw e;
  report.limited=true;return;
 }
 if(!moves.size)return;
 const accepted=new Set();
 let max=0;
 for(const [a,t] of moves){
  const displacement=sub(t,point(g,a)),l=norm(displacement),q=limits.get(a);
  if(!(dot(displacement,q.n)>0&&l<=q.step&&l<=opt.maxMove)){
   // Removing one vertex now would invalidate the joint collision test.
   report.reasons.quantization=(report.reasons.quantization||0)+moves.size;
   report.limited=true;return;
  }
  accepted.add(q.seed);max=Math.max(max,l);
 }
 for(const [a,t] of moves){
  const id=local?local.lookup[a]:a;
  for(const f of fan(g,a))state.active.add(local?local.source[f]:f);
  state.positions.set(id,t);state.locks.add(id);state.added.push(id);
 }
 report.raised+=moves.size;report.sites+=accepted.size;
 if(local)report.shoulder=moves.size;
 report.maxShift=Math.max(report.maxShift,max);
}
function apply(g,scan,base,faces,opt,stationary,plans=[],supports){
 if(!(opt.deepStrength>0&&opt.deepStrength<=1))return base;
 const zones=base.fit.patch&&base.fit.stats.depth?.solid?.length===plans.length?plans.flatMap(p=>p.joints||[]):[];
 if(!scan.sites.length&&!zones.length)return base;
 const pos=new Map(),active=new Set(base.faces),budget={left:14000000,angles:4000000};
 const evidence=new Set(scan.faces);
 for(const z of zones)for(const f of z.region)evidence.add(f);
 for(let i=0;i<faces.length;i++)if(evidence.has(faces[i]))pos.set(faces[i],i);
 const report={examined:scan.examined,candidates:scan.sites.length,limited:scan.limited,raised:0,
  maxShift:0,sites:0,shoulder:0,reasons:{}};
 const locks=new Set(opt.lockedVertices),positions=new Map(),added=[];
 base.fit.vertices.forEach((v,i)=>{locks.add(v);positions.set(v,base.fit.positions.subarray(i*3,i*3+3));});
 const state={active,stationary,pos,opt,locks,budget,held:new Set(),positions,added,report};
 if(scan.sites.length)batch(g,scan.sites,{...state,prior:active,previous:Basin.previousGeometry(g,base)});
 if(zones.length&&budget.left>0){
  const Joint=root.SurfaceJoint214||(typeof require==='function'&&require('./surface-joint-v214.js'));
  const local=Joint.localMesh(g,merge(base,state),zones);
  if(!local)report.limited=true;
  else{
   const sites=shoulderSites(g,local,zones,locks,report,budget,opt);
   batch(local.mesh,sites,{...state,source:local.source},local);
  }
 }
 if(supports)for(const f of state.held)if(f>=0)supports.add(f);
 const current={...base.stats,...base.fit.stats,limited:base.stats.limited||report.limited,
  depth:{...base.fit.stats.depth,fair:report}};
 const out=merge(base,state);
 current.maxDisplacement=Math.max(current.maxDisplacement||0,report.maxShift);
 current.acceptedVertices=out.fit.vertices.length;
 return {...out,stats:current,fit:{...out.fit,stats:current}};
}
function merge(base,{active,positions,added}){
 if(!added.length)return base;
 const vertices=Uint32Array.from(positions.keys()).sort(),stream=new Float32Array(3*vertices.length);
 vertices.forEach((v,i)=>stream.set(positions.get(v),3*i));
 const featureVertices=Uint32Array.from(new Set([...(base.fit.featureVertices||[]),...added]));
 return {...base,faces:Uint32Array.from(active).sort(),fit:{...base.fit,vertices,positions:stream,featureVertices}};
}
const api={prepare,apply,propose,closing};root.SurfaceFair214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
