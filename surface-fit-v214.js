/* V2.14 · indexed local surface fitting, used in the repair Worker and in Node tests. */
(function (root) {
'use strict';
const add = (a,b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const length = a => Math.hypot(...a);
const unit = a => mul(a,1/(length(a)||1));
const clamp = (x,lo,hi) => Math.max(lo,Math.min(x,hi));
const xyz = (mesh,v) => [mesh.xyz[v*3],mesh.xyz[v*3+1],mesh.xyz[v*3+2]];
const triangle = (mesh,f) => [mesh.idx[f*3],mesh.idx[f*3+1],mesh.idx[f*3+2]];
const faceNormal = (a,b,c) => cross(sub(b,a),sub(c,a));
const normalAt = (mesh,f) => faceNormal(...triangle(mesh,f).map(v=>xyz(mesh,v)));
const robustMedian = values => {
 const data=Array.from(values).sort((a,b)=>a-b), mid=data.length>>1;
 return data.length%2 ? data[mid] : (data[mid-1]+data[mid])/2;
};
function axes(n) {
 const u=unit(cross(Math.abs(n[0])<0.7?[1,0,0]:[0,1,0],n));
 return [u,cross(n,u)];
}
function center(points) {
 let s=[0,0,0];
 for(const p of points) s=add(s,p);
 return mul(s,1/points.length);
}
function incidence(mesh) {
 if(mesh.offsets && mesh.inc) return mesh;
 const idx=mesh.idx,n=mesh.xyz.length/3,offsets=new Uint32Array(n+1),inc=new Uint32Array(idx.length);
 for(const v of idx){if(v>=n) throw Error('Ungültiger Punktindex.'); offsets[v+1]++;}
 for(let i=1;i<=n;i++) offsets[i]+=offsets[i-1];
 const cursor=offsets.slice(0,n);
 for(let i=0;i<idx.length;i++) inc[cursor[idx[i]]++]=Math.floor(i/3);
 return {...mesh,offsets,inc};
}
// Reuse Worker adjacency when available. Negative results (boundary, inconsistent,
// nonmanifold) all mean the frontier stays fixed and selection cannot cross.
function otherFace(mesh,f,k) {
 if(mesh.neighbors) return mesh.neighbors[f*3+k];
 const ids=mesh.idx,a=ids[f*3+k],b=ids[f*3+(k+1)%3];
 let other=-1;
 for(let j=mesh.offsets[a];j<mesh.offsets[a+1];j++) {
  const g=mesh.inc[j]; if(g===f) continue;
  const i=g*3;
  for(let l=0;l<3;l++) if(ids[i+l]===b) {
   if(ids[i+(l+1)%3]!==a || other>=0) return -2;
   other=g;
  }
 }
 return other;
}
function makePatch(mesh,faces,selected,options) {
 const points=new Map(),normal=new Map(),neighbors=new Map(),boundary=new Set(),locked=new Set(),outerFaces=new Set();
 const hardCos=Math.cos((options.edgeAngle??65)*Math.PI/180);
 for(const f of faces) {
  const ids=triangle(mesh,f),n=unit(normalAt(mesh,f)); normal.set(f,n);
  for(let k=0;k<3;k++){
   const a=ids[k],b=ids[(k+1)%3],g=otherFace(mesh,f,k);
   if(!points.has(a)) points.set(a,xyz(mesh,a));
   if(!neighbors.has(a)) neighbors.set(a,new Set());
   if(!neighbors.has(b)) neighbors.set(b,new Set());
   neighbors.get(a).add(b); neighbors.get(b).add(a);
   if(g<0 || !selected.has(g)) {boundary.add(a);boundary.add(b);if(g>=0) outerFaces.add(g);}
   if(g<0 || (options.edgeProtection!==false && dot(n,normal.get(g)||unit(normalAt(mesh,g)))<hardCos)){
    locked.add(a);locked.add(b);
   }
  }
 }
 // A pinch vertex can also touch an unselected face without sharing a boundary edge.
 for(const v of points.keys()){
  for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++) if(!selected.has(mesh.inc[j])) {boundary.add(v);break;}
  if(options.locked?.has(v)) locked.add(v);
 }
 // The UI marks complete boundary faces in amber. Lock all three corners of
 // every such face so a visibly fixed triangle also stays byte-identical.
 const ring=new Set(boundary);
 for(const f of faces){
  const tri=triangle(mesh,f);
  if(tri.some(v=>boundary.has(v)))for(const v of tri)ring.add(v);
 }
 let fringe=[...ring];
 const layers=new Map(fringe.map(v=>[v,0]));
 for(let d=1;d<=2;d++) {
  const next=[];
  for(const v of fringe) for(const w of neighbors.get(v)) if(!layers.has(w)) {layers.set(w,d);next.push(w);}
  fringe=next;
 }
 return {faces,points,neighbors,boundary,locked,outerFaces,layers};
}
// Grow support across the exterior side of the selection only. An adjacent shell
// at identical distance in space therefore cannot contribute samples to the fit.
function support(mesh,patch,selected,options) {
 const all=new Set(patch.outerFaces);
 let band=[...all];
 for(let depth=0;depth<3;depth++){
  const next=[];
  for(const f of band) for(let k=0;k<3;k++){
   if(--options.budget.support<0) throw Error('Prüfbudget für Referenzränder erreicht. Kleinere Auswahl wählen.');
   const g=otherFace(mesh,f,k);
   if(g<0 || selected.has(g) || all.has(g)) continue;
   if(options.edgeProtection!==false && dot(unit(normalAt(mesh,f)),unit(normalAt(mesh,g)))<0.42) continue;
   all.add(g);next.push(g);
   if(all.size>60000) throw Error('Referenzrand zu groß. Bitte kleinere Zone wählen.');
  }
  band=next;
 }
 const verts=new Set(patch.boundary);
 let sum=[0,0,0],area=0;
 const samples=[];
 for(const f of all){
  const n=normalAt(mesh,f); sum=add(sum,n);area+=length(n);
  samples.push({normal:unit(n),center:center(triangle(mesh,f).map(v=>xyz(mesh,v)))});
  for(const v of triangle(mesh,f)) verts.add(v);
 }
 return {faces:[...all],points:[...verts].map(v=>xyz(mesh,v)),samples,normal:unit(sum),coherence:length(sum)/(area||1)};
}
function leastSquares(rows,values,weights) {
 const n=rows[0].length,m=Array.from({length:n},()=>new Float64Array(n+1));
 for(let k=0;k<rows.length;k++){
  const row=rows[k],w=weights?weights[k]:1;
  for(let i=0;i<n;i++) {
   const a=w*row[i];
   for(let j=i;j<n;j++) m[i][j]+=a*row[j];
   m[i][n]+=a*values[k];
  }
 }
 for(let i=1;i<n;i++) for(let j=0;j<i;j++) m[i][j]=m[j][i];
 for(let i=0;i<n;i++){
  let p=i;for(let j=i+1;j<n;j++) if(Math.abs(m[j][i])>Math.abs(m[p][i])) p=j;
  if(Math.abs(m[p][i])<1e-8*rows.length) return null;
  [m[p],m[i]]=[m[i],m[p]];
  const h=m[i][i];for(let j=i;j<=n;j++) m[i][j]/=h;
  for(let k=0;k<n;k++) if(k!==i) {
   const factor=m[k][i];for(let j=i;j<=n;j++) m[k][j]-=factor*m[i][j];
  }
 }
 return m.map(row=>row[n]);
}
const valueAt=(coeff,row)=>row.reduce((s,v,i)=>s+coeff[i]*v,0);
function regress(rows,z) {
 let coeff,weights,median;
 for(let pass=0;pass<4;pass++){
  coeff=leastSquares(rows,z,weights); if(!coeff) return null;
  const errors=z.map((v,i)=>Math.abs(v-valueAt(coeff,rows[i])));
  median=robustMedian(errors);
  const cutoff=Math.max(0.00002,median*3.5);
  weights=errors.map(r=>1/(1+(r/cutoff)**2)**2);
 }
 return {coeff,median};
}
function chart(ref,options) {
 if(ref.points.length<12 || ref.coherence<(options.formProtection===false?0.34:0.55)) return null;
 const ps=sampleLimit(ref.points,4096);
 const n=ref.normal,[u,v]=axes(n),origin=center(ps);
 let span=0;
 for(const p of ps) span=Math.max(span,length(sub(p,origin)));
 if(!(span>0)) return null;
 const coords=p=>{const d=mul(sub(p,origin),1/span);return [dot(d,u),dot(d,v),dot(d,n)];};
 const basis=(x,y)=>[1,x,y,x*x,x*y,y*y];
 const rows=[],z=[],sectors=new Set();
 for(const p of ps) {
  const [x,y,h]=coords(p); rows.push(basis(x,y));z.push(h);
  sectors.add(Math.floor((Math.atan2(y,x)+Math.PI)*8/(2*Math.PI))%8);
 }
 if(sectors.size<6) return null;
 let fit=regress(rows,z);
 if(!fit || fit.median> (options.formProtection===false?0.055:0.034)) return null;
 const c=fit.coeff,tr=c[3]+c[5],d=Math.hypot(c[3]-c[5],c[4]);
 const k=[tr+d,tr-d].sort((a,b)=>Math.abs(b)-Math.abs(a));
 let shape='Freiformfläche';
 if(Math.abs(k[0])<0.045) shape='Ebene';
 else if(Math.abs(k[1])<Math.abs(k[0])*0.15) shape='einfach gekrümmte Fläche';
 else if(k[0]*k[1]>0) shape=Math.abs(k[1]/k[0])>0.85?'kugelähnliche Fläche':(k[0]<0?'konvexe Fläche':'konkave Fläche');
 else shape='Sattelfläche';
 const margin=options.formProtection===false?0.02:0.008;
 return {shape,error:fit.median*span,noise:Math.max(fit.median*2.7*span,span*0.00004),
  project(p){const [x,y,h]=coords(p);
   if(x*x+y*y>1+margin) return null;
   return {d:(valueAt(c,basis(x,y))-h)*span,dir:n};
  }};
}
// Jacobi rotation of a 3×3 symmetric covariance. Columns of the accumulating
// rotation are principal directions; a circular cross section has two equal axes.
function principal(vectors) {
 const o=center(vectors),a=[[0,0,0],[0,0,0],[0,0,0]],axes=[[1,0,0],[0,1,0],[0,0,1]];
 for(const p of vectors){
  const d=sub(p,o);
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) a[i][j]+=d[i]*d[j];
 }
 for(let step=0;step<24;step++){
  let r=0,s=1;
  for(const [i,j] of [[0,2],[1,2]]) if(Math.abs(a[i][j])>Math.abs(a[r][s])){r=i;s=j;}
  if(Math.abs(a[r][s])<=1e-14*Math.max(1,a[0][0]+a[1][1]+a[2][2]))break;
  const t=0.5*Math.atan2(2*a[r][s],a[s][s]-a[r][r]),c=Math.cos(t),h=Math.sin(t);
  const x=a[r][r],y=a[s][s],z=a[r][s];
  for(let k=0;k<3;k++){
   if(k!==r && k!==s){
    const ar=a[k][r],as=a[k][s];
    a[k][r]=a[r][k]=c*ar-h*as;a[k][s]=a[s][k]=h*ar+c*as;
   }
   const vr=axes[k][r],vs=axes[k][s];
   axes[k][r]=c*vr-h*vs;axes[k][s]=h*vr+c*vs;
  }
  a[r][r]=c*c*x+h*h*y-2*c*h*z;a[s][s]=h*h*x+c*c*y+2*c*h*z;a[r][s]=a[s][r]=0;
 }
 return [0,1,2].sort((i,j)=>a[j][j]-a[i][i]).map(i=>({axis:axes.map(row=>row[i]),value:a[i][i]}));
}
const sampleLimit=(a,n)=>a.length<=n?a:a.filter((_,i)=>i%Math.ceil(a.length/n)===0);
function fitSurface(ref,options) {
 const base=chart(ref,options);
 if(ref.samples.length<12 || ref.points.length<12)return base;
 const ps=sampleLimit(ref.points,3200),samples=sampleLimit(ref.samples,2000),o=center(ps);
 let scale=0;for(const p of ps)scale=Math.max(scale,length(sub(p,o)));
 if(!scale)return null;
 const normalized=ps.map(p=>mul(sub(p,o),1/scale));
 let best=base;
 function consider(shape,raw) {
  const signs=samples.map(s=>{const target=raw(s.center);return target?dot(target.dir,s.normal):0;});
  const align=robustMedian(signs);
  if(Math.abs(align)<0.96 || signs.filter(x=>x*Math.sign(align)>.8).length<signs.length*.86)return;
  const errors=ps.map(p=>Math.abs(raw(p)?.d??Infinity)).sort((a,b)=>a-b);
  const error=errors[errors.length>>1];
  if(errors[Math.floor(errors.length*.85)]>scale*.018 || (best && error>Math.max(1e-7*scale,best.error*.72)))return;
  best={shape,error,noise:Math.max(error*2.7,scale*.00004),
   project(p){const q=raw(p);return q&&{d:q.d*Math.sign(align),dir:mul(q.dir,Math.sign(align))};}};
 }
 const cov=principal(samples.map(s=>s.normal));
 if(cov[0].value<1e-6*samples.length) return base;
 // Sphere fitted in linearized coordinates, then evaluated by radial residual.
 const sph=regress(normalized.map(([x,y,z])=>[1,2*x,2*y,2*z]),normalized.map(p=>dot(p,p)));
 if(sph){
  const c=sph.coeff.slice(1),r=Math.sqrt(sph.coeff[0]+dot(c,c))*scale,origin=add(o,mul(c,scale));
  if(r>0 && r<scale*15)consider('Kugelfläche',p=>{
   const d=sub(p,origin),l=length(d);return l>r*.12?{d:r-l,dir:mul(d,1/l)}:null;
  });
 }
 // On a cylinder/cone, changes of unit normals span a plane perpendicular to
 // its axis. Require two independently observed normal directions.
 if(cov[1].value>cov[0].value*0.004 && cov[2].value<cov[1].value*.12){
  const axis=cov[2].axis,[u,v]=axes(axis),coords=normalized.map(p=>[dot(p,u),dot(p,v),dot(p,axis)]),b=coords.map(([x,y])=>x*x+y*y);
  for(const conical of [false,true]){
   const rows=coords.map(([x,y,t])=>conical?[1,2*x,2*y,t,t*t]:[1,2*x,2*y]);
   const model=regress(rows,b);if(!model)continue;
   const [c,cx,cy,a=0,b2=0]=model.coeff;
   const radius=t=>Math.sqrt(c+cx*cx+cy*cy+a*t+b2*t*t);
   const r0=radius(0);
   if(!(r0>.02 && r0<15))continue;
   // For a cone r(t)^2 is the square of a linear function.
   if(conical && (!(Math.abs(a)>.015*r0) || Math.abs(b2-(a/(2*r0))**2)>0.003))continue;
   consider(conical?'Konische Fläche':'Zylinder',p=>{
    const d=mul(sub(p,o),1/scale),t=dot(d,axis),x=dot(d,u)-cx,y=dot(d,v)-cy,l=Math.hypot(x,y),r=radius(t);
    if(!(l>r*.12) || !Number.isFinite(r))return null;
    return {d:(r-l)*scale,dir:mul(add(mul(u,x),mul(v,y)),1/l)};
   });
  }
 }
 return best;
}

// Sample the indexed surface along eight diameters. Hermite profiles use two
// radii to predict a central height and a third as a positional holdout. A
// second height at a probe disqualifies that point as a reference.
function shoulderProfiles(mesh,faces,chart,normals,normal,u,vaxis,budget,stretch){
 function sameFan(faceIds){
  const [first,...rest]=faceIds;
  return triangle(mesh,first).some(v=>rest.every(f=>mesh.idx[3*f]===v||mesh.idx[3*f+1]===v||mesh.idx[3*f+2]===v));
 }
 const angles=Array.from({length:16},(_,i)=>Math.PI*(i+.37)/8);
 if(budget.profiles<=0)return null;
 const samples=[.53,.91,.72].map(radius=>angles.map(t=>{
  const r=stretch?radius/Math.hypot(Math.cos(t-stretch.angle)/stretch.ratio,Math.sin(t-stretch.angle)):radius;
  return {x:r*Math.cos(t),y:r*Math.sin(t)};
 }));
 for(const f of faces){
  const ids=triangle(mesh,f),[a,b,c]=ids.map(v=>chart.get(v));
  if(!a||!b||!c)continue;
  const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,den=dx*ey-dy*ex;
  if(Math.abs(den)<1e-10)continue;
  const minx=Math.min(a.x,b.x,c.x),maxx=Math.max(a.x,b.x,c.x),miny=Math.min(a.y,b.y,c.y),maxy=Math.max(a.y,b.y,c.y);
  for(const band of samples)for(const probe of band){
   if(--budget.profiles<0)return null;
   if(probe.invalid||probe.x<minx||probe.x>maxx||probe.y<miny||probe.y>maxy)continue;
   const x=probe.x-a.x,y=probe.y-a.y,b0=(x*ey-y*ex)/den,c0=(dx*y-dy*x)/den,a0=1-b0-c0;
   if(Math.min(a0,b0,c0)<-1e-7)continue;
   const z=a0*a.z+b0*b.z+c0*c.z;
   if(den<=0 || (probe.n && Math.abs(z-probe.z)>1e-6)){probe.invalid=true;continue;}
   const n=unit(add(add(mul(normals(ids[0]),a0),mul(normals(ids[1]),b0)),mul(normals(ids[2]),c0)));
   if(dot(n,normal)<.66){probe.invalid=true;continue;}
   probe.z=z;probe.n=n;probe.face=f;
  }
 }
 // A textured but connected patch can contain pits on the shoulders of
 // individual profiles. Fit alternate angular observations independently
 // and validate each fit on the other directions and the middle radius.
 // This offers an area-weighted reference on irregular triangulations.
 function sectorModels(){
  const models=[],uncertainties=[];
  for(const parity of [0,1]){
   const rows=[],heights=[],held=[],coverage=new Set(),trainFaces=new Set();
   for(let band=0;band<3;band++)for(let i=0;i<16;i++){
    const s=samples[band][i];if(s.invalid||!s.n)continue;
    const row=[1,s.x,s.y,s.x*s.x,s.x*s.y,s.y*s.y];
    if(band<2&&i%2===parity){rows.push(row);heights.push(s.z);coverage.add(i);trainFaces.add(s.face);}
    else held.push({s,row,k:i});
   }
   if(coverage.size<7||rows.length<14||trainFaces.size<8)return null;
   const m=regress(rows,heights);if(!m)return null;
   const c=m.coeff,k=Math.hypot(c[3]-c[5],c[4]);
   if(Math.hypot(c[1],c[2])>.72||Math.abs(c[3]+c[5])+k>1.3)return null;
   const errors=[],cover=new Set(),independentArcs=new Set(),holdFaces=new Set();
   for(const {s,row,k} of held){
    const error=Math.abs(s.z-valueAt(c,row)),independent=!trainFaces.has(s.face);
    if(independent){holdFaces.add(s.face);errors.push(error);}
    const dx=c[1]+2*c[3]*s.x+c[4]*s.y,dy=c[2]+c[4]*s.x+2*c[5]*s.y;
    const n=unit(sub(sub(normal,mul(u,dx)),mul(vaxis,dy)));
    if(error<.035&&dot(n,s.n)>.88){cover.add(k);if(independent)independentArcs.add(k>>2);}
   }
   if(holdFaces.size<8 || independentArcs.size<4 || cover.size<11 || [0,4,8,12].some(k=>![0,1,2,3].some(j=>cover.has(k+j))))return null;
   if(sameFan([...trainFaces,...holdFaces]))return null;
   const noise=Math.max(.006,2.4*m.median,1.8*robustMedian(errors));
   if(c[0]<=1.5*noise)return null;
   models.push(m);uncertainties.push(noise);
  }
  const noise=Math.max(...uncertainties,Math.abs(models[0].coeff[0]-models[1].coeff[0]));
  if(Math.min(...models.map(m=>m.coeff[0]))<noise*1.35)return null;
  return {models,noise,samples};
 }
 const area=sectorModels();
 if(area)return area;
 const pairs=[];
 for(let k=0;k<8;k++){
  const cos=Math.cos(angles[k]),sin=Math.sin(angles[k]),axis=add(mul(u,cos),mul(vaxis,sin));
  const section=[];
  for(const band of [samples[0],samples[1]]){
   const a=band[k],b=band[k+8],r=Math.hypot(a.x,a.y);
   if(!a.n||!b.n||a.invalid||b.invalid)break;
   const slopeA=-dot(a.n,axis)/dot(a.n,normal),slopeB=-dot(b.n,axis)/dot(b.n,normal);
   const h=(a.z+b.z)*.5+r*(slopeB-slopeA)*.25;
   section.push({h,tilt:(a.z-b.z)/(2*r),curve:(slopeA-slopeB)/(4*r),faces:[a.face,b.face]});
  }
  if(section.length!==2)continue;
  const [a,b]=section;
  // The prediction and holdout cannot be generated by the same triangles.
  if(a.faces.some(f=>b.faces.includes(f)))continue;
  const testA=samples[2][k],testB=samples[2][k+8];
  if(testA.invalid||testB.invalid||!testA.n||!testB.n)continue;
  const fitFaces=[...a.faces,...b.faces];
  if(testA.face===testB.face || fitFaces.includes(testA.face) || fitFaces.includes(testB.face))continue;
  if(sameFan([...fitFaces,testA.face,testB.face]))continue;
  const r=Math.hypot(testA.x,testA.y);
  const error=Math.max(...section.map(s=>{
   const h=s.h+s.curve*r*r;
   return Math.max(Math.abs(h+r*s.tilt-testA.z),Math.abs(h-r*s.tilt-testB.z));
  }));
  // The target may be a partial lift when the closer shoulder is still
  // inside the defect. Both estimates must independently clear the observed
  // error on the intermediate, unused pair, even for this smaller step.
  if(Math.min(a.h,b.h)<.009+error*1.35)continue;
  pairs.push({k,cos,sin,section,error});
 }
 if(pairs.length<5 || pairs.some((p,i)=>(pairs[(i+1)%pairs.length].k-p.k+8)%8>3))return null;
 const models=[];let noise=.006;
 for(let j=0;j<2;j++){
  const heights=pairs.map(p=>p.section[j].h).sort((a,b)=>a-b),mid=robustMedian(heights);
  const error=robustMedian(heights.map(h=>Math.abs(h-mid)));
  const gradient=leastSquares(pairs.map(p=>[p.cos,p.sin]),pairs.map(p=>p.section[j].tilt));
  const curvature=leastSquares(pairs.map(p=>[p.cos*p.cos,p.cos*p.sin,p.sin*p.sin]),pairs.map(p=>p.section[j].curve));
  if(!gradient||!curvature)return null;
  const [a,b,c]=curvature,k=a+c+Math.hypot(a-c,b),l=a+c-Math.hypot(a-c,b);
  if(Math.hypot(...gradient)>.72 || (k>.24 && k>Math.abs(l)*1.4) || Math.max(Math.abs(k),Math.abs(l))>1.3)return null;
  // Conservative central height: angular outliers cannot pull the goal up.
  const h=heights[Math.floor((heights.length-1)*.25)];
  if(error>Math.max(.015,.38*h))return null;
  noise=Math.max(noise,1.8*error,1.35*robustMedian(pairs.map(p=>p.error)));
  models.push({coeff:[h,...gradient,...curvature],median:error});
 }
 return {models,noise};
}
function localFillCharts(mesh,patch,stats,options,report,fine=0) {
 const budget=options.budget,conflicts=new Set();
 const normals=new Map(),seeds=[],protectedVertices=new Set(patch.locked),field=new Map();
 for(const v of patch.boundary)protectedVertices.add(v);
 const coords=v=>patch.points.get(v)||xyz(mesh,v);
 function vn(v){
  if(!normals.has(v)){
   let n=[0,0,0];
   for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++)n=add(n,normalAt(mesh,mesh.inc[j]));
   normals.set(v,unit(n));
  }
  return normals.get(v);
 }
 // A machined V-channel may enclose the tangent directions around a seed
 // numerically. Its two flanks also meet in a long, regular signed crease.
 // Follow the original edges beyond the selection to distinguish that case
 // from a cluster of short, irregular crater facets.
 const edgeCache=new Map(),featureCache=new Map();
 function creases(v){
  if(edgeCache.has(v))return edgeCache.get(v);
  const edges=[];
  for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++){
   const f=mesh.inc[j],ids=triangle(mesh,f),k=ids.indexOf(v),g=otherFace(mesh,f,k);
   if(g<0)continue;
   const w=ids[(k+1)%3],opp=triangle(mesh,g).find(i=>i!==v&&i!==w);if(opp===undefined)continue;
   const n=unit(normalAt(mesh,f)),angle=angleDeg(n,unit(normalAt(mesh,g)));if(angle<12)continue;
   const signed=angle*Math.sign(dot(n,sub(coords(opp),coords(v))));
   edges.push({w,dir:unit(sub(coords(w),coords(v))),signed});
  }
  edgeCache.set(v,edges);return edges;
 }
 function persistentCrease(v){
  if(featureCache.has(v))return featureCache.get(v);
  const edges=creases(v);
  const comparable=(a,b)=>Math.abs(a.signed-b.signed)<Math.max(3,Math.abs(a.signed)*.2);
  const extendsEdge=a=>creases(a.w).some(b=>dot(a.dir,b.dir)>.90&&comparable(a,b));
  const fixed=edges.some((a,i)=>edges.slice(i+1).some(b=>dot(a.dir,b.dir)<-.90&&comparable(a,b)&&extendsEdge(a)&&extendsEdge(b)));
  featureCache.set(v,fixed);return fixed;
 }
 for(const [v,p] of patch.points){
  const n=vn(v);
  if(protectedVertices.has(v)||patch.layers.get(v)===0)continue;
  const neighbors=[...patch.neighbors.get(v)];
  if(neighbors.length<4)continue;
  const delta=neighbors.map(w=>sub(patch.points.get(w),p)),pitch=robustMedian(delta.map(length));
  if(!(pitch>0))continue;
  // Positive signed umbrella lifts nominate seeds only. Smooth inner cylinders
  // can also give this signal, and require the separate shoulder/depth test.
  const slope=delta.reduce((a,d)=>a+dot(d,n)/(length(d)||1),0)/neighbors.length;
  if(slope>.008 && !persistentCrease(v))seeds.push({v,pitch,slope});
 }
 seeds.sort((a,b)=>b.slope-a.slope || a.v-b.v);
 const examined=new Set();
 let checked=0;
 function gather(seed,radius){
  // Follow reciprocal, similarly oriented indexed faces, including healthy
  // faces just outside the selection. Only selected core vertices are moved.
  const origin=coords(seed),n=vn(seed),queue=[],visited=new Set(),verts=new Set(),faces=[];
  for(let j=mesh.offsets[seed];j<mesh.offsets[seed+1];j++){
   const f=mesh.inc[j];queue.push(f);visited.add(f);
  }
  const cosine=Math.cos((options.edgeAngle??65)*Math.PI/180);
  for(let i=0;i<queue.length;i++){
   if(queue.length>1400 || --budget.charts<0)return null;
   const f=queue[i],ids=triangle(mesh,f),fn=unit(normalAt(mesh,f));
   if(dot(fn,n)<.12)continue;
   faces.push(f);for(const v of ids)verts.add(v);
   for(let k=0;k<3;k++){
    const a=ids[k],b=ids[(k+1)%3],g=otherFace(mesh,f,k);
    if(g<0||visited.has(g)||options.locked.has(a)&&options.locked.has(b))continue;
    if(dot(fn,unit(normalAt(mesh,g)))<cosine)continue;
    if(length(sub(coords(a),origin))>radius*1.14&&length(sub(coords(b),origin))>radius*1.14)continue;
    visited.add(g);queue.push(g);
   }
  }
  return {ids:[...verts],faces};
 }
 function record(proposals){
  stats.localChartsAccepted++;
  for(const item of proposals){
   if(conflicts.has(item.v))continue;
   const old=field.get(item.v);
   // Compare the unattenuated target before applying either chart's spatial
   // taper. Agreement near the rim of a second chart must not erase a sound
   // central estimate. Conflicting directions or heights leave the point fixed.
   if(old && (dot(old.dir,item.dir)<.90 || Math.abs(old.height-item.height)>
     Math.max(old.noise+item.noise,.32*Math.max(old.height,item.height)))){
    conflicts.add(item.v);field.delete(item.v);continue;
   }
   if(!old){field.set(item.v,item);continue;}
   old.lower=Math.min(old.lower,item.lower);old.blend=Math.max(old.blend,item.blend);
   old.d=old.lower*old.blend;
  }
 }
 for(const seed of seeds){
  if(examined.has(seed.v))continue;
  if(budget.charts<0){stats.localBudgetLimited=true;break;}
  if(!(checked++%24))report(checked/Math.max(1,seeds.length));
  // Try the same isolated basin against a nearby collar first, then a wider
  // collar for defects covering several edges. Both need their own holdout.
  for(const size of (fine?[3,4.2,5.8,8]:[5,9,3.5,2.4,6.8])){
   stats.localChartsTried++;
   const radius=seed.pitch*size,region=gather(seed.v,radius*1.95);
   if(!region || region.ids.length<12)continue;
   const ids=region.ids;
   const origin=coords(seed.v);
   let sum=[0,0,0];for(const v of ids)if(length(sub(coords(v),origin))<radius*1.12)sum=add(sum,vn(v));
   const normal=unit(sum),[u,vaxis]=axes(normal);
   if(dot(vn(seed.v),normal)<.63)continue;
   let uu=0,vv=0,uv=0;
   const chart=new Map(),core=[],rings=[[],[]],coverage=[new Set(),new Set()];
   for(const v of ids){
    const offset=mul(sub(coords(v),origin),1/radius);
    const x=dot(offset,u),y=dot(offset,vaxis),rr=Math.hypot(x,y),z=dot(offset,normal);
    chart.set(v,{x,y,z});
    if(rr<.6){const n=vn(v),a=dot(n,u),b=dot(n,vaxis);uu+=a*a;uv+=a*b;vv+=b*b;}
    if(rr>1 || Math.abs(z)>.52)continue;
    const theta=(Math.atan2(y,x)+Math.PI)/(2*Math.PI),sector=Math.min(11,Math.floor(theta*12));
    const row=[1,x,y,x*x,x*y,y*y],sample={v,x,y,z,row,sector,rr};
    if(rr<=.5){if(patch.points.has(v)&&!protectedVertices.has(v)&&!persistentCrease(v))core.push(sample);}
    else if(rr>=.58 && dot(vn(v),normal)>.6){
     const band=rr<.80?0:1;rings[band].push(sample);coverage[band].add(sector);
    }
   }
   function vertexRings(){
    if(rings.some((r,i)=>r.length<13 || coverage[i].size<10))return null;
    const models=rings.map(r=>{
     // Surface normals constrain the curvature of an annulus independently
     // of its radial width. Holdout heights and normals still use the other
     // annulus only. A nonuniform triangulation cannot dominate by density.
     const rows=[],values=[];
     for(let sector=0;sector<12;sector++)for(const s of sampleLimit(r.filter(a=>a.sector===sector),5)){
      const n=vn(s.v),nz=dot(n,normal),w=.15;
      rows.push(s.row,[0,w,0,2*w*s.x,w*s.y,0],[0,0,w,0,w*s.x,2*w*s.y]);
      values.push(s.z,-w*dot(n,u)/nz,-w*dot(n,vaxis)/nz);
     }
     return regress(rows,values);
    });
    if(models.some(m=>!m))return null;
    // Each annulus must predict the other. Local extrapolation from a narrow
    // shoulder on one side of a branch, or from the wall of a bore, is unsafe.
    let noise=.005;
    let credible=true;
    for(let j=0;j<2;j++){
     const c=models[j].coeff,hold=rings[1-j];
     const gap=Math.hypot(c[3]-c[5],c[4]),kMax=c[3]+c[5]+gap,kMin=c[3]+c[5]-gap;
     if(Math.hypot(c[1],c[2])>.72 || (kMax>.24&&kMax>Math.abs(kMin)*1.4) || Math.max(Math.abs(kMin),Math.abs(kMax))>1.3){credible=false;break;}
     const sectors=Array.from({length:12},()=>[]);
     for(const s of hold){
      const dx=c[1]+2*c[3]*s.x+c[4]*s.y,dy=c[2]+c[4]*s.x+2*c[5]*s.y;
      const predicted=unit(sub(sub(normal,mul(u,dx)),mul(vaxis,dy)));
      if(dot(predicted,vn(s.v))>=.90)sectors[s.sector].push(Math.abs(s.z-valueAt(c,s.row)));
     }
     // Weight directions equally. An imported mesh may contain dozens of
     // tightly spaced vertices in one groove and few on intact shoulder arcs.
     // Every quadrant must contain a corroborating, correctly oriented arc.
     const witnessed=sectors.map(errors=>errors.length?robustMedian(errors):Infinity);
     if([0,3,6,9].some(i=>Math.min(...witnessed.slice(i,i+3))>.035)){credible=false;break;}
     witnessed.sort((a,b)=>a-b);
     if(witnessed[8]>.060){credible=false;break;}
     // Lower bound on depth after allowing for the held-out shoulder error.
     // Subtracting this uncertainty also bounds the ultimate point movement.
     noise=Math.max(noise,witnessed[8]*1.35,2.5*models[j].median);
    }
    if(!credible)return null;
    return {models,noise};
   }
   let accepted=false;
   // In a narrow crater the largest variation of normals is across its
   // width. Extend a second closed sampling contour along the perpendicular
   // direction, using the measured anisotropy of the local normal field.
   const diff=Math.hypot(uu-vv,2*uv),ratio=Math.sqrt((uu+vv+diff)/Math.max(1e-12,uu+vv-diff));
   const stretch={angle:.5*Math.atan2(2*uv,uu-vv)+Math.PI/2,ratio:Math.min(1.95,ratio)};
   for(const method of ['rings','profiles','elliptical']){
    if(method!=='rings'&&budget.profiles<=0){stats.localBudgetLimited=true;break;}
    if(method==='elliptical' && ratio<1.4)continue;
    const evidence=method==='rings'?vertexRings():shoulderProfiles(mesh,region.faces,chart,vn,normal,u,vaxis,budget,method==='elliptical'?stretch:null);
    if(!evidence)continue;
    const {models,noise}=evidence;
    stats.localReferenceFits++;
    const [c0,c1]=models.map(m=>m.coeff),h=Math.min(c0[0],c1[0]);
    if(h<=noise*1.35 || (method==='rings' && Math.abs(c0[0]-c1[0])>Math.max(noise,h*.3)))continue;
    // Two outer collars can both straddle a broad, intentionally smooth dish.
    // Demand a resolved local floor as independent evidence at edge scale:
    // the one-ring residual must rise on a majority of edges, enclosing the
    // seed in tangent space. An ordinary slope or a smoothly continued bowl
    // with no pronounced local minimum cannot authorize outward movement.
    const slopes=[],directions=[];
    for(const w of patch.neighbors.get(seed.v)){
     const offset=mul(sub(coords(w),origin),1/radius),x=dot(offset,u),y=dot(offset,vaxis),z=dot(offset,normal);
     const distance=Math.hypot(x,y);if(!distance)continue;
     const row=[1,x,y,x*x,x*y,y*y];
     const rise=Math.min(z-valueAt(c0,row)+c0[0],z-valueAt(c1,row)+c1[0])/distance;
     slopes.push(rise);if(rise>.10-.025*fine)directions.push(Math.atan2(y,x));
    }
    directions.sort((a,b)=>a-b);
    const gaps=directions.map((a,i)=>i? a-directions[i-1]:a+2*Math.PI-directions.at(-1));
    const floor=directions.length>=3&&robustMedian(slopes)>=.12-.03*fine&&Math.max(...gaps)<Math.PI-.03;
    if(!floor){
     // A broad crater can have a sampled floor instead of one isolated low
     // vertex. Require enclosure of the deficit on a measured inner contour
     // plus a rough transition in more than one direction; a smooth designed
     // dish is explained by its own continuous curvature and stays fixed.
     if(!evidence.samples)continue;
     const closed=evidence.samples[0].map(s=>{
      if(!s.n||s.invalid)return false;
      const row=[1,s.x,s.y,s.x*s.x,s.x*s.y,s.y*s.y];
      return Math.max(valueAt(c0,row),valueAt(c1,row))-s.z<h*.48;
     });
     if(closed.filter(Boolean).length<12 || [0,4,8,12].some(k=>!closed.slice(k,k+4).some(Boolean)))continue;
     const bends=[];
     for(const f of region.faces){
      const verts=triangle(mesh,f),ss=verts.map(i=>chart.get(i));
      if(ss.some(s=>!s||s.x*s.x+s.y*s.y>.45*.45))continue;
      const n=unit(normalAt(mesh,f));
      for(let k=0;k<3;k++){
       const g=otherFace(mesh,f,k);if(g<=f)continue;
       const gn=unit(normalAt(mesh,g)),delta=sub(gn,n),angle=angleDeg(n,gn);
       if(angle>=22&&angle<=55)bends.push(unit([dot(delta,u),dot(delta,vaxis),0]));
      }
     }
     if(bends.length<3 || !bends.some(a=>bends.some(b=>Math.abs(dot(a,b))<.64)))continue;
    }
    const proposals=[];
    for(const s of core){
     if(patch.layers.get(s.v)===0)continue;
     const a=valueAt(c0,s.row)-s.z,b=valueAt(c1,s.row)-s.z,depth=Math.min(a,b);
     if(depth<=noise || (method==='rings' && Math.abs(a-b)>Math.max(noise,.3*depth)))continue;
     const edge=clamp((.5-s.rr)/.18,0,1);
     const lower=radius*(depth-noise);
     if(edge>0)proposals.push({v:s.v,d:lower*edge,height:radius*depth,lower,blend:edge,dir:normal,noise:radius*noise});
    }
    // Independent angular holdouts or at least five of the eight diameters
    // can support a pit sampled by one vertex and its entire incident fan.
    const significant=proposals.filter(s=>s.d>radius*noise*.25);
    if(method==='rings' && significant.length<3)continue;
    if(method!=='rings' && !significant.some(s=>s.v===seed.v))continue;
    stats.maxFitError=Math.max(stats.maxFitError,...models.map(m=>m.median*radius));
    if(method!=='rings')stats.profileCharts=(stats.profileCharts||0)+1;
    record(proposals);accepted=true;
    for(const s of core)if(s.rr<=.30)examined.add(s.v);
    break;
   }
   if(accepted)break;
  }
  examined.add(seed.v);
 }
 return field;
}

