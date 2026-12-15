/* Automatic reconstruction of a damaged height field in a local frame.
 * All coordinates in a chart are in units of its local sampling pitch.
 * Discovery has no access to colors, camera, model name or test landmarks. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Mesh=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const Round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const {dot,cross,unit,norm,add,point,tri,quant}=S;
const R=Round.flankGeometry;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const mean=q=>q.reduce((a,p)=>add(a,p,1/q.length),[0,0,0]);
const orient=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));
const quality=t=>2*Math.sqrt(3)*norm(orient(t))/t.reduce((s,p,i)=>s+norm(sub(p,t[(i+1)%3]))**2,0);
const key=(a,b)=>a<b?a+'/'+b:b+'/'+a;
const reject=(s,k)=>{s.reasons[k]=(s.reasons[k]||0)+1;return null;};

// A sharp edge by itself is not evidence of damage. Seek several
// independent changes of slope, in both directions of the normal.
function seeds(g,sensitivity,stats){
 const {idx,areas,neighbors,normals:n,offsets,inc}=g;
 const score=new Float32Array(g.vertices),order=[];
 const gate=.95+.012*sensitivity;
 for(let v=0;v<g.vertices;v++){
  const start=offsets[v],end=offsets[v+1],count=end-start;
  if(count<4||count>15)continue;
  let bends=0,total=0;
  for(let i=start;i<end;i++){
   const k=3*inc[i],h=neighbors[k+(idx[k]===v?0:idx[k+1]===v?1:2)];
   if(h<0||!areas[inc[i]]){bends=0;break;}
   const j=h*3,d=n[k]*n[j]+n[k+1]*n[j+1]+n[k+2]*n[j+2];
   if(d<gate){bends++;total+=1-d;}
  }
  if(bends>=3)score[v]=total/count;
 }
 // Round-robin spatial buckets let different parts compete for work.
 const bins=new Map(),scale=g.bounds.slice(0,3).map((lo,i)=>12/(g.bounds[i+3]-lo||1));
 let count=0;
 for(let v=0;v<g.vertices;v++)if(score[v]){
  let dominant=true;
  for(let j=offsets[v];dominant&&j<offsets[v+1];j++)for(let k=0;k<3;k++){
   const w=idx[3*inc[j]+k];
   if(score[w]>score[v]||score[w]===score[v]&&w<v){dominant=false;break;}
  }
  if(!dominant)continue;
  let bin=0;
  for(let i=0;i<3;i++)bin=bin*13+Math.floor((g.xyz[v*3+i]-g.bounds[i])*scale[i]);
  if(!bins.has(bin))bins.set(bin,[]);
  const list=bins.get(bin);
  if(list.length===64){list.sort((a,b)=>score[b]-score[a]);list.length=32;}
  list.push(v);count++;
 }
 const lists=Array.from(bins.values(),q=>q.sort((a,b)=>score[b]-score[a]));
 for(let i=0;i<32&&order.length<3200;i++)for(const q of lists){
  if(q.length>i&&order.length<3200)order.push(q[i]);
 }
 stats.seeds=count;stats.limited=count>order.length;
 return order;
}

// Work only on topological neighbors. A close parallel part cannot become
// a sample of the reference. The two support bands share no vertices.
function neighborhood(g,seed,steps){
 const level=new Map([[seed,0]]),ids=[seed],faces=new Set(),lengths=[];
 for(let i=0;i<ids.length;i++){
  const v=ids[i],d=level.get(v);
  if(d>=steps)break;
  if(g.offsets[v+1]-g.offsets[v]>24)return null;
  for(const f of fan(g,v)){
   if(faces.has(f))continue;
   faces.add(f);
   if(!g.areas[f]||faces.size>780)return null;
   for(const w of tri(g,f))if(!level.has(w)){
    level.set(w,d+1);ids.push(w);
    if(d>=steps-3)lengths.push(norm(sub(point(g,v),point(g,w))));
   }
  }
 }
 if(lengths.length<24)return null;
 const pitch=quant(lengths),start=steps-3;
 if(!(pitch>0&&quant(lengths,.1)>.25*pitch&&quant(lengths,.9)<3*pitch))return null;
 const outer=[],bands=[[],[]];
 for(const v of ids)if(level.get(v)>=start)bands[level.get(v)<start+2?0:1].push(v);
 for(const f of faces)if(tri(g,f).every(v=>level.get(v)>=start))outer.push(f);
 if(outer.length<24||bands.some(b=>b.length<16))return null;
 const N=unit(outer.reduce((s,f)=>add(s,normal(g,f)),[0,0,0]));
 if(norm(N)<.9)return null;
 const a=unit(cross(N,Math.abs(N[0])<.8?[1,0,0]:[0,1,0])),b=cross(N,a),origin=point(g,seed);
 const points=new Map();
 for(const v of ids){
  const u=sub(point(g,v),origin);
  points.set(v,[dot(u,a)/pitch,dot(u,b)/pitch,dot(u,N)/pitch]);
 }
 const q=v=>points.get(v);
 for(const band of bands){
  const angles=band.map(v=>Math.atan2(q(v)[1],q(v)[0])).sort((x,y)=>x-y);
  if(angles.some((angle,i)=>(angles[i+1]??(angles[0]+2*Math.PI))-angle>1.3))return null;
 }
 return {seed,level,ids,outer,bands,N,a,b,origin,pitch,q,start};
}
function quadratic(g,c){
 const {bands,q,N,outer}=c;
 if(outer.some(f=>dot(normal(g,f),N)<.49))return null;
 const models=bands.map(b=>R.fitQuadratic(b.map(q)));
 if(models.some(m=>!m))return null;
 const value=(m,[x,y])=>m[0]+m[1]*x+m[2]*y+m[3]*x*x+m[4]*x*y+m[5]*y*y;
 const errors=[];
 for(let i=0;i<2;i++)for(const v of bands[i]){
  const p=q(v);
  errors.push(Math.abs(value(models[1-i],p)-p[2]));
 }
 const noise=quant(errors,.9);
 if(!(noise<.075&&quant(errors,.98)<.15))return null;
 const m=models[0].map((x,i)=>(x+models[1][i])*.5);
 const curvature=Math.max(Math.abs(m[3]),Math.abs(m[4]),Math.abs(m[5]));
 if(curvature>.14)return null;
 return {kind:curvature<.0015?'plane':'curved',noise,
  height:p=>value(m,p),disagreement:p=>Math.abs(value(models[0],p)-value(models[1],p))};
}
// Two planar flanks are not enough. Require actual shared crease edges
// on opposite sides, with the same convex orientation and line of intersection.
function ridge(g,c){
 const {outer,N,a,b,q,origin,pitch}=c;
 const first=normal(g,outer[0]);
 let second=first;
 for(const f of outer)if(dot(normal(g,f),first)<dot(second,first))second=normal(g,f);
 if(dot(first,second)>.82||dot(first,second)<-.48)return null;
 const sets=[[],[]],side=new Map();
 for(const f of outer){
  const n=normal(g,f),i=dot(n,first)>dot(n,second)?0:1;
  sets[i].push(f);side.set(f,i);
 }
 const planes=[];
 for(const fs of sets){
  if(fs.length<10)return null;
  const n=unit(fs.reduce((v,f)=>add(v,normal(g,f)),[0,0,0]));
  const t=dot(n,N);
  if(t<.34||fs.some(f=>dot(n,normal(g,f))<.998))return null;
  const offsets=fs.flatMap(f=>Array.from(tri(g,f),v=>dot(n,sub(point(g,v),origin))/pitch));
  const h=quant(offsets);
  if(offsets.some(z=>Math.abs(z-h)>.022))return null;
  planes.push(([x,y])=>(h-x*dot(n,a)-y*dot(n,b))/t);
 }
 const diff=p=>planes[0](p)-planes[1](p);
 const along=unit([diff([0,1])-diff([0,0]),diff([0,0])-diff([1,0]),0]);
 const hits=[0,0];
 for(const f of outer){
  const i=side.get(f);
  for(let k=0;k<3;k++){
   const v=g.idx[3*f+k],p=q(v);
   if(planes[i](p)>planes[1-i](p)+.035)return null;
   if(i===0&&side.get(g.neighbors[3*f+k])===1){
    const w=q(g.idx[3*f+(k+1)%3]);
    if(Math.max(Math.abs(diff(p)),Math.abs(diff(w)))>.04)return null;
    const s=dot(along,p);
    if(Math.abs(s)>1)hits[Number(s>0)]++;
   }
  }
 }
 if(hits.some(n=>n<1))return null;
 return {kind:'edge',noise:.003,diff,along,height:p=>Math.min(planes[0](p),planes[1](p)),disagreement:()=>0};
}

function defect(g,c,model,sensitivity,stats){
 const {seed,q,N,level,start,pitch}=c;
 const delta=v=>model.height(q(v))-q(v)[2];
 const sign=Math.sign(delta(seed));
 const cutoff=Math.max(.035,2.4*model.noise);
 if(!(Math.abs(delta(seed))>Math.max(cutoff*2,.30-.06*sensitivity)))return null;
 if(model.kind==='edge'&&sign<0)return null;
 const inner=new Set([seed]),set=new Set();
 for(const v of inner){
  if(level.get(v)>=start-1||inner.size>64)return null;
  for(const f of fan(g,v)){
   if(dot(N,normal(g,f))<.12)return null;
   set.add(f);
   for(const w of tri(g,f)){
    const d=sign*delta(w);
    if(!(d>=-cutoff&&d<start&&model.disagreement(q(w))<Math.max(.035,cutoff)))return null;
    if(d>cutoff)inner.add(w);
   }
  }
 }
 if(inner.size<3||set.size>152)return null;
 const disk=R.boundaryDisk(g,set);
 if(!disk||disk.ring.some(v=>inner.has(v))||disk.vertices.size!==inner.size+disk.ring.length)return null;
 const rim=disk.ring.map(v=>point(g,v)),o=mean(rim);
 const r=quant(rim.map(p=>norm(sub(p,o))));
 if(sign<0){
  // A rounded boss usually falls off monotonically away from its
  // center. Do not remove it on the basis of steep flanks alone.
  const mid=mean([...inner].map(q));
  const rows=[...inner].map(v=>({r:Math.hypot(q(v)[0]-mid[0],q(v)[1]-mid[1]),z:-delta(v)}));
  let irregular=0;
  for(const a of rows)for(const b of rows){
   if(b.r>a.r+.25&&b.z>a.z+.15)irregular++;
  }
  if(irregular<2)return reject(stats,'designed');
 }
 const shifts=[...inner].map(v=>sign*delta(v)),peak=Math.max(...shifts);
 if(peak*pitch>1.5*r||quant(shifts,.2)>.86*peak)return reject(stats,'designed');
 // Exclude constant-depth bottoms, repeated slopes and smooth embossings.
 // A jagged rim alone cannot override a planar floor.
 if(Basin.planarFloor(g,{set,N,o,r},sign))return reject(stats,'designed');
 let rough=0,both=0;
 const faces=new Set(set),exterior=new Set();
 for(const f of set){
  for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(h<0)return null;
   if(!set.has(h)){faces.add(h);exterior.add(h);continue;}
   if(h<f||dot(normal(g,f),normal(g,h))>.90)continue;
   rough++;
   const other=tri(g,h).find(v=>!tri(g,f).includes(v));
   if(other!==undefined&&sign*dot(normal(g,f),sub(point(g,other),point(g,g.idx[3*f])))<-.03*pitch)both++;
  }
 }
 if(rough<4||both<2||rough-both<2)return reject(stats,'designed');
 // Verify all sides of the actual seam. A channel leaving the zone or a
 // missing arc of reference must never be treated as a blind pit.
 let left=false,right=false;const anchors=[];
 for(const v of disk.ring){
  if(model.diff){
   const d=model.diff(q(v));
   if(Math.abs(d)<.035)anchors.push(dot(model.along,q(v)));
   if(d<-.15)left=true;
   if(d>.15)right=true;
  }
  for(const f of fan(g,v))faces.add(f);
 }
 if(model.diff&&(!left||!right||anchors.length!==2||anchors[0]*anchors[1]>=0))return reject(stats,'ridge');
 for(const f of exterior){
  if(dot(N,normal(g,f))<.25)return null;
  for(const v of tri(g,f))if(!level.has(v)||Math.abs(delta(v))>cutoff*1.6)return null;
 }
 return {c,model,inner,set,sign,r,delta,ring:disk.ring,faces,peak};
}
function prepare(g,opt,progress=()=>{}){
 const stats={seeds:0,limited:false,reasons:{},examined:0},start=performance.now();
 const list=seeds(g,opt.fillSensitivity??1,stats),sites=[],faces=new Set(),covered=new Set();
 for(let i=0;i<list.length;i++){
  if((i&63)===0)progress(i/list.length,'Ebenen, Kanten und gekrümmte Flächen vergleichen');
  const v=list[i];if(covered.has(v))continue;
  if(sites.length>=192||faces.size>=40000){stats.limited=true;break;}
  stats.examined++;
  for(const steps of [7,10]){
   const c=neighborhood(g,v,steps);
   if(!c)continue;
   const model=quadratic(g,c)||ridge(g,c);
   if(!model)continue;
   const site=defect(g,c,model,opt.fillSensitivity??1,stats);
   if(!site||site.peak*c.pitch>opt.maxMove||(site.sign<0&&!opt.repairExcess))continue;
   for(const f of site.faces)faces.add(f);
   for(const w of site.inner)covered.add(w);
   // Keep only an index and a scale between the two worker requests.
   const profile=site.sign<0?[...site.inner].map(v=>-site.delta(v)).sort((a,b)=>a-b):null;
   sites.push({seed:v,steps,profile});break;
  }
 }
 // Identical reliefs at different locations are likely deliberate.
 // Keep both instances, including the first one encountered.
 const bumps=sites.filter(s=>s.profile);
 for(let i=0;i<bumps.length;i++)for(let j=0;j<i;j++){
  const a=bumps[i],b=bumps[j];
  if(a.profile.length===b.profile.length&&a.profile.every((z,k)=>Math.abs(z-b.profile[k])<.025)){
   a.repeated=b.repeated=true;
  }
 }
 stats.formSearchMs=performance.now()-start;
 return {sites,faces:Uint32Array.from(faces).sort(),stats};
}

// Split a crossing edge exactly once for both incident triangles. A
// split on the fixed seam is forbidden. On a smooth patch a poor internal
// diagonal can instead be flipped without changing the boundary.
function buildPatch(g,site,opt){
 const {c,model,inner,set,delta,sign}=site,{N,pitch,q}=c;
 const ids=new Map(),cuts=new Map(),keys=[],verts=[],children=[],parents=[];
 let max=0,flips=0;
 const strength=opt.deepStrength;
 function target(v){
  if(ids.has(v))return ids.get(v);
  const old=point(g,v);
  const p=inner.has(v)?add(old,N,pitch*strength*delta(v)).map(Math.fround):old;
  max=Math.max(max,norm(sub(p,old)));
  keys.push(v);verts.push(p);ids.set(v,verts.length-1);return verts.length-1;
 }
 function cut(a,b){
  const k=key(a,b);
  if(cuts.has(k))return cuts.get(k);
  if(!inner.has(a)&&!inner.has(b))return -1;
  const u=model.diff(q(a)),v=model.diff(q(b)),t=u/(u-v);
  if(!(t>.045&&t<.955))return -1;
  const mix=(p,r)=>add(p,sub(r,p),t),old=mix(point(g,a),point(g,b)),p=mix(q(a),q(b));
  const move=(model.height(p)-p[2])*pitch*strength;
  if(!(move>0))return -1;
  const w=add(old,N,move).map(Math.fround);
  max=Math.max(max,norm(sub(w,old)));
  const j=verts.length;cuts.set(k,j);verts.push(w);keys.push(-1);return j;
 }
 const points=t=>t.map(i=>verts[i]);
 const Q=t=>quality(points(t));
 for(const f of set){
  const t=Array.from(tri(g,f)),diff=t.map(v=>model.diff?model.diff(q(v)):0);
  const out=[];
  if(Math.min(...diff)<-.035&&Math.max(...diff)>.035){
   for(const side of [-1,1]){
    const poly=[];
    for(let i=0;i<3;i++){
     const j=(i+1)%3;
     if(side*diff[i]>=-.035)poly.push(target(t[i]));
     if((diff[i]<-.035&&diff[j]>.035)||(diff[i]>.035&&diff[j]<-.035)){
      const id=cut(t[i],t[j]);if(id<0)return null;poly.push(id);
     }
    }
    if(poly.length===3)out.push(poly);
    else if(poly.length===4){
     const [a,b,d,e]=poly;
     const A=[[a,b,d],[a,d,e]],B=[[a,b,e],[b,d,e]];
     out.push(...(Math.min(...A.map(Q))>Math.min(...B.map(Q))?A:B));
    }else return null;
   }
  }else out.push(t.map(target));
  for(const face of out){parents.push(f);children.push(face);}
 }
 if(!(max>0&&max<=opt.maxMove))return null;
 if(!model.diff){
  const sides=new Map(),used=new Set();
  for(let i=0;i<children.length;i++)for(let j=0;j<3&&!used.has(i);j++){
   const t=children[i],a=t[j],b=t[(j+1)%3],d=t[(j+2)%3],k=key(a,b),old=sides.get(k);
   if(!old){sides.set(k,{i,d});continue;}
   if(used.has(old.i)||!inner.has(keys[d])||!inner.has(keys[old.d]))continue;
   const h=old.d,A=[d,h,b],B=[h,d,a];
   if(Math.min(Q(A),Q(B))<Math.min(Q(t),Q(children[old.i]))+.035)continue;
   if(![A,B].every(t=>dot(orient(points(t)),N)>0))continue;
   // The new diagonal must stay on the repaired side at its crossing
   // with the old one. The two piecewise linear disks then remain ordered.
   const cross2=(a,b)=>a[0]*b[1]-a[1]*b[0];
   const p=q(keys[a]),u=sub(q(keys[b]),p),r=q(keys[d]),w=sub(q(keys[h]),r);
   const den=cross2(u,w),s=cross2(sub(r,p),w)/den,z=cross2(sub(r,p),u)/den;
   const from=p[2]+s*u[2],to=r[2]+z*w[2]+strength*((1-z)*delta(keys[d])+z*delta(keys[h]));
   if(!(s>0&&s<1&&z>0&&z<1&&sign*(to-from)>.01))continue;
   children[i]=A;children[old.i]=B;used.add(i);used.add(old.i);flips++;
  }
 }
 for(const t of children){
  const pts=points(t),n=unit(orient(pts));
  if(!(quality(pts)>.10&&dot(n,N)>.18))return null;
 }
 return {set,keys,verts,children,parents,max,flips,cuts:cuts.size,depth:site.peak*pitch};
}

// Check every edge on the unchanged side. A new sharp edge is allowed
// only inside a verified ridge, never at an unrelated transition.
function continuous(g,site,p){
 const rim=new Map(),edges=new Map();
 for(const f of site.set)for(let k=0;k<3;k++){
  const h=g.neighbors[3*f+k];if(site.set.has(h))continue;
  const [a,b]=[g.idx[3*f+k],g.idx[3*f+(k+1)%3]];
  rim.set(key(a,b),{n:normal(g,h),old:normal(g,f)});
 }
 for(const ids of p.children){
  const n=unit(orient(ids.map(i=>p.verts[i])));
  for(let i=0;i<3;i++){
   const a=ids[i],b=ids[(i+1)%3],h=key(a,b),neighbor=edges.get(h);
   if(neighbor){
    const sameLine=v=>p.keys[v]<0||Math.abs(site.model.diff(site.c.q(p.keys[v])))<.035;
    const onRidge=site.model.diff&&sameLine(a)&&sameLine(b);
    if(dot(n,neighbor)<(onRidge?-.48:.5))return false;
   }else edges.set(h,n);
   const other=rim.get(key(p.keys[a],p.keys[b]));
   if(!other)continue;
   const cosine=dot(other.n,n);
   if(cosine<.5||cosine<.8&&cosine<dot(other.n,other.old)-.1)return false;
  }
 }
 return true;
}
// Clip each foreign triangle against the entire prism behind a new face.
// A narrow rib can fit between all centroid and corner rays. The only
// open side of this volume is the shared surface itself.
function entersPrism(src,t,N,margin){
 const n=orient(t),scale=dot(n,N);
 if(!(scale>0))return true;
 let polygon=src;
 for(let i=0;i<3;i++){
  const p=t[i],axis=cross(N,sub(t[(i+1)%3],p)),next=[];
  const dist=v=>dot(axis,sub(v,p))+scale*1e-10;
  for(let j=0;j<polygon.length;j++){
   const a=polygon[j],b=polygon[(j+1)%polygon.length],da=dist(a),db=dist(b);
   if(da>=0)next.push(a);
   if((da<0)!==(db<0))next.push(add(a,sub(b,a),da/(da-db)));
  }
  if(!next.length)return false;
  polygon=next;
 }
 const depths=polygon.map(p=>dot(n,sub(t[0],p))/scale);
 return Math.max(...depths)>margin*1e-9&&Math.min(...depths)<=margin;
}
function clearance(g,site,patch,previous,budget,prior,support){
 const {N,pitch}=site.c,view=N.map(x=>-x);
 // From the repaired side, require space in front and solid backing
 // after removal. Never accept a neighboring part as a rear-wall hit.
 for(const t of patch.children){
  const triangle=t.map(i=>patch.verts[i]),p=mean(triangle);
  const margin=site.sign<0?Math.max(.5*pitch,2*patch.max):Math.max(.35*pitch,patch.max);
  const box=Basin.bounds(site.sign<0?[add(p,N,margin),...triangle,...triangle.map(v=>add(v,view,margin))]:
   [add(p,N,margin),add(p,view,margin)]);
  let clear=true;
  const visit=mesh=>f=>{
   if(mesh===g&&site.set.has(f))return;
   const src=Spatial.points(mesh,f);
   if(Spatial.rayTriangle(p,N,src)<=margin||Spatial.rayTriangle(p,view,src)<=margin||
      (site.sign<0&&entersPrism(src,triangle,N,margin))){
    clear=false;return false;
   }
  };
  if(!Spatial.queryGroup(g,box,visit(g),budget.rays)||!clear)return false;
  if(previous&&(!Spatial.queryGroup(previous,box,visit(previous),budget.rays)||!clear))return false;
 }
 if(site.sign<0){
  // N is the outward reference normal even for a bump. Look into
  // material from every moved corner, including the greatest cut.
  for(let i=0;i<patch.verts.length;i++){
   if(!site.inner.has(patch.keys[i]))continue;
   const p=patch.verts[i],margin=Math.max(.5*pitch,2*patch.max),reach=site.r*12;
   const box=Basin.bounds([p,add(p,view,reach)]);
   let nearest=Infinity,wall=-1;
   if(!Spatial.queryGroup(g,box,f=>{
    if(site.set.has(f))return;
    const h=Spatial.rayTriangle(p,view,Spatial.points(g,f));
    if(h<nearest){nearest=h;wall=f;}
   },budget.rays))return false;
   if(wall<0||nearest<margin||nearest>reach||dot(view,normal(g,wall))<.2||prior.has(wall))return false;
   support.add(wall);
   let clear=true;
   if(previous&&(!Spatial.queryGroup(previous,box,()=>{clear=false;return false;},budget.rays)||!clear))return false;
  }
 }
 if(!Foot.verifyBackedDisk(g,[...site.set],site.faces,N,budget,support))return false;
 return ![...support].some(f=>prior.has(f));
}
function check(g,site,state){
 const {stats,prior,stationary,pos,locked,opt,previous,boxes,budget}=state;
 const {set,faces,c}=site;
 if([...faces].some(f=>prior.has(f))||[...set].some(f=>stationary.has(f))||
    c.outer.some(f=>prior.has(f)))return reject(stats,'reservedFan');
 const i=pos.get(set.values().next().value);
 const same=f=>{
  const j=pos.get(f);
  return j!==undefined&&opt.current[j]===opt.current[i]&&opt.original[j]===opt.original[i];
 };
 if(![...faces].every(same)||opt.current[i]===0xffffffff||opt.original[i]===0xffffffff||
    [...set].some(f=>tri(g,f).some(v=>locked.has(v))))return reject(stats,'protected');
 const patch=buildPatch(g,site,opt);
 if(!patch||!continuous(g,site,patch))return reject(stats,'fold');
 // Reserve the thickness behind cuts for later patches and for the
 // separate-object check in the editor, including isolated small parts.
 const volume=patch.verts.concat([...site.inner].map(v=>point(g,v)));
 if(site.sign<0){
  const margin=Math.max(.5*c.pitch,2*patch.max);
  for(const p of patch.verts)volume.push(add(p,c.N,-margin));
 }
 const box=Basin.bounds(volume);
 if(boxes.some(b=>Basin.overlaps(b,box)))return reject(stats,'conflict');
 if(previous){
  let touched=false;
  if(!Spatial.queryGroup(previous,box,()=>{touched=true;return false;},budget.rays)||touched)return reject(stats,'contact');
 }
 const support=new Set();
 if(!clearance(g,site,patch,previous,budget,prior,support))return reject(stats,'wall');
 const ids=Uint32Array.from(faces).sort(),local={maxMove:opt.maxMove*opt.deepStrength,
  current:ids.map(f=>opt.current[pos.get(f)]),original:ids.map(f=>opt.original[pos.get(f)])};
 const ctx={selected:new Map(Array.from(ids,(f,i)=>[f,i]))};
 let fit;
 try{fit=R.checkedAutomaticPatch(g,ids,local,ctx,patch);}
 catch(error){
  if(!error.geometryValidation)throw error;
  if(/Prüflimit/.test(error.message))stats.limited=true;
  return reject(stats,'contact');
 }
 if(!fit||fit.vertices.length)return reject(stats,'protected');
 return {patch:fit.patch,box,support,metrics:patch};
}
// Less regular sampling can invalidate a topological support band.
// In that case compare two interleaved sets of measured radial profiles.
// Use their lower prediction, bounded by the local slope at the rim.
function radial(m,fixed){
 const sectors=[[],[]];
 for(const p of fixed){
  const k=Math.round(Math.atan2(p[1],p[0])*8/Math.PI);
  sectors[k&1].push(p);
 }
 if(sectors.some(s=>s.length<12))return false;
 const fits=sectors.map(s=>R.fitQuadratic(s));
 if(fits.some(c=>!c))return false;
 const evalAt=(c,x,y)=>c[0]+x*c[1]+y*c[2]+x*x*c[3]+x*y*c[4]+y*y*c[5];
 const values=(x,y)=>fits.map(c=>evalAt(c,x*2.1,y*2.1)/2.1);
 for(const [x,y] of [[0,0],...m.disk.uv]){
  const [a,b]=values(x*.7,y*.7);
  if(!(Math.abs(a-b)<.085))return false;
 }
 if(Math.min(...values(0,0))<=.012)return false;

 const at=m.ref.at;
 m.ref.at=(x,y)=>Math.min(at(x,y)+.025,Math.min(...values(x,y))-.016);
 return true;
}
function apply(g,plan,opt,pos,locked,base,stationary,progress=()=>{}){
 const report=base.stats.depth,start=performance.now();
 const stats={...plan.stats,accepted:0,plane:0,curved:0,edge:0,excess:0,source:0,children:0,cuts:0,flips:0};
 report.forms=stats;
 if(base.faces.length+(base.fit.patch?.parents.length||0)>200000)stats.limited=true;
 else if((plan.sites.length||plan.retry?.length)&&opt.deepStrength>0){
  const prior=new Set(base.faces),boxes=[],extra=[];
  const budget={rays:{left:12000000},walk:500000};
  const state={prior,boxes,budget,stats,stationary,locked,pos,opt,previous:Basin.previousGeometry(g,base)};
  let examined=0;
  for(const entry of plan.sites){
   progress(++examined/(plan.sites.length+1),'Sollflächen, Kanten und Abstände prüfen');
   if(stats.accepted>=96||budget.rays.left<=0||budget.walk<=0){stats.limited=true;break;}
   if(entry.repeated){reject(stats,'designed');continue;}
   if(!Number.isInteger(entry.seed)||entry.seed<0||entry.seed>=g.vertices)continue;
   const c=neighborhood(g,entry.seed,entry.steps);if(!c)continue;
   const model=quadratic(g,c)||ridge(g,c);if(!model)continue;
   const site=defect(g,c,model,opt.fillSensitivity??1,stats);
   if(!site||(site.sign<0&&!opt.repairExcess))continue;
   const fit=check(g,site,state);if(!fit)continue;
   const {patch,box,support,metrics}=fit;
   if((base.fit.patch?.parents.length||0)+stats.children+patch.parents.length>160000){stats.limited=true;break;}
   for(const f of site.faces)prior.add(f);
   for(const f of support)stationary.add(f);
   for(const f of c.outer)stationary.add(f);
   boxes.push(box);extra.push(patch);
   stats.accepted++;stats[model.kind]++;
   if(site.sign<0)stats.excess++;
   stats.source+=patch.replace.length;stats.children+=patch.parents.length;
   stats.flips+=metrics.flips;stats.cuts+=metrics.cuts;
   report.maxShift=Math.max(report.maxShift,metrics.max);
  }
  const b={rays:budget.rays,samples:20000000,pairs:1500000,limited:false};
  const reason=k=>reject(stats,k);
  const retryState={...state,b,reason,reference:radial,edgeCache:new Map()};
  stats.radial=0;
  for(const d of plan.retry||[]){
   if(stats.accepted>=96||b.rays.left<0||b.samples<0||b.pairs<0){stats.limited=true;break;}
   if([...d.set].some(f=>dot(normal(g,f),d.N)<.10))continue;
   const item=Basin.rebuild(g,d,retryState);if(!item)continue;
   const {fit,around,box,support}=item;
   if((base.fit.patch?.parents.length||0)+stats.children+fit.patch.parents.length>160000){stats.limited=true;break;}
   for(const f of around)prior.add(f);
   for(const f of support)stationary.add(f);
   boxes.push(box);extra.push(fit.patch);
   stats.source+=fit.patch.replace.length;stats.children+=fit.patch.parents.length;
   stats.radial++;stats.accepted++;stats.curved++;
   report.maxShift=Math.max(report.maxShift,fit.stats.maxDisplacement);
  }
  stats.limited||=b.limited||b.samples<=0||b.pairs<=0;
  stats.limited||=budget.rays.left<=0||budget.walk<=0;
  base=Basin.combine(base,extra,boxes,report);
 }
 stats.formMs=performance.now()-start;
 for(const [k,v] of Object.entries(stats.reasons))report.reasons[k]=(report.reasons[k]||0)+v;
 report.limited||=stats.limited;base.stats.limited||=stats.limited;
 return base;
}
const api={prepare,apply};
root.SurfaceReconstruct214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