// Intersect selected and directly adjoining support triangles with a station
// plane. A circle fitted to an oblique slice is biased; a second pass aligns
// each station with the measured centerline tangent.
function fitSection(xy,ellipse) {
 // Normalize the trace of the conic matrix to two. This avoids choosing a
 // coordinate axis for the ellipse and remains well-conditioned on circles.
 const rows=xy.map(([x,y])=>ellipse?[1,2*x,2*y,x*x-y*y,2*x*y]:[1,2*x,2*y]);
 const fit=regress(rows,xy.map(([x,y])=>x*x+y*y));if(!fit)return null;
 const [b,u,v,anisotropy=0,skew=0]=fit.coeff;
 const a=1-anisotropy,c=1+anisotropy,det=a*c-skew*skew;
 if(det<=0 || Math.hypot(anisotropy,skew)>.69)return null;
 const x=(c*u+skew*v)/det, y=(a*v+skew*u)/det, r=Math.sqrt(b+u*x+v*y);
 if(!(r>0.15 && r<4))return null;
 const residual=p=>{const dx=p[0]-x,dy=p[1]-y;return Math.abs(Math.sqrt(a*dx*dx-2*skew*dx*dy+c*dy*dy)-r);};
 return {x,y,r,anisotropy,skew,residual};
}
function measureSection(tris,o,n,provisional=false) {
 const [u,v]=axes(n),points=[],links=new Map();
 for(const tri of tris){
  const keys=[],coords=[];
  const ds=tri.map(p=>dot(sub(p,o),n));
  for(let k=0;k<3;k++){
   const j=(k+1)%3,a=ds[k],b=ds[j];
   if((a<=0)===(b<=0))continue;
   const hit=add(tri[k],mul(sub(tri[j],tri[k]),a/(a-b)));
   const vi=tri.ids[k],vj=tri.ids[j];
   keys.push(a===0?'v'+vi:b===0?'v'+vj:(vi<vj?vi+'/'+vj:vj+'/'+vi));
   coords.push([dot(sub(hit,o),u),dot(sub(hit,o),v)]);
  }
  if(keys.length===2 && keys[0]!==keys[1]){
   for(let i=0;i<2;i++){
    const key=keys[i];
    if(!links.has(key)){links.set(key,new Set());points.push(coords[i]);}
    links.get(key).add(keys[1-i]);
   }
  }
 }
 if(points.length<16)return null;
 // Follow the indexed crossing segments: a neighboring loop must not supply
 // half of a seemingly valid cross section.
 const start=links.keys().next().value,stack=[start],seen=new Set(stack);
 for(let i=0;i<stack.length;i++){
  const adjacent=links.get(stack[i]);if(adjacent.size>2)return null;
  for(const key of adjacent)if(!seen.has(key)){seen.add(key);stack.push(key);}
 }
 if(seen.size!==links.size)return null;
 const sampled=sampleLimit(points,2048),cx=sampled.reduce((s,p)=>s+p[0],0)/sampled.length,cy=sampled.reduce((s,p)=>s+p[1],0)/sampled.length;
 const scale=Math.max(...sampled.map(([x,y])=>Math.hypot(x-cx,y-cy)));
 if(!scale)return null;
 const xy=sampled.map(([x,y])=>[(x-cx)/scale,(y-cy)/scale]);
 const initial=fitSection(xy,true);if(!initial)return null;
 const sector=p=>Math.floor((Math.atan2(p[1]-initial.y,p[0]-initial.x)+Math.PI)*12/(2*Math.PI))%12;
 const bins=Array.from({length:12},()=>[]);
 for(const p of xy)bins[sector(p)].push(p);
 function candidate(ellipse){
  const fit=ellipse?initial:fitSection(xy,false);if(!fit)return null;
  if(!provisional && Math.hypot(fit.anisotropy,fit.skew)>.32)return null;
  const errors=xy.map(fit.residual),mad=robustMedian(errors);
  if(mad>fit.r*.043)return null;
  const used=new Set();
  for(let i=0;i<xy.length;i++) if(errors[i]<Math.max(mad*3,fit.r*.012))used.add(sector(xy[i]));
  if(used.size<(ellipse?10:9))return null;
  let validation=0;
  // Fit on alternating angular sectors and measure the held-out sectors. The
  // ellipse must earn its extra parameters on geometrically separate evidence.
  if(!provisional)for(let parity=0;parity<2;parity++){
   const train=bins.filter((s,k)=>k%2===parity).flat(),check=bins.filter((s,k)=>k%2!==parity && s.length);
   if(check.length<(ellipse?5:4)||train.length<(ellipse?12:6))return null;
   const model=fitSection(train,ellipse);if(!model)return null;
   const held=check.map(bin=>robustMedian(bin.map(model.residual)));
   const error=robustMedian(held);validation=Math.max(validation,error);
   if(error>fit.r*.043 || Math.hypot(model.x-fit.x,model.y-fit.y)>fit.r*.05 || Math.abs(model.r-fit.r)>fit.r*.05)return null;
  }
  return {...fit,mad,validation};
 }
 const circ=provisional?null:candidate(false),ell=candidate(true);
 const fit=ell && (!circ || ell.validation<.65*circ.validation)?ell:circ;
 if(!fit)return null;
 // Express the sectional quadratic form in model coordinates to interpolate
 // ellipses across stations even when the local tangent frame changes sign.
 const Q=[];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)
  Q.push(fit.anisotropy*(u[i]*u[j]-v[i]*v[j])+fit.skew*(u[i]*v[j]+v[i]*u[j]));
 return {p:add(o,add(mul(u,cx+fit.x*scale),mul(v,cy+fit.y*scale))),r:fit.r*scale,Q,ellipse:fit===ell,
  error:Math.max(fit.mad,fit.validation)*scale};
}
function fitTube(mesh,patch,ref) {
 if(ref.samples.length<12 || patch.points.size<60)return null;
 const ps=sampleLimit([...patch.points.values()],6000),o=center(ps),cov=principal(ps);
 if(cov[0].value<1.6*cov[1].value)return null;
 const a=cov[0].axis,ts=ps.map(p=>dot(sub(p,o),a));
 const low=Math.min(...ts),high=Math.max(...ts),span=high-low;
 if(!(span>0))return null;
 const tris=[...patch.faces,...ref.faces].map(f=>{
  const ids=triangle(mesh,f),tri=ids.map(v=>xyz(mesh,v));tri.ids=ids;return tri;
 });
 const stations=[];
 const count=clamp(Math.round(Math.sqrt(tris.length)/4),9,25);
 for(let i=0;i<count;i++){
  const t=low+span*(.065+.87*i/(count-1));
  const sec=measureSection(tris,add(o,mul(a,t)),a,true);
  if(!sec)return null;
  stations.push(sec);
 }
 function tangent(list,i){
  return unit(sub(list[Math.min(i+1,count-1)].p,list[Math.max(0,i-1)].p));
 }
 const path=[];
 for(let i=0;i<count;i++){
  const sec=measureSection(tris,stations[i].p,tangent(stations,i));
  if(!sec)return null;
  path.push(sec);
 }
 const noise=robustMedian(path.map(s=>s.error)),meanRadius=robustMedian(path.map(s=>s.r));
 const outputs=[];
 function derivative(k,field){
  const next=path[Math.min(count-1,k+1)][field],prev=path[Math.max(0,k-1)][field];
  const w=(k===0||k===count-1)?1:.5;
  return field==='p'?mul(sub(next,prev),w):(next-prev)*w;
 }
 const splines=[];
 for(let i=0;i<count-1;i++){
  const from=path[i],to=path[i+1],step=length(sub(to.p,from.p));
  if(!(step>0) || dot(tangent(path,i),tangent(path,i+1))<.8 || Math.abs(to.r-from.r)>step*.6 || Math.abs(to.r-from.r)>meanRadius*.3)return null;
  splines.push({from,to,d0:derivative(i,'p'),d1:derivative(i+1,'p'),r0:derivative(i,'r'),r1:derivative(i+1,'r')});
 }
 function at(parameter){
  if(!(parameter>=0 && parameter<=1))return null;
  const x=parameter*(count-1),i=Math.min(count-2,Math.floor(x)),t=x-i,t2=t*t,t3=t2*t;
  const {from,to,d0,d1,r0,r1}=splines[i];
  const h=[2*t3-3*t2+1,t3-2*t2+t,-2*t3+3*t2,t3-t2],dh=[6*t2-6*t,3*t2-4*t+1,-6*t2+6*t,3*t2-2*t];
  const p=from.p.map((x,j)=>h[0]*x+h[1]*d0[j]+h[2]*to.p[j]+h[3]*d1[j]);
  const dir=from.p.map((x,j)=>dh[0]*x+dh[1]*d0[j]+dh[2]*to.p[j]+dh[3]*d1[j]);
  return {p,tangent:unit(dir),r:h[0]*from.r+h[1]*r0+h[2]*to.r+h[3]*r1,
    Q:from.Q.map((x,j)=>x+(to.Q[j]-x)*t),error:Math.max(from.error,to.error)};
 }
 for(let k=0;k<(count-1)*8;k++)outputs.push(at(k/((count-1)*8)));
 outputs.push(path[count-1]);
 const segments=outputs.slice(0,-1).map((s,i)=>{
  const end=outputs[i+1],vec=sub(end.p,s.p);return {p:s.p,r:s.r,vec,len2:dot(vec,vec),dr:end.r-s.r,Q:s.Q,deltaQ:end.Q.map((x,i)=>x-s.Q[i]),error:Math.max(s.error,end.error)};
 });
 return {path,at,shape:'Rohr entlang gemessener Querschnitte',stations:count,ovalSections:path.filter(s=>s.ellipse).length,error:noise,noise:Math.max(noise*3,meanRadius*.0015),
  project(p){
   if(dot(sub(p,outputs[0].p),segments[0].vec)<0 ||
      dot(sub(p,outputs.at(-1).p),segments.at(-1).vec)>0)return null;
   let best=Infinity,dir=null,r=0,error=0;
   for(let j=0;j<segments.length;j++){
    const seg=segments[j],d=sub(p,seg.p),t=dot(d,seg.vec)/seg.len2;
    if((j===0 && t<0) || (j===segments.length-1 && t>1))continue;
    const s=clamp(t,0,1),radial=sub(d,mul(seg.vec,s)),ds=dot(radial,radial);
    if(ds<best){
     best=ds;dir=radial;
     let form=0;for(let i=0;i<3;i++)for(let j=0;j<3;j++)form+=radial[i]*radial[j]*(seg.Q[3*i+j]+s*seg.deltaQ[3*i+j]);
     r=(seg.r+s*seg.dr)/Math.sqrt(1-form/(ds||1));error=seg.error;
    }
   }
   const l=Math.sqrt(best);return l>.1*r && l<1.8*r && dir?{d:r-l,dir:mul(dir,1/l),noise:error*3}:null;
  }};
}

function bound(points) {
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const p of points) for(let k=0;k<3;k++){
  b[k]=Math.min(b[k],p[k]); b[k+3]=Math.max(b[k+3],p[k]);
 }
 return b;
}
function wholeBounds(mesh) {
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(let i=0;i<mesh.xyz.length;i+=3) for(let k=0;k<3;k++){
  const x=mesh.xyz[i+k];b[k]=Math.min(b[k],x);b[k+3]=Math.max(b[k+3],x);
 }
 return b;
}
const spatial=root.SurfaceSpatial214 || (typeof require==='function'?require('./surface-spatial-v214.js'):null);
function guardWalls(mesh,moves,budget,stats){
 for(const [v,target] of moves){
  const origin=xyz(mesh,v),delta=sub(target,origin),l=length(delta);
  if(!l){moves.delete(v);continue;}
  // For inward motion preserve 3/4 of the measured distance. Outward filling
  // may approach a separate part, while retaining at least 1/4 of its gap.
  // This is a directional measurement and does not certify physical wall thickness.
  let normal=[0,0,0];
  for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++) normal=add(normal,normalAt(mesh,mesh.inc[j]));
  const inward=dot(normal,delta)<0;
  const dir=mul(delta,1/l),end=add(origin,mul(delta,4.001));
  let blocked=false;
  if(!spatial.queryGroup(mesh,bound([origin,end]),f=>{
   const ids=triangle(mesh,f);
   if(ids.includes(v))return;
   const factor=inward||ids.some(i=>moves.has(i))?4:4/3;
   const hit=spatial.rayTriangle(origin,dir,spatial.points(mesh,f));
   if(hit<=factor*l){blocked=true;return false;}
  },budget)) throw Error('Prüfbudget für Wandabstände erreicht. Kleinere Zone wählen.');
  if(blocked){stats.wallBlocked++;moves.delete(v);}
 }
}
// A vertex ray misses a small neighboring sheet under the middle of a face.
// Cover the swept *triangle* and a further three steps of clearance. The
// convex hull contains every intermediate position, including individually
// shortened steps. SAT uses all supporting face normals and edge products.
function clearanceHull(points){
 const offsets=points.map(p=>sub(p,points[0])),edges=[],normals=[];
 for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  const e=sub(offsets[j],offsets[i]);edges.push(e);
  for(let k=j+1;k<points.length;k++)normals.push(cross(e,sub(offsets[k],offsets[i])));
 }
 return {origin:points[0],offsets,edges,normals,box:bound(points)};
}
function clearanceOverlap(a,b,budget){
 const shift=sub(b.origin,a.origin);
 function separated(n){
  if(--budget.left<0)throw Error('Prüfbudget für Wandabstände erreicht. Kleinere Zone wählen.');
  const eps=Number.EPSILON*32*(Math.abs(n[0])+Math.abs(n[1])+Math.abs(n[2]))*
   Math.max(...a.box.map(Math.abs),...b.box.map(Math.abs),1e-12);
  let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity;
  for(const p of a.offsets){const x=dot(n,p);minA=Math.min(x,minA);maxA=Math.max(x,maxA);}
  const d=dot(shift,n);
  for(const p of b.offsets){const x=dot(n,p)+d;minB=Math.min(x,minB);maxB=Math.max(x,maxB);}
  return minA>maxB+eps||minB>maxA+eps;
 }
 for(const normals of [a.normals,b.normals])for(const axis of normals)if(separated(axis))return false;
 for(const x of a.edges)for(const y of b.edges)if(separated(cross(x,y)))return false;
 return true;
}
function guardFaceClearance(mesh,moves,strict,stats,budget){
 if(strict!==true&&!Array.from(moves.keys()).some(v=>strict.has(v)))return;
 const affected=movedFaces(mesh,moves);
 if(affected.length>16000)throw Error('Prüfbudget für Wandabstände erreicht. Kleinere Zone wählen.');
 const records=[],all=new Set(affected),reject=new Set();
 for(const f of affected){
  const ids=triangle(mesh,f),ps=ids.map(v=>xyz(mesh,v)),strictFace=strict===true||ids.some(v=>moves.has(v)&&strict.has(v));
  for(let i=0;i<3;i++)if(moves.has(ids[i]))ps.push(add(ps[i],mul(sub(moves.get(ids[i]),ps[i]),4.001)));
  const hull=clearanceHull(ps);
  records.push({f,ids,hull,strictFace});
  if(!strictFace)continue;
  const complete=spatial.queryGroup(mesh,hull.box,h=>{
   if(all.has(h))return;
   const ns=triangle(mesh,h);if(ns.some(v=>ids.includes(v)))return;
   if(clearanceOverlap(hull,clearanceHull(ns.map(v=>xyz(mesh,v))),budget)){
    for(const v of ids)if(moves.has(v))reject.add(v);
    return false;
   }
  },budget);
  if(!complete)throw Error('Prüfbudget für Wandabstände erreicht. Kleinere Zone wählen.');
 }
 // Compare moving shells in original and proposed space, including a pair
 // whose paths cross although both end positions would be unobstructed.
 records.sort((a,b)=>a.hull.box[0]-b.hull.box[0]);
 for(let i=0;i<records.length;i++){
  const a=records[i],p=a.hull.box;
  for(let j=i+1;j<records.length;j++){
   const b=records[j],q=b.hull.box;if(q[0]>p[3])break;
   if(--budget.left<0)throw Error('Prüfbudget für Wandabstände erreicht. Kleinere Zone wählen.');
   if((!a.strictFace&&!b.strictFace)||p[1]>q[4]||q[1]>p[4]||p[2]>q[5]||q[2]>p[5]||a.ids.some(v=>b.ids.includes(v)))continue;
   if(clearanceOverlap(a.hull,b.hull,budget)){
    for(const ids of [a.ids,b.ids])for(const v of ids)if(moves.has(v))reject.add(v);
   }
  }
 }
 for(const v of reject)moves.delete(v);
 stats.wallBlocked+=reject.size;
}
function movedFaces(mesh,moves) {
 const faces=new Set();
 for(const v of moves.keys()) for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++) faces.add(mesh.inc[j]);
 return [...faces];
}
function movedTree(mesh,faces,moves) {
 const xyzs=new Float32Array(faces.length*9),idx=new Uint32Array(faces.length*3);
 for(let i=0;i<faces.length;i++) {
  const ids=triangle(mesh,faces[i]);
  for(let k=0;k<3;k++){
   const j=i*3+k;idx[j]=j;xyzs.set(moves.get(ids[k])||xyz(mesh,ids[k]),j*3);
  }
 }
 const local={xyz:xyzs,idx};local.bounds=wholeBounds(local);return local;
}
const angleDeg=(a,b)=>Math.acos(clamp(dot(a,b),-1,1))*180/Math.PI;
function edgeAngles(mesh,moves,budget) {
 const faces=movedFaces(mesh,moves),current=new Map(),rest=new Map(),before=[],after=[],reject=new Set(),worse=[];
 const start=f=>{if(!rest.has(f))rest.set(f,unit(normalAt(mesh,f)));return rest.get(f);};
 for(const f of faces)current.set(f,unit(faceNormal(...triangle(mesh,f).map(v=>moves.get(v)||xyz(mesh,v)))));
 const mark=(a,b)=>{
  for(const f of [a,b])for(const v of triangle(mesh,f))if(moves.has(v))reject.add(v);
 };
 let hardBefore=0,hardAfter=0;
 for(const f of faces){
  for(let k=0;k<3;k++){
   const g=otherFace(mesh,f,k);if(g<0 || (g<f&&current.has(g)))continue;
   if(--budget.angles<0)throw Error('Prüfbudget für Kantenwinkel erreicht. Kleinere Zone wählen.');
   const a=angleDeg(start(f),start(g)),b=angleDeg(current.get(f),current.get(g)||start(g));
   before.push(a);after.push(b);hardBefore+=a>60;hardAfter+=b>60;
   if(b>Math.max(9,a+5) || (a<=60 && b>60))mark(f,g);
   if(b>a+.5)worse.push([f,g]);
  }
 }
 before.sort((a,b)=>a-b);after.sort((a,b)=>a-b);
 function percentile(values,f){
  const pos=(values.length-1)*f;if(pos<0)return 0;
  const i=Math.floor(pos);return values[i]+(values[Math.ceil(pos)]-values[i])*(pos-i);
 }
 const p95Before=percentile(before,.95),p95After=percentile(after,.95);
 if(!reject.size && p95After>p95Before+.5)for(const [f,g] of worse)mark(f,g);
 return {reject,report:{edges:before.length,p95Before,p95After,hardBefore,hardAfter}};
}
function relaxSafeSteps(mesh,moves,goals) {
 const base=new Map(),normal=new Map();
 const start=f=>{if(!base.has(f))base.set(f,unit(normalAt(mesh,f)));return base.get(f);};
 const value=f=>normal.get(f)||start(f);
 const localNormal=f=>unit(faceNormal(...triangle(mesh,f).map(v=>moves.get(v)||xyz(mesh,v))));
 for(const f of movedFaces(mesh,moves))normal.set(f,localNormal(f));
 const candidates=[];
 for(const [v,goal] of goals){
  if(!moves.has(v)||goal.every((x,k)=>x===moves.get(v)[k]))continue;
  const faces=[],fan=new Set(),pairs=[];
  for(let i=mesh.offsets[v];i<mesh.offsets[v+1];i++){const f=mesh.inc[i];faces.push(f);fan.add(f);}
  for(const f of faces)for(let k=0;k<3;k++){
   const g=otherFace(mesh,f,k);if(g<0 || (g<f&&fan.has(g)))continue;
   const a=angleDeg(start(f),start(g)),cap=Math.min(a<=60?60:180,Math.max(9,a+5));
   pairs.push([f,g,Math.cos(cap*Math.PI/180)]);
  }
  candidates.push({v,goal,faces,pairs});
 }
 let visits=0;
 for(let pass=0;pass<3;pass++) {
  for(const {v,goal,faces,pairs} of candidates){
   if(visits>1200000)return;
   const saved=moves.get(v);
   for(const step of [1,.5,.25,.125]){
    const trial=add(saved,mul(sub(goal,saved),step)).map(Math.fround);moves.set(v,trial);
    for(const f of faces)normal.set(f,localNormal(f));visits+=pairs.length;
    if(pairs.every(([f,g,c])=>dot(value(f),value(g))>=c))break;
    moves.set(v,saved);for(const f of faces)normal.set(f,localNormal(f));
   }
  }
 }
}

// Keep the relative motion of a fitted depression during backtracking. A
// per-corner first rejection can leave a ledge at one edge of an otherwise
// smooth displacement field. Independent enclosed basins can use different
// fractions. The combined geometry still goes through every final guard.
function scaleLocalBasins(mesh,moves,localVertices,budget){
 const rest=new Set([...localVertices].filter(v=>moves.has(v)));
 for(const seed of rest){
  rest.delete(seed);
  const ids=[seed],goals=new Map();
  for(let i=0;i<ids.length;i++){
   const v=ids[i];goals.set(v,moves.get(v));
   for(let j=mesh.offsets[v];j<mesh.offsets[v+1];j++)for(const w of triangle(mesh,mesh.inc[j])){
    if(rest.delete(w))ids.push(w);
   }
  }
  const trial=new Map(goals);
  for(const fraction of [1,.75,.5,.3,.15]){
   if(fraction<1)for(const [v,target] of goals){
    const p=xyz(mesh,v);trial.set(v,add(p,mul(sub(target,p),fraction)).map(Math.fround));
   }
   if(!edgeAngles(mesh,trial,budget).reject.size){for(const [v,p] of trial)moves.set(v,p);break;}
  }
 }
}
function limitCreases(mesh,moves,stats,budget) {
 for(let pass=0;moves.size && pass<15;pass++){
  const {reject,report}=edgeAngles(mesh,moves,budget);
  if(!reject.size){stats.angles=report;return;}
  // Synchronous backtracking keeps a late-rejected corner from creating a
  // new crease just outside an individually damped island.
  const limited=pass<6?reject:moves.keys();
  for(const v of limited){
   const p=xyz(mesh,v),delta=sub(moves.get(v),p),end=add(p,mul(delta,.55)).map(Math.fround);
   const lengthAfter=length(sub(end,p));
   if(lengthAfter>0 && lengthAfter<length(delta))moves.set(v,end);
   else moves.delete(v);
  }
  stats.creaseLimited=(stats.creaseLimited||0)+reject.size;
 }
 if(moves.size)moves.clear();
}


function guardFaces(mesh,moves,budget,stats) {
 // Re-evaluate the exact combined proposal after vetoing a vertex. Skipping
 // individual bad triangles without doing this could introduce folds next door.
 for(let pass=0;moves.size && pass<11;pass++){
  const faces=movedFaces(mesh,moves),affected=new Set(faces),reject=new Set();
  const after=movedTree(mesh,faces,moves);
  for(let i=0;i<faces.length;i++){
   const f=faces[i],ids=triangle(mesh,f),ts=spatial.points(after,i),next=faceNormal(...ts),old=normalAt(mesh,f);
   const area=length(next),was=length(old);
   let bad=!(was>0 && area>0.015*was && area<25*was && dot(old,next)>0.015*was*area);
   const bbox=bound(ts);
   const check=(g,other)=>{
    const shared=triangle(mesh,g).filter(v=>ids.includes(v)).length;
    // Exact coordinate coalescence also changes topology on the viewer's
    // next indexing pass, even when two surfaces merely touch at that point.
    const corners=triangle(mesh,g);
    for(let a=0;a<3;a++)for(let b=0;b<3;b++)
     if(ids[a]!==corners[b] && ts[a].every((x,k)=>x===other[b][k])){bad=true;return false;}
    if(spatial.intersects(ts,other,shared>=2)){bad=true;return false;}
   };
   if(!bad && !spatial.queryGroup(mesh,bbox,g=>{if(!affected.has(g))return check(g,spatial.points(mesh,g));},budget))
    throw Error('Prüfbudget für Überschneidungen erreicht. Kleinere Zone wählen.');
   if(!bad && !spatial.queryGroup(after,bbox,j=>{if(j!==i)return check(faces[j],spatial.points(after,j));},budget))
    throw Error('Prüfbudget für lokale Überschneidungen erreicht. Kleinere Zone wählen.');
   if(bad) for(const v of ids) if(moves.has(v)) reject.add(v);
  }
  if(!reject.size) return;
  // A full step can turn a steep crater wall over. Backtrack only the
  // implicated corners and validate the combined, rounded positions again.
  for(const v of reject){
   const p=xyz(mesh,v),old=moves.get(v);
   const half=add(p,mul(sub(old,p),0.5)).map(Math.fround);
   const d=length(sub(half,p));
   if(pass<3 && d>0 && d<length(sub(old,p))){
    moves.set(v,half);stats.reducedSteps++;
   } else {moves.delete(v);stats.foldBlocked++;}
  }
 }
 if(moves.size) throw Error('Kein stabiler überlappungsfreier Vorschlag. Kleinere Zone wählen.');
}
function separate(mesh,selected) {
 const rest=new Set(selected),components=[];
 for(const seed of selected){
  if(!rest.delete(seed))continue;
  const faces=[seed];
  for(let i=0;i<faces.length;i++) for(let k=0;k<3;k++) {
   const g=otherFace(mesh,faces[i],k);if(g>=0 && rest.delete(g)) faces.push(g);
  }
  components.push(faces);
 }
 return components;
}
// Keep or omit a complete depression, including its already verified skirt.
// A pointwise depth cutoff would introduce a ledge partway up the crater.
function filterFillBasins(mesh,patch,field,sensitivity,stats){
 const active=[...field.keys()].filter(v=>field.get(v).weight>0);
 const byDepth=(a,b)=>field.get(b).d-field.get(a).d || a-b;
 active.sort(byDepth);
 const owners=new Map(),peaks=[];
 for(const v of active){
  if(owners.has(v))continue;
  const entry=field.get(v),plateau=[v];
  // Assign an entire level floor together. Its face/vertex insertion order
  // must not split an equal-depth crater into several tiny apparent basins.
  owners.set(v,null);
  let uphill=-1,steepest=0,noise=entry.noise;
  for(let i=0;i<plateau.length;i++){
   const current=field.get(plateau[i]);noise=Math.max(noise,current.noise);
   for(const w of patch.neighbors.get(plateau[i])){
    const other=field.get(w);if(!other || !other.weight)continue;
    if(other.d===entry.d && !owners.has(w)){owners.set(w,null);plateau.push(w);}
    if(other.d<=entry.d)continue;
    const distance=length(sub(other.p,current.p));if(!distance)continue;
    const slope=(other.d-current.d)/distance;
    if(slope>steepest || (slope===steepest && w<uphill)){uphill=w;steepest=slope;}
   }
  }
  let basin=owners.get(uphill);
  if(!basin){basin={depth:entry.d,noise,area:0};peaks.push(basin);}
  for(const w of plateau){
   owners.set(w,basin);
   if(entry.d<basin.depth*.5)continue;
   // One third of the incident face areas estimates the physical area of the
   // half-depth core independent of units and mesh density.
   for(let j=mesh.offsets[w];j<mesh.offsets[w+1];j++){
    const f=mesh.inc[j];basin.area+=(mesh.areas?mesh.areas[f]:length(normalAt(mesh,f))*.5)/3;
   }
  }
 }
 for(const basin of peaks){
  const radius=Math.sqrt(basin.area/Math.PI);
  // At low sensitivity a crater must stand out from both the surrounding
  // surface-fit uncertainty and its own physical footprint.
  basin.keep=basin.depth>(1-sensitivity)*Math.max(radius*.5,2.5*basin.noise);
  if(basin.keep)stats.sensitivityAcceptedBasins++;
  else stats.sensitivitySkippedBasins++;
 }
 for(const [v,basin] of owners)if(!basin.keep)field.delete(v);
}
function empty(reason) {
 return {vertices:new Uint32Array(),positions:new Float32Array(),zones:{inner:new Uint32Array(),transition:new Uint32Array(),fixed:new Uint32Array()},shape:'unbestimmt',stats:{moved:0},reasonCode:'selection',reason};
}
// On well-fitted surfaces the old depth threshold includes a scale-dependent
// floor. A finer setting can resolve a compact depression below this floor if
// the measured reference error is smaller. Classify the same basins at all
// fine settings, then threshold their peaks so an accepted basin stays whole.
function fineFillBasins(mesh,patch,field,fit,ref,sensitivity){
 const errors=[];
 for(const p of sampleLimit(ref.points,4096)){
  const q=fit.project(p);if(q&&Number.isFinite(q.d))errors.push(Math.abs(q.d));
 }
 if(errors.length<12)return;
 errors.sort((a,b)=>a-b);
 const uncertainty=Math.max(fit.error*2.7,errors[Math.floor(.90*(errors.length-1))]*2);
 if(uncertainty>=fit.noise)return;
 const threshold=Math.max(uncertainty,fit.noise/(sensitivity>2?3:2)),candidates=new Set();
 for(const [v,s] of field){
  if(s.weight>0||s.d<=threshold)continue;
  const quantization=2**-22*s.p.reduce((sum,x,k)=>sum+Math.abs(x*s.dir[k]),0);
  if(s.d>quantization)candidates.add(v);
 }
 const rest=new Set(candidates);
 for(const seed of rest){
  rest.delete(seed);const region=[seed],rim=new Set();let peak=seed,closed=true;
  for(let i=0;i<region.length;i++){
   const v=region[i];if(field.get(v).d>field.get(peak).d)peak=v;
   for(const w of patch.neighbors.get(v)){
    if(rest.delete(w)){region.push(w);continue;}
    const adjacent=field.get(w);
    if(patch.layers.get(w)===0||patch.locked.has(w)||adjacent?.weight>0||
       adjacent?.d>threshold&&!candidates.has(w))closed=false;
    if(!adjacent||adjacent.d<=threshold)rim.add(w);
   }
  }
  const bottom=field.get(peak);
  if(!closed||region.length<3||bottom.d<=Math.max(uncertainty,fit.noise/sensitivity))continue;
  const resolved=region.some(w=>{
   for(let j=mesh.offsets[w];j<mesh.offsets[w+1];j++)
    if(triangle(mesh,mesh.inc[j]).every(id=>candidates.has(id)))return true;
   return false;
  });
  if(!resolved)continue;
  const [u,v]=axes(bottom.dir),angles=[];
  let maxRadius=0,minRadius=Infinity;
  for(const w of rim){
   const p=patch.points.get(w),q=fit.project(p);
   if(!q||dot(q.dir,bottom.dir)<.90){closed=false;break;}
   const d=sub(p,bottom.p),x=dot(d,u),y=dot(d,v),r=Math.hypot(x,y);
   maxRadius=Math.max(maxRadius,r);minRadius=Math.min(minRadius,r);angles.push(Math.atan2(y,x));
  }
  if(!closed||angles.length<6||maxRadius>3.5*minRadius)continue;
  angles.sort((a,b)=>a-b);
  if(angles.some((a,i)=>a-(i?angles[i-1]:angles.at(-1)-2*Math.PI)>Math.PI*.6))continue;
  for(const w of region){const s=field.get(w);s.weight=1-(threshold/s.d)**2;}
 }
}
// Validate the quantized point proposal in place. Simple fine-detail filling
// and the normal point tools share wall, crease and intersection checks.
function guardLift(mesh,moves,stats,{wallProtection=true,strictWall=false,localVertices,report=()=>{},sharedBudget}={}){
 if(!moves.size)return;
 const budget=sharedBudget||{left:12000000,angles:4000000};
 if(!spatial)throw Error('Räumliche Reparaturprüfung fehlt.');
 report(.53,'Wandstärken und Abstände prüfen');
 if(wallProtection) guardWalls(mesh,moves,budget,stats);
 if(strictWall===true||strictWall?.size)guardFaceClearance(mesh,moves,strictWall,stats,budget);
 report(.65,'Lokale Kantenwinkel prüfen');
 const goals=new Map(moves);
 if(localVertices?.size)scaleLocalBasins(mesh,moves,localVertices,budget);
 limitCreases(mesh,moves,stats,budget);relaxSafeSteps(mesh,moves,goals);
 limitCreases(mesh,moves,stats,budget);
 report(.82,'Gemeinsame Verschiebungen auf Überschneidungen prüfen');
 guardFaces(mesh,moves,budget,stats);
 report(.95,'Endgültige Winkel und Verschiebungen messen');
 const audit=edgeAngles(mesh,moves,budget);stats.angles=audit.report;
 if(audit.reject.size){moves.clear();stats.angleRejected=true;}
}
function preview(group,selected,options={},progress) {
 let previous=-Infinity;
 function report(fraction,stage){
  if(progress && fraction>=previous+.015){previous=fraction;progress(fraction,stage);}
 }
 report(0,'Zusammenhängende Reparaturzonen bestimmen');
 const tool=options.tool??'fill',strength=options.strength??0.85,maxMove=options.maxMove??0.5;
 if(!['fill','remove','smooth','reconstruct','tube'].includes(tool) || !Number.isFinite(strength) || strength<0 || strength>1 || !(maxMove>0 && Number.isFinite(maxMove))) throw Error('Ungültige Reparaturparameter.');
 const fillSensitivity=tool==='fill'?(options.fillSensitivity??1):1;
 if(!Number.isFinite(fillSensitivity)||fillSensitivity<0||fillSensitivity>3)throw Error('Füllempfindlichkeit muss zwischen 0 und 3 liegen.');
 if(!selected.length) return empty('Zuerst eine Reparaturzone auswählen.');
 if(selected.length>100000) throw Error('Maximal 100.000 Dreiecke pro lokaler Vorschau. Zone verkleinern.');
 const selection=new Set(selected);
 for(const f of selection) if(!Number.isInteger(f)||f<0||f>=group.idx.length/3) throw Error('Ungültige Face-ID.');
 const mesh=incidence(group);if(!mesh.bounds)mesh.bounds=wholeBounds(mesh);
 const locked=new Set(options.lockedVertices??group.lockedVertices??[]),settings={...options,locked,budget:{support:2500000,charts:3000000,profiles:36000000}};
 const zones={inner:new Set(),transition:new Set(),fixed:new Set()},shapes=new Set();
 const moves=new Map(),localVertices=new Set(),stats={moved:0,wallBlocked:0,foldBlocked:0,reducedSteps:0,uncertainPatches:0,maxDisplacement:0,maxFitError:0,maxNoiseFloor:0,localChartsTried:0,localReferenceFits:0,localChartsAccepted:0,localFixedVertices:0,deepestDeficit:0,highestExcess:0};
 if(fillSensitivity<1){stats.sensitivityAcceptedBasins=0;stats.sensitivitySkippedBasins=0;}
 let processed=0,allFixed=true;
 for(const faces of separate(mesh,selection)){
  const base=processed/selection.size,part=faces.length/selection.size;processed+=faces.length;
  report(.04+.46*base,'Gesunde Umgebung und Sollfläche anpassen');
  const component=new Set(faces);
  const patch=makePatch(mesh,faces,component,settings);
  if([...patch.points.keys()].every(v=>patch.layers.get(v)===0 || patch.locked.has(v))){
   for(const v of patch.points.keys())zones.fixed.add(v);
   stats.uncertainPatches++;continue;
  }
  allFixed=false;
  const ref=support(mesh,patch,selection,settings);
  const fit=tool==='tube'?fitTube(mesh,patch,ref):fitSurface(ref,settings);
  let local;
  if(!fit && tool==='fill'){
   const showFit=t=>report(.04+.46*(base+part*(.2+.8*t)),'Örtliche Kraterränder und Gegenproben prüfen');
   local=localFillCharts(mesh,patch,stats,settings,showFit);
   if(fillSensitivity>1&&!local.size&&settings.budget.charts>0)
    local=localFillCharts(mesh,patch,stats,settings,showFit,Math.min(1,fillSensitivity-1));
   if(local.size)shapes.add('lokal abgestützte Vertiefungen');
  }
  if(fit){
   shapes.add(fit.shape);
   if(fit.stations){stats.tubeStations=(stats.tubeStations||0)+fit.stations;stats.ovalSections=(stats.ovalSections||0)+fit.ovalSections;}
   stats.maxFitError=Math.max(stats.maxFitError,fit.error);stats.maxNoiseFloor=Math.max(stats.maxNoiseFloor,fit.noise);
  } else if(!local?.size)stats.uncertainPatches++;
  const field=new Map();
  for(const [v,p] of patch.points){
   const layer=patch.layers.get(v)??3;
   if(layer===0 || patch.locked.has(v)){zones.fixed.add(v);continue;}
   const sample=local?local.get(v):fit?.project(p);
   if(local&&!sample){stats.localFixedVertices++;zones.fixed.add(v);continue;}
   (layer<=2?zones.transition:zones.inner).add(v);
   if(!sample)continue;
   let d=sample.d;
   stats.deepestDeficit=Math.max(stats.deepestDeficit,d);stats.highestExcess=Math.max(stats.highestExcess,-d);
   const noise=local?0:Math.max(fit.noise,sample.noise||0);
   if(local)stats.maxNoiseFloor=Math.max(stats.maxNoiseFloor,sample.noise);
   if(d===0 || (tool==='fill'&&d<=0) || (tool==='remove'&&d>=0))continue;
   const weight=Math.max(0,1-(noise/d)**2);
   if(tool==='smooth'){
    // Small detail only. No tangential averaging or curvature-driven contraction.
    let spacing=0;for(const w of patch.neighbors.get(v)) spacing+=length(sub(p,patch.points.get(w)));
    spacing/=patch.neighbors.get(v).size;
    if(Math.abs(d)>spacing*0.6)continue;
    d*=0.5;
   }
   const taper=layer===1?0.35:layer===2?0.75:1;
   field.set(v,{d,p,weight,taper,dir:sample.dir,noise:Math.max(noise,sample.noise||0)});
  }
  // Spread evidence along a three-ring neighborhood only on the same side of
  // the fitted surface. Each receiving vertex keeps its own direction and
  // target. This lets points near the noise floor follow a confirmed crater.
  for(const fraction of [.8,.7,.5]){
   const next=new Map();
   for(const [v,s] of field){
    let w=s.weight;
    for(const n of patch.neighbors.get(v)){
     const adjacent=field.get(n);
     if(adjacent && s.d*adjacent.d>0)w=Math.max(w,adjacent.weight*fraction);
    }
    next.set(v,w);
   }
   for(const [v,w] of next)field.get(v).weight=w;
  }
  if(fillSensitivity<1)filterFillBasins(mesh,patch,field,fillSensitivity,stats);
  if(fillSensitivity>1&&fit){
   fineFillBasins(mesh,patch,field,fit,ref,Math.min(2,fillSensitivity));
   // Preserve the published 200% solution before testing even shallower
   // connected basins against the same independently measured collar error.
   if(fillSensitivity>2)fineFillBasins(mesh,patch,field,fit,ref,fillSensitivity);
  }
  for(const [v,entry] of field){
   const {p,d,weight,taper}=entry,sample=entry;if(weight===0)continue;
   let move=clamp(d*strength*taper*weight,-maxMove,maxMove);
   let dest=add(p,mul(sample.dir,move)).map(Math.fround);
   // Float32 quantization can overshoot the requested physical cap.
   let dist=length(sub(dest,p));
   if(dist>maxMove){
    dest=add(p,mul(sample.dir,move*maxMove/dist*0.99999)).map(Math.fround);
    dist=length(sub(dest,p));
   }
   if(dist>0 && dist<=maxMove && dest.every(Number.isFinite)){moves.set(v,dest);if(local)localVertices.add(v);}
  }
 }
 // Contacts between disconnected fans at a single vertex are never movable.
 for(const v of zones.fixed){moves.delete(v);zones.inner.delete(v);zones.transition.delete(v);}
 const proposedMoves=moves.size;
 guardLift(mesh,moves,stats,{wallProtection:options.wallProtection!==false,strictWall:tool==='remove'&&options.wallProtection!==false,localVertices,report});
 const vertices=Uint32Array.from([...moves.keys()].sort((a,b)=>a-b)),positions=new Float32Array(vertices.length*3);
 for(let j=0;j<vertices.length;j++){
  const v=vertices[j],p=moves.get(v);positions.set(p,j*3);
  stats.maxDisplacement=Math.max(stats.maxDisplacement,length(sub(p,xyz(mesh,v))));
 }
 stats.moved=vertices.length;
 for(const k of Object.keys(zones))zones[k]=Uint32Array.from(zones[k]);
 const uncertain=tool==='tube'?'Rohrquerschnitte nicht eindeutig. Einen länglichen Abschnitt mit genügend Umfang und beiden gesunden Enden markieren.':'Gesunder Rand liefert keine eindeutige Sollfläche.';
 let reason='',reasonCode;
 if(!vertices.length){
  if(stats.angleRejected){reasonCode='protection';reason='Vorschau wegen neuer Knicke verworfen.';}
  else if(tool==='fill'&&allFixed){reasonCode='fixed';reason='Alle Punkte liegen im fixierten Rand oder an geschützten Kanten. Die Auswahl rund um den Krater verbreitern, damit ein innerer Arbeitsbereich entsteht.';}
  else if(proposedMoves){reasonCode='protection';reason='Vertiefungen erkannt. Die Schutzprüfungen erlauben hier keinen sicheren Hub.';}
  else if(stats.localBudgetLimited){reasonCode='budget';reason='Prüfbudget für örtliche Referenzflächen erreicht. Einen kleineren Bereich um einen Krater markieren.';}
  else if(stats.sensitivitySkippedBasins>0 && !stats.sensitivityAcceptedBasins){reasonCode='sensitivity';reason='Die erkannten Vertiefungen liegen unter der eingestellten Füllempfindlichkeit. Empfindlichkeit erhöhen.';}
  else if(stats.localChartsAccepted){reasonCode='protection';reason='Vertiefungen erkannt. Die Schutzprüfungen erlauben hier keinen sicheren Hub.';}
  else if(!shapes.size && stats.localReferenceFits){reasonCode='noDeficit';reason='Örtliche Sollflächen gefunden, aber kein sicherer positiver Hub. Einen einzelnen Krater mit umliegender gesunder Schulter markieren.';}
  else if(!shapes.size && stats.localChartsTried){reasonCode='reference';reason='Keine rundum belegte Sollfläche. Einen einzelnen Krater mit umliegender gesunder Schulter markieren.';}
  else if(!shapes.size){reasonCode='reference';reason=uncertain;}
  else{reasonCode='noDeficit';reason=tool==='fill'?'Keine sicher anhebbaren Vertiefungen in dieser Auswahl.':'Keine sicher verschiebbaren Punkte für dieses Werkzeug.';}
 }
 report(1,'Vorschau ausgewertet');
 return {vertices,positions,zones,shape:[...shapes].join(' / ')||'unbestimmt',stats,reason,...(reasonCode?{reasonCode}:{})};
}
function tubeModel(group,selected,options={}){
 if(!selected.length || selected.length>100000)return null;
 const mesh=incidence(group),s=new Set(selected);
 for(const f of s)if(!Number.isInteger(f)||f<0||3*f>=mesh.idx.length)return null;
 const regions=separate(mesh,s);if(regions.length!==1)return null;
 const settings={...options,locked:new Set(options.lockedVertices||[]),budget:{support:2500000}};
 const patch=makePatch(mesh,regions[0],s,settings);
 return fitTube(mesh,patch,support(mesh,patch,s,settings));
}
const api={preview,tubeModel,guardLift,edgeAngles,clearanceHull,clearanceOverlap};root.SurfaceFit214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
