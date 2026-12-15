/* One bounded pass over tubular sections, shared by brush and model repair. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Arc=root.SurfaceArc214||(typeof require==='function'&&require('./surface-arc-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const {add,dot,cross,unit,norm,point,tri,quant,note}=S;
const clock=()=>performance.now();
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
function box(pts){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const p of pts)for(let k=0;k<3;k++){b[k]=Math.min(b[k],p[k]);b[k+3]=Math.max(b[k+3],p[k]);}
 return b;
}
function closed(g,v){
 const fs=fan(g,v);
 if(fs.length<3||fs.length>32)return false;
 let f=fs[0];
 for(let i=0;i<fs.length;i++){
  const k=tri(g,f).indexOf(v);
  if(k<0)return false;
  f=g.neighbors[3*f+k];if(f<0||f===fs[0]&&i+1!==fs.length)return false;
 }
 return f===fs[0];
}
// Rank a local irregularity, not a clean groove or a uniformly sampled step.
// Require distributed inward residuals and varying slopes in both directions.
function evidence(t){
 const {cuts,r}=t,m=cuts.length,n=cuts[0].radii.length;
 let rough=0,rows=0;const angles=new Set();
 for(let i=1;i<m-1;i++){
  const a=cuts[i].radii;let count=0;
  for(let j=0;j<n;j++){
   const angular=(a[(j+n-2)%n]+a[(j+2)%n])/2-a[j];
   const axial=(cuts[i-1].radii[j]+cuts[i+1].radii[j])/2-a[j];
   if(angular>.009*r&&axial>.012*r){angles.add(j);count++;}
  }
  if(count){rough+=count;rows++;}
 }
 return rows>=3&&angles.size>=4?rough:0;
}
function prepare(g,seeds,marked,progress=()=>{}){
 const start=clock(),b=S.budget(),visited=new Set(),covered=new Set(),tracks=[],faces=new Set();
 let mask=null;
 if(marked){
  if(!(marked instanceof Uint32Array)||marked.length>100000||marked.some(f=>f>=g.faces))throw Error('Ungültige Reparaturmarkierung.');
  mask=new Set(marked);
  // Spread retries over the whole brush footprint, independent of screen order.
  const stride=Math.max(1,Math.ceil(marked.length/160));
  seeds=marked.filter((_,i)=>!(i%stride));
 }
 let attempts=0,fitMs=0,limited=false;
 for(const f of seeds){
  if(visited.has(f)||covered.has(f))continue;
  if(b.work<=0||b.profiles<=0||attempts>=1300||tracks.length>=48||faces.size>=130000){limited=true;break;}
  if(!(attempts++%32))progress(attempts/seeds.length,'Geschlossene Rohrquerschnitte verfolgen');
  visited.add(f);
  const t=S.track(g,f,b);
  if(!t)continue;
  const score=evidence(t);
  if(!score){note(b,'regular');continue;}
  const at=clock(),model=S.fit(t);fitMs+=clock()-at;
  if(!model){note(b,'fit');continue;}
  const local=[...t.faces].filter(id=>!mask||mask.has(id));
  if(local.length<12){note(b,'boundary');continue;}
  if(local.filter(id=>covered.has(id)).length>.6*local.length)continue;
  if(faces.size+local.length>130000){limited=true;continue;}
  for(const id of local){covered.add(id);faces.add(id);}
  tracks.push({model,score,local});
 }
 tracks.sort((a,b)=>b.score-a.score);
 const arcs=[],arcBudget={walk:60000,limited:false};
 for(const {model} of tracks)for(const side of [-1,1]){
  if(arcBudget.walk<=0){limited=true;break;}
  const arc=Arc.follow(g,model,side,arcBudget);
  if(!arc)continue;
  const local=mask?arc.ids.filter(f=>mask.has(f)):arc.ids;
  if(!local.length)continue;
  if(faces.size+local.length>130000){limited=true;continue;}
  for(const f of local)faces.add(f);
  arcs.push({...arc,model});
 }
 return {faces:Uint32Array.from(faces).sort(),tracks,arcs,stats:{reasons:b.reasons,attempts,detected:tracks.length,
  limited:limited||arcBudget.limited||b.work<=0||b.profiles<=0,sectionMs:clock()-start-fitMs,fitMs}};
}
// First hit must be an opposing wall on this very annulus. An interior
// void, unclassified second shell, axial hole or thin sheet vetoes the lift.
function backFace(g,v,s,t,b,forbidden){
 const origin=point(g,v),dir=s.dir.map(x=>-x),reach=3.5*t.r;
 let id=-1,nearest=reach;
 if(!Spatial.queryGroup(g,box([origin,add(origin,dir,reach)]),f=>{
  if(tri(g,f).includes(v))return;
  const h=Spatial.rayTriangle(origin,dir,Spatial.points(g,f));
  if(h<nearest){nearest=h;id=f;}
 },b))return -1;
 if(id<0||!t.faces.has(id)||forbidden.has(id)||!(nearest>1.27*s.rho&&dot(dir,normal(g,id))>.42))return -1;
 b.anchors?.add(id);
 return id;
}
function metric(ps){
 const [a,b,c]=ps,u=add(b,a,-1),v=add(c,a,-1),w=add(c,b,-1),n=cross(u,v),area=norm(n);
 return {n:unit(n),area,q:2*Math.sqrt(3)*area/(dot(u,u)+dot(v,v)+dot(w,w))};
}
function acceptable(a,b){
 return a.area>0&&b.area>=.70*a.area&&b.area<=1.45*a.area&&dot(a.n,b.n)>=.90&&b.q>=.80*a.q;
}
function affected(g,moves){
 const faces=new Set();
 for(const v of moves.keys())for(const f of fan(g,v))faces.add(f);
 return faces;
}
const coords=(g,ids,moves)=>Array.from(ids,v=>moves.get(v)||point(g,v));
// Always use the rounded endpoint and the original face fan as the baseline.
function stabilize(g,moves,prior){
 const faces=Array.from(affected(g,moves),f=>({ids:tri(g,f),a:metric(Spatial.points(g,f))}));
 for(let i=0;i<=12;i++){
  const bad=new Set();
  for(const {ids,a} of faces)if(!acceptable(a,metric(coords(g,ids,moves))))for(const v of ids)if(moves.has(v))bad.add(v);
  if(!bad.size)return true;
  if(i===12)return false;
  for(const v of bad){
   const p=prior?.get(v)||point(g,v),q=add(p,add(moves.get(v),p,-1),.5).map(Math.fround);
   if(q.every((x,j)=>x===p[j])&&!prior)moves.delete(v);else moves.set(v,q);
  }
 }
}
// Even agreeing global profiles can smooth across an intentional local
// contour. Compare opposite measured shoulders on the unwrapped tube.
function shoulder(t,s){
 const n=t.cuts[0].radii.length,x=s.theta*n/(2*Math.PI),y=s.u;
 const at=(u,v)=>{
  if(v<0||v>t.cuts.length-1)return NaN;
  const j=(u+n)%n,a=Math.floor(j),k=Math.min(t.cuts.length-2,Math.floor(v));
  if([t.cuts[k],t.cuts[k+1]].some(c=>c.uncertain[a]||c.uncertain[(a+1)%n]))return NaN;
  const value=c=>c.radii[a]+(j-a)*(c.radii[(a+1)%n]-c.radii[a]);
  return (1-v+k)*value(t.cuts[k])+(v-k)*value(t.cuts[k+1]);
 };
 const pairs=[];
 for(let i=0;i<6;i++){
  const dx=.38*Math.cos(Math.PI*i/6)*n/(2*Math.PI),dy=.38*Math.sin(Math.PI*i/6)*t.r/t.step;
  const r1=at(x+dx,y+dy),r2=at(x-dx,y-dy);
  if(Number.isFinite(r1+r2))pairs.push((r1+r2)*.5-s.rho);
 }
 return pairs.length>=4?quant(pairs,.65):0;
}
function rounded(p,dir,d){
 const q=add(p,dir,d).map(Math.fround);
 // Quantization may round past a strict cap. Keep the nearest component
 // towards the original point in that case, never extend the cap.
 if(norm(add(q,p,-1))<=d)return q;
 const slack=norm(add(q,add(p,dir,d),-1));
 const smaller=add(p,dir,Math.max(0,d-2*slack)).map(Math.fround);
 return norm(add(smaller,p,-1))<=d?smaller:p;
}
// A section's radial residual retains intentional departures from the smooth
// global profile. Interpolate it across the candidate in four directions.
// Do not use a radial sample with multiple intersections, even as a shoulder.
function contourOffset(t,s){
 const n=t.cuts[0].radii.length,x=s.theta*n/(2*Math.PI),delta=s.target-s.rho;
 const signed=delta>0?1:-1;
 if(s.agreement>.024*t.r||Math.abs(delta)<.002*t.r||Math.abs(s.rho-s.observed)>.055*t.r)return 0;
 const j=Math.round(x),i=Math.round(s.u),pairs=[];
 for(const [dx,dy] of [[5,0],[0,1],[4,1],[-4,1]]){
  const pair=[];
  for(const sign of [-1,1]){
   const k=i+sign*dy,a=(j+sign*dx+n)%n,c=t.cuts[k];
   if(!c||c.uncertain[a])break;
   const val=S.deviation(t,k,a);
   if(!Number.isFinite(val))break;
   pair.push(val);
  }
  if(pair.length===2)pairs.push((pair[0]+pair[1])*.5);
 }
 if(pairs.length<3)return 0;
 const target=s.target+.5*s.agreement;
 const local=target+quant(pairs)-s.rho;
 if(signed*local<.002*t.r||pairs.filter(d=>signed*(target+d-s.rho)>0).length<3)return 0;
 // Stay on the near side of both fits and the locally supported surface.
 const amount=Math.min(Math.abs(local),signed*(s.target-s.rho)-(signed<0?s.agreement:0));
 return signed*Math.max(0,amount-.0015*t.r);
}

// Interpolate the radial error of the immediate fan on the curved profile.
// Mean value coordinates reproduce any linear drift (tilt, gentle taper).
function radialOffset(t,s,p,ring,L){
 const ref=a=>a.rho-a.target-.5*a.agreement,around=[];
 for(const q of ring){
  const u=S.sample(t,q);if(!u)return;
  const d=add(q,p,-1),x=dot(t.F.n,d),y=dot(cross(t.F.n,s.dir),d),r=Math.hypot(x,y);
  if(r<.12*L||r>3*L)return;
  around.push({a:Math.atan2(y,x),r,dr:ref(u)-ref(s)});
 }
 around.sort((x,y)=>x.a-y.a);
 const w=new Float64Array(around.length);
 for(let i=0;i<around.length;i++){
  const j=(i+1)%around.length,angle=around[j].a-around[i].a+(j?0:2*Math.PI);
  if(angle>=2.95)return;
  const k=Math.tan(angle/2);
  w[i]+=k/around[i].r;w[j]+=k/around[j].r;
 }
 const offset=around.reduce((v,q,i)=>v+w[i]*q.dr,0)/w.reduce((a,x)=>a+x,0);
 const reserve=.012*L;
 if(Math.abs(offset)<reserve||around.filter(q=>q.dr*offset>0).length<around.length*.5)return;
 return Math.sign(offset)*(Math.abs(offset)-reserve);
}

// Estimate height above a local tangent plane without the central vertex.
// Comparing two robust quadratic fits avoids mistaking ovality, taper or
// curvature of the centre line for a bump. No smoothing across a crease.
function surfaceOffset(g,v,domain,N,L,b){
 const p=point(g,v),U=unit(cross(N,Math.abs(N[0])<.7?[1,0,0]:[0,1,0])),V=cross(N,U);
 const start=fan(g,v),seen=new Set(start),queue=[...start],samples=[],used=new Set([v]);
 let sectors=0;
 for(let i=0;i<queue.length;i++){
  if(--b.walk<=0||i>160)return;
  const f=queue[i];if(dot(normal(g,f),N)<.65)return;
  let expand=false;
  for(const w of tri(g,f)){
   const d=add(point(g,w),p,-1),x=dot(d,U)/L,y=dot(d,V)/L,z=dot(d,N)/L,l=Math.hypot(x,y);
   if(l<2.15)expand=true;
   if(used.has(w)||l<.38||l>3.45)continue;
   used.add(w);
   sectors|=1<<(Math.round(4*Math.atan2(y,x)/Math.PI+8)%8);
   samples.push({row:[1,x,y,x*x,x*y,y*y],z,l});
  }
  if(expand)for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(h<0)return;
   if(domain.has(h)&&!seen.has(h)){queue.push(h);seen.add(h);}
  }
 }
 if(samples.length<13||sectors!==255)return;
 function fit(radius){
  let c;
  const rows=samples.filter(s=>s.l<radius);
  if(rows.length<10)return;
  for(let it=0;it<3;it++){
   const A=new Float64Array(36),y=new Float64Array(6);
   for(const {row,z,l} of rows){
    const error=c?Math.abs(z-row.reduce((r,x,i)=>r+c[i]*x,0)):0;
    const w=1/((1+l*l*.2)*Math.max(1,error/.025));
    for(let i=0;i<6;i++){
     y[i]+=w*z*row[i];
     for(let j=0;j<=i;j++)A[6*i+j]+=w*row[i]*row[j];
    }
   }
   c=S.solve(A,y);
   if(!c||Math.hypot(c[1],c[2])>.55||Math.hypot(c[3],c[4],c[5])>.48)return;
  }
  const scatter=quant(rows.map(({z,row})=>Math.abs(z-row.reduce((r,x,i)=>r+c[i]*x,0))));
  return {z:c[0],scatter};
 }
 const near=fit(2.45),far=fit(3.46);
 if(!near||!far||near.z*far.z<=0)return;
 const m=Math.min(Math.abs(near.z),Math.abs(far.z));
 const noise=Math.max(.006,near.scatter,far.scatter,Math.abs(near.z-far.z)*.5);
 if(m>.48||m<1.6*noise)return;
 return Math.sign(near.z)*(m-noise)*L;
}

// A sharp, bounded depression is not a graph over the wider tangent
// plane. Only approach a convex combination of the intact rim. Every
// edge must rise away from the floor. A flat countersink is excluded.
function floorStep(p,ring,N,L){
 if(ring.length<5||ring.length>10)return;
 const d=ring.map(q=>add(q,p,-1)),h=d.map(q=>dot(q,N));
 const lo=Math.min(...h),hi=Math.max(...h);
 if(lo<.12*L||hi-lo<.25*L||hi>L||d.some(x=>norm(x)>2*L))return;
 const mean=d.reduce((a,x)=>add(a,x,1/ring.length),[0,0,0]);
 if(dot(unit(mean),N)<.5)return;
 return {dir:unit(mean),limit:Math.min(lo*.85,.2*L,norm(mean)*.5)};
}
function exterior(g,previous,fs,p,q,N,ring,b){
 const U=unit(cross(N,add(ring[0],p,-1))),V=cross(N,U),skip=new Set(fs);
 let first=false,last=false;
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,dir=unit(add(add(N,U,2.1*Math.cos(a)),V,2.1*Math.sin(a)));
  const ok=fs.every(f=>dot(normal(g,f),dir)>.05)&&[p,q].every(x=>
   Spatial.clearRay(g,x,dir,skip,b)&&(!previous||Spatial.clearRay(previous,x,dir,null,b)));
  if(b.left<=0)return false;
  if(ok&&last)return true;
  if(!i)first=ok;
  last=ok;
 }
 return first&&last;
}
function polish(g,plan,opt,base,locked,stationary,pos,flat,progress=()=>{}){
 if(!opt.contour||!(opt.deepStrength>0&&opt.deepStrength<=1))return base;
 if(![opt.current,opt.original].every(a=>a instanceof Uint32Array&&a.length===opt.current.length))throw Error('Unvollständige Farbbelege für die Kontur.');
 const report=base.stats.depth,stats=report.contour||(report.contour={up:0,down:0,sections:0,free:0,limited:false});
 if(base.faces.length+(base.fit.patch?.parents.length||0)>200000){
  base.stats.limited=report.limited=stats.limited=true;return base;
 }
 const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
 const previous=Basin.previousGeometry(g,base),reserved=new Set(base.faces);
 const b={left:14000000,walk:1600000,guard:{left:30000000,angles:5000000},reasons:{}};
 const moves=new Map(),floors=new Map(),lower=new Set(),ends=new Set(),walls=new Set();
 const owners=new Map(),bands=flat?[{local:flat}]:plan.tracks;
 for(const {model} of plan.tracks)for(const v of model.ends)ends.add(v);
 let peak=0;
 for(const [index,{model:t,local}] of bands.entries()){
  progress(index/bands.length,'Außenkontur und Gegenflächen vergleichen');
  // A budget stop never commits a partial band.
  const domain=new Set(local),ids=new Set();
  if(domain.size>130000){stats.limited=true;break;}
  for(const f of local)for(const v of tri(g,f))ids.add(v);
  for(const v of ids){
   if(b.left<=0||b.walk<=0||moves.size>=2400){stats.limited=true;break;}
   if(ends.has(v)||locked.has(v)||moves.has(v)||!closed(g,v))continue;
   const fs=fan(g,v),i=pos.get(fs[0]);
   if(i===undefined||i>=opt.current.length||opt.current[i]>0xffffff||opt.original[i]>0xffffff||
      fs.some(f=>!domain.has(f)||reserved.has(f)||stationary.has(f)||walls.has(f)||
       opt.current[pos.get(f)]!==opt.current[i]||opt.original[pos.get(f)]!==opt.original[i]))continue;
   const p=point(g,v),ring=Array.from(fs,f=>point(g,g.idx[3*f+(tri(g,f).indexOf(v)+1)%3]));
   const L=quant(ring.map(q=>norm(add(q,p,-1))));
   if(!(L>0))continue;
   let dir,delta,limit,floorNormal;
   if(t){
    const s=S.sample(t,p);
    if(!s||s.edge<.15*t.r||s.rho<.6*t.r||s.rho>1.5*t.r||fs.some(f=>dot(s.dir,normal(g,f))<.55))continue;
    delta=contourOffset(t,s);
    if(!delta)continue;
    // Distinguish an isolated spike from the healthy flank of an oval.
    // Require tilt across the fan and a measured axial extremum for a cut.
    if(delta<0){
     const n=unit(fs.reduce((a,f)=>add(a,normal(g,f),g.areas[f]),[0,0,0]));
     if(!fs.some(f=>dot(n,normal(g,f))<.978))continue;
     const a=ring.map(q=>S.sample(t,q)).filter(Boolean);
     if(![-1,1].every(sign=>a.some(x=>sign*(x.h-s.h)>.45*L&&x.rho-x.target<s.rho-s.target-.022*L)))continue;
    }
    const local=radialOffset(t,s,p,ring,L);
    if(!(local*delta>0))continue;
    dir=s.dir;limit=Math.min(.06*t.r,.22*L,Math.abs(local),Math.abs(delta))*Math.min(1,s.edge/t.r);
    if(delta<0)limit=Math.min(limit,.024*t.r);
    const back=backFace(g,v,s,t,b,reserved);
    if(back<0||tri(g,back).some(w=>moves.has(w)))continue;
    walls.add(back);
   }else{
    dir=unit(fs.reduce((a,f)=>add(a,normal(g,f),g.areas[f]),[0,0,0]));
    if(fs.some(f=>dot(normal(g,f),dir)<.42)||!fs.some(f=>dot(normal(g,f),dir)<.994))continue;
    const floor=floorStep(p,ring,dir,L);
    if(floor){
     floorNormal=dir;dir=floor.dir;delta=limit=floor.limit;
     if(fs.some(f=>dot(normal(g,f),dir)<.20||tri(g,f).some(w=>moves.has(w)||locked.has(w))))continue;
    }else{
     if(fs.some(f=>dot(normal(g,f),dir)<.76))continue;
     delta=surfaceOffset(g,v,domain,dir,L,b);
     if(!delta)continue;
     limit=Math.min(Math.abs(delta),.22*L);
    }
    const support=new Set(),foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
    const collar=new Set();
    for(const f of fs)for(const h of g.neighbors.subarray(f*3,f*3+3))if(domain.has(h))collar.add(h);
    if(!foot.verifyBackedDisk(g,fs,collar,floorNormal||dir,{rays:b,walk:6000},support)||
       [...support].some(f=>reserved.has(f)||tri(g,f).some(w=>moves.has(w))))continue;
    for(const f of support)walls.add(f);
   }
   const q=rounded(p,delta<0?dir.map(x=>-x):dir,.99*opt.deepStrength*Math.min(opt.maxMove,limit));
   const step=add(q,p,-1),sign=Math.sign(delta);
   if(!(norm(step)>0)||fs.some(f=>sign*dot(step,normal(g,f))<=0))continue;
   const range=box([p,add(p,step,4.01),...ring]);
   let clear=true;
   if(previous&&(!Spatial.queryGroup(previous,range,()=>{clear=false;return false;},b)||!clear))continue;
   if(floorNormal){
    if(!exterior(g,previous,fs,p,q,floorNormal,ring,b))continue;
    for(const f of fs)for(const w of tri(g,f))for(const h of fan(g,w))walls.add(h);
   }else if(!t){
    const skip=new Set(fs);
    if([p,q].some(x=>!Spatial.clearRay(g,x,dir,skip,b)||previous&&!Spatial.clearRay(previous,x,dir,null,b)))continue;
   }
   moves.set(v,q);if(t)owners.set(v,t);
   if(floorNormal)floors.set(v,{N:floorNormal,ring});
   if(delta<0)lower.add(v);
  }
  if(stats.limited)break;
 }
 if(stats.limited||b.left<=0||b.walk<=0){
  stats.limited=base.stats.limited=report.limited=true;return base;
 }
 if(!moves.size)return base;
 try{
  if(!guard(g,moves,b)){stats.rejected=true;return base;}
 }catch(e){
  stats.rejected=true;
  if(/Prüfbudget/.test(e.message))base.stats.limited=report.limited=stats.limited=true;
  else if(!/Kein stabiler überlappungsfreier Vorschlag/.test(e.message))throw e;
  return base;
 }
 const old=base.fit,vertices=new Uint32Array(old.vertices.length+moves.size),positions=new Float32Array(3*vertices.length);
 vertices.set(old.vertices);positions.set(old.positions);
 let j=old.vertices.length,down=0;
 for(const [v,q] of moves){
  const step=add(q,point(g,v),-1),d=norm(step);
  const floor=floors.get(v);
  if(floor&&!exterior(g,previous,fan(g,v),point(g,v),q,floor.N,floor.ring,b)){
   stats.rejected=true;return base;
  }
  if(!(d>0&&d<=opt.maxMove)||fan(g,v).some(f=>(lower.has(v)?-1:1)*dot(step,normal(g,f))<=0)){
   stats.rejected=true;return base;
  }
  peak=Math.max(peak,d);vertices[j]=v;positions.set(q,3*j++);if(lower.has(v))down++;
 }
 const features=new Uint32Array((old.featureVertices?.length||0)+moves.size);
 if(old.featureVertices)features.set(old.featureVertices);
 features.set(vertices.subarray(old.vertices.length),features.length-moves.size);
 const changed=affected(g,moves);
 for(const f of walls)stationary.add(f);
 const faces=Uint32Array.from([...base.faces,...changed]).sort();
 report.maxShift=Math.max(report.maxShift,peak);
 stats.down+=down;stats.up+=moves.size-down;
 if(flat){
  stats.free+=moves.size;
  stats.floors=Array.from(moves.keys()).filter(v=>floors.has(v)).length;
 }
 else stats.sections=new Set(Array.from(moves.keys(),v=>owners.get(v))).size;
 const updated={...base.stats,acceptedVertices:vertices.length,filled:(base.stats.filled||0)+moves.size-down,
  removed:(base.stats.removed||0)+down,maxDisplacement:Math.max(base.stats.maxDisplacement,peak)};
 return {faces,stats:updated,fit:{...old,stats:updated,vertices,positions,featureVertices:features,reason:'',reasonCode:undefined}};
}

function propose(g,t,local,opt,permitted,forbidden,b){
 const moves=new Map(),goals=new Map(),candidates=new Set(),r=t.r;
 for(const f of local)for(const v of tri(g,f))candidates.add(v);
 for(const v of candidates){
  if(t.ends.has(v)||!closed(g,v)||!permitted(v))continue;
  const p=point(g,v),s=S.sample(t,p);
  if(!s||s.edge<.1*r||s.agreement>.043*r||Math.abs(s.rho-s.observed)>.044*r||
     s.rho<.56*r||s.rho>1.46*r)continue;
  const amount=Math.min(1.6*(shoulder(t,s)-.007*r),s.target-s.rho-Math.max((.015+.003*(3-opt.fillSensitivity))*r,.7*s.agreement));
  if(amount<.003*r)continue;
  const fs=fan(g,v);
  if(fs.some(f=>!t.faces.has(f)||dot(s.dir,normal(g,f))<.32))continue;
  if(backFace(g,v,s,t,b,forbidden)<0){note(b,'wall');continue;}
  const taper=Math.min(1,s.edge/(.82*r));
  const d=Math.min(amount,opt.maxMove,.065*r)*opt.deepStrength*taper*taper*(3-2*taper);
  const q=rounded(p,s.dir,.72*d);
  const goal=rounded(p,s.dir,d);
  if(norm(add(goal,p,-1))>=norm(add(q,p,-1))&&!q.every((x,k)=>x===p[k])){moves.set(v,q);goals.set(v,goal);}
 }
 return {moves,goals};
}

// A high quality pair alone is insufficient. Sample both old faces along the
// same local radial rays through both triangulations, checking both models.
function compare(t,old,next){
 let least=Infinity,best=-Infinity,total=0,n=0;
 for(const [a,b,c] of old)for(const w of [[1/3,1/3],[.2,.2],[.6,.2],[.2,.6],[.46,.46],[.08,.46],[.46,.08]]){
  const p=add(add(a,add(b,a,-1),w[0]),add(c,a,-1),w[1]),s=S.sample(t,p);
  if(!s||s.agreement>.043*t.r)return null;
  const start=add(p,s.dir,-.5*t.r);
  const hits=next.map(ps=>Spatial.rayTriangle(start,s.dir,ps)).filter(Number.isFinite);
  if(!hits.length||hits.length>1&&Math.abs(hits[0]-hits[1])>1e-7*t.r)return null;
  const after=s.rho+hits[0]-.5*t.r;
  for(const target of [s.target,s.target+s.agreement]){
   const gain=(Math.abs(target-s.rho)-Math.abs(target-after))/t.r;
   least=Math.min(least,gain);best=Math.max(best,gain);total+=gain;n++;
  }
 }
 return least>=-.00085&&best>.00052&&total/n>.00009?total/n:null;
}
function improvement(g,t,moves,e){
 const at=ids=>coords(g,ids,moves);
 const old=[at(tri(g,e.i)),at(tri(g,e.j))],next=[at(e.A),at(e.B)];
 const [a,b,c,d]=old.concat(next).map(metric),n=unit(add(a.n.map(x=>x*a.area),b.n,b.area));
 const was=Math.min(a.q,b.q),q=Math.min(c.q,d.q),ratio=(c.area+d.area)/(a.area+b.area);
 if(!(q>=Math.max(.18,1.12*was,was+.025)&&ratio>=.9&&ratio<=1.12&&
   dot(a.n,n)>.8&&dot(b.n,n)>.8&&dot(c.n,n)>.94&&dot(d.n,n)>.94&&dot(a.n,b.n)>.84))return null;
 const gain=compare(t,old,next);
 return gain?{...e,gain,delta:q-was}:null;
}
function refine(g,t,local,moves,eligible){
 const candidates=[],used=new Set(),chosen=[];
 for(const i of local){
  const ids=tri(g,i);
  if(!ids.every(v=>eligible.has(v)))continue;
  for(let k=0;k<3;k++){
   const j=g.neighbors[3*i+k];if(j<=i)continue;
   const a=ids[k],b=ids[(k+1)%3],c=ids[(k+2)%3],other=tri(g,j),h=other.indexOf(b);
   if(h<0||other[(h+1)%3]!==a)continue;
   const d=other[(h+2)%3];
   if(!eligible.has(d)||c===d||fan(g,c).some(f=>tri(g,f).includes(d)))continue;
   const vertices=[a,b,c,d];
   if(!vertices.some(v=>moves.has(v)))continue;
   const e=improvement(g,t,moves,{i,j,vertices,A:[c,d,b],B:[d,c,a]});
   if(e)candidates.push(e);
  }
 }
 candidates.sort((a,b)=>b.gain-a.gain||b.delta-a.delta);
 for(const e of candidates){
  if(e.vertices.some(v=>used.has(v)))continue;
  for(const v of e.vertices)used.add(v);
  chosen.push(e);
 }
 return chosen;
}
// Every movement has already passed the original fan and swept clearance
// checks. Check the tetrahedra spanned by the two alternative diagonals
// against the full mesh and each other at the final rounded positions.
function safeFlips(g,moves,edges,b){
 const checked=[],moved=affected(g,moves);
 const ordered=Array.from(moved,f=>({f,bounds:box(coords(g,tri(g,f),moves))}));
 for(const e of edges){
  const corners=coords(g,e.vertices,moves),hull=Fit.clearanceHull(corners);
  const out=[coords(g,e.A,moves),coords(g,e.B,moves)];
  let blocked=false;
  function check(f){
   if(f===e.i||f===e.j)return;
   const ids=tri(g,f),other=coords(g,ids,moves);
   if(!ids.some(v=>e.vertices.includes(v))){
    if(Fit.clearanceOverlap(hull,Fit.clearanceHull(other),b))blocked=true;
   }else for(let i=0;i<2;i++){
    const face=i?e.B:e.A;
    if(Spatial.intersects(out[i],other,face.filter(v=>ids.includes(v)).length>=2))blocked=true;
    const adjacent=face.filter(v=>ids.includes(v)).length===2;
    if(adjacent&&dot(metric(out[i]).n,metric(other).n)<.5)blocked=true;
   }
   if(blocked)return false;
  }
  if(!Spatial.queryGroup(g,hull.box,f=>{if(!moved.has(f))return check(f);},b))return [];
  for(const item of ordered){
   if(blocked)break;
   if(--b.left<0)return [];
   if(overlap(hull.box,item.bounds))check(item.f);
  }
  if(!blocked&&!checked.some(x=>overlap(hull.box,x.hull.box)&&Fit.clearanceOverlap(hull,x.hull,b)))checked.push({e,hull});
 }
 return checked.map(x=>x.e);
}
function overlap(a,b){
 return a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2];
}
function guard(g,moves,b){
 for(let pass=0;pass<3;pass++){
  if(!moves.size||!stabilize(g,moves))return false;
  const stats={wallBlocked:0,reducedSteps:0,foldBlocked:0};
  Fit.guardLift(g,moves,stats,{strictWall:true,sharedBudget:b.guard});
  if(stats.wallBlocked)b.reasons.wall=(b.reasons.wall||0)+stats.wallBlocked;
  if([...affected(g,moves)].every(f=>acceptable(metric(Spatial.points(g,f)),metric(coords(g,tri(g,f),moves)))))return moves.size>0;
 }
 return false;
}
function secondStep(g,trial,first){
 // Backtrack towards the accepted first step, never below it. A final full
 // guard still checks the combined Float32 result after the angular audit.
 const budget={angles:1200000};
 for(let i=0;i<8;i++){
  if(!stabilize(g,trial,first))return false;
  const {reject}=Fit.edgeAngles(g,trial,budget);
  if(!reject.size)return true;
  for(const v of reject){
   const q=first.get(v);
   trial.set(v,i<4?add(q,add(trial.get(v),q,-1),.5).map(Math.fround):q);
  }
 }
 return false;
}
function empty(){
 const stats={maxDisplacement:0};
 return {fit:{vertices:new Uint32Array(),positions:new Float32Array(),shape:'Rohrkontur',stats},stats,faces:new Uint32Array()};
}
// Reserve prior displacements, their one-ring buffers and all end faces.
// The additional pass never changes topology or edits a point twice.
function extend(g,arcs,accepted,prior,supports,moves,permitted,reservations,opt,b,report,progress){
 const fixed=new Set(supports),ends=new Set();
 for(const t of accepted)for(const id of t.ends)ends.add(id);
 const freeze=f=>{
  fixed.add(f);
  for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0)fixed.add(h);
 };
 for(const f of prior)freeze(f);
 b.walk=14000000;
 for(const [index,arc] of arcs.entries()){
  if(!accepted.has(arc.model))continue;
  if(b.walk<=0||b.guard.left<=0||b.guard.angles<=0||b.left<=0||b.pairs<=0){report.limited=true;break;}
  progress(.9+.1*index/arcs.length,'Teilbögen am Rohrübergang prüfen');
  const start=clock();
  b.arcWalk=3000000;
  const proposal=Arc.propose(g,arc,v=>!moves.has(v)&&!ends.has(v)&&closed(g,v)&&permitted(v,fixed),prior,opt,b,backFace,rounded);
  report.fitMs+=clock()-start;
  if(!proposal){report.limited=true;continue;}
  const {moves:trial,walls}=proposal;
  if(!trial.size)continue;
  const before=clock();
  try{
   // Use the entire swept fan, not just rays at its vertices. Reject a
   // candidate if its clearance overlaps a previously reserved envelope.
   const ranges=Array.from(affected(g,trial),f=>{
    const ps=Spatial.points(g,f);
    for(const v of tri(g,f))if(trial.has(v)){
     const p=point(g,v);ps.push(add(p,add(trial.get(v),p,-1),4.02));
    }
    return {f,range:box(ps)};
   });
   const envelope=box(ranges.flatMap(({range})=>[range.slice(0,3),range.slice(3)]));
   const obstacles=reservations.filter(q=>overlap(q,envelope));
   b.pairs-=reservations.length+2*ranges.length*obstacles.length;
   if(b.pairs<0){report.limited=true;break;}
   for(const {f,range} of ranges)if(obstacles.some(q=>overlap(q,range))){
    for(const v of tri(g,f))trial.delete(v);
   }
   if(!trial.size||!guard(g,trial,b)){note(b,'contact');continue;}
   const bounds=[],touched=affected(g,trial);
   let max=0;
   for(const f of touched){
    const ps=Spatial.points(g,f);
    for(const v of tri(g,f))if(trial.has(v)){
     const p=point(g,v),d=add(trial.get(v),p,-1);
     ps.push(add(p,d,4.01));max=Math.max(max,norm(d));
    }
    bounds.push(box(ps));
   }
   if(!(max>0&&max<=Math.min(opt.maxMove,.028*arc.F.r)*opt.deepStrength)){note(b,'limit');continue;}
   if(bounds.some(p=>obstacles.some(q=>overlap(p,q)))){note(b,'conflict');continue;}
   for(const [id,p] of trial){
    moves.set(id,p);freeze(walls.get(id));b.stationary?.add(walls.get(id));
   }
   for(const f of touched){prior.add(f);freeze(f);}
   reservations.push(...bounds);
   report.arcs++;report.arcPoints+=trial.size;report.maxShift=Math.max(report.maxShift,max);
  }catch(err){
   if(!/Prüfbudget|Kein stabiler überlappungsfreier Vorschlag/.test(err.message))throw err;
   if(/Prüfbudget/.test(err.message))report.limited=true;
   note(b,'contact');
  }finally{report.collisionMs+=clock()-before;}
 }
 report.limited||=!!b.limited;
}
function apply(g,plan,options,base=empty(),supports=[],progress=()=>{},stationary){
 const {faces,tracks,stats}=plan,opt={fillSensitivity:1,...options};
 if(!(opt.deepStrength>0&&opt.deepStrength<=1&&opt.maxMove>0&&Number.isFinite(opt.maxMove)&&opt.fillSensitivity>=0&&opt.fillSensitivity<=3)||
    ![opt.current,opt.original].every(c=>c instanceof Uint32Array&&c.length===faces.length))throw Error('Ungültige Konturparameter oder Farbbelege.');
 const old=base.fit,patch=old.patch,prior=new Set(base.faces),lookup=new Map();
 faces.forEach((f,i)=>lookup.set(f,i));
 const locked=new Set(opt.lockedVertices),moves=new Map(),swaps=new Map(),boxes=[];
 const b={reasons:{...stats.reasons},stationary,anchors:options.anchors,left:22000000,guard:{left:72000000,angles:10000000},pairs:16000000};
 const report={...stats,reasons:b.reasons,accepted:0,flipped:0,second:0,maxShift:0,collisionMs:0,remeshMs:0};
 // Stationary support triangles may serve as opposing walls. Lock all
 // three corners against movement and flips. Only changed faces require
 // a further one-ring buffer and exclusion from the original ray scene.
 const fences=new Set([...prior,...supports]);
 for(const f of prior)for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0)fences.add(h);
 const reservations=[];
 for(let i=0;i<old.pocketBounds?.length;i+=6)reservations.push(old.pocketBounds.subarray(i,i+6));
 for(let i=0;i<old.vertices.length;i++){
  const id=old.vertices[i],p=point(g,id),q=Array.from(old.positions.subarray(3*i,3*i+3));
  reservations.push(box([p,add(p,add(q,p,-1),4.01)]));
 }
 function permitted(v,exclude=fences){
  if(locked.has(v))return false;
  const fs=fan(g,v),a=lookup.get(fs[0]);
  return a!==undefined&&fs.every(f=>{
   const n=lookup.get(f);
   return n!==undefined&&!exclude.has(f)&&opt.current[n]!==0xffffffff&&opt.original[n]!==0xffffffff&&
     opt.current[a]===opt.current[n]&&opt.original[a]===opt.original[n];
  });
 }
 let changed=0,work=0;
 const accepted=new Set();
 for(const [i,{local,model:t}] of tracks.entries()){
  if(b.left<0||b.guard.left<0||b.guard.angles<0||b.pairs<0||work+local.length>90000||changed>=18000){report.limited=true;break;}
  progress(.9*i/tracks.length,'Tiefenreparatur und Abstände prüfen');
  work+=local.length;
  const begin=clock();
  // Local index subset with a completely stationary fan at each limit.
  const allowed=new Set(local),eligible=new Set();
  for(const f of local)for(const v of tri(g,f)){
   if(t.ends.has(v)||eligible.has(v)||!fan(g,v).every(h=>allowed.has(h))||!closed(g,v)||!permitted(v))continue;
   eligible.add(v);
  }
  if(!eligible.size){report.fitMs+=clock()-begin;note(b,'protected');continue;}
  const {moves:first,goals}=propose(g,t,local,opt,v=>eligible.has(v),prior,b);
  if(!first.size){report.fitMs+=clock()-begin;note(b,'deficit');continue;}
  // Remove only conflicting fans before the joint checks. Rejecting a whole
  // tube for a single protected point would lose disjoint depressions.
  const ranges=[...affected(g,first)].map(f=>{
   const ps=Spatial.points(g,f);
   for(const v of tri(g,f))if(first.has(v)){
    const p=point(g,v);ps.push(add(p,add(goals.get(v),p,-1),4.02));
   }
   return {f,range:box(ps)};
  });
  const envelope=box(ranges.flatMap(({range})=>[range.slice(0,3),range.slice(3)]));
  const obstacles=reservations.filter(q=>overlap(q,envelope));
  // Charge the conservative upper bound even for rejected sections.
  b.pairs-=(ranges.length*6+local.length)*obstacles.length+reservations.length;
  if(b.pairs<0){report.limited=true;break;}
  for(const {f,range} of ranges)if(obstacles.some(q=>overlap(q,range))){
   for(const v of tri(g,f)){first.delete(v);eligible.delete(v);}
  }
  report.fitMs+=clock()-begin;
  let edits=first,flips=[],second=0;
  try{
   let at=clock();
   const safe=guard(g,first,b);report.collisionMs+=clock()-at;
   if(!safe){note(b,'contact');continue;}
   at=clock();
   const backCache=new Map();
   flips=refine(g,t,local,first,eligible).filter(e=>{
    for(const v of e.vertices){
     if(!backCache.has(v)){
      const sample=S.sample(t,point(g,v));
      backCache.set(v,!!sample&&backFace(g,v,sample,t,b,prior)>=0);
     }
     if(!backCache.get(v))return false;
    }
    const range=box(coords(g,e.vertices,first).concat(coords(g,e.vertices,new Map())));
    return !obstacles.some(q=>overlap(q,range));
   });
   report.remeshMs+=clock()-at;at=clock();
   flips=safeFlips(g,first,flips,b);
   if(flips.length){
    const trial=new Map();
    for(const [v,q] of first){
     const p=point(g,v),goal=goals.get(v);
     // A shortened first step may only advance by its original proportion.
     const ratio=Math.min(1,norm(add(q,p,-1))/(.72*norm(add(goal,p,-1))));
     trial.set(v,add(p,add(goal,p,-1),ratio).map(Math.fround));
    }
    if(secondStep(g,trial,first)&&guard(g,trial,b)&&trial.size===first.size&&
       [...trial].every(([v,q])=>norm(add(q,point(g,v),-1))>=norm(add(first.get(v),point(g,v),-1)))){
     const valid=flips.filter(e=>improvement(g,t,trial,e));
     const confirmed=safeFlips(g,trial,valid,b);
     if(confirmed.length){
      edits=trial;flips=confirmed;
      for(const [v,q] of trial)if(q.some((x,k)=>x!==first.get(v)[k]))second++;
     }
    }
   }
   report.collisionMs+=clock()-at;
  }catch(err){
   if(!/Prüfbudget|Kein stabiler überlappungsfreier Vorschlag/.test(err.message))throw err;
   if(/Prüfbudget/.test(err.message))report.limited=true;
   note(b,'contact');continue;
  }
  if(b.left<0){report.limited=true;break;}
  const touched=affected(g,edits),bounds=[];
  let peak=0;
  for(const [v,q] of edits)peak=Math.max(peak,norm(add(q,point(g,v),-1)));
  if(!(peak>0&&peak<=Math.min(opt.maxMove,.065*t.r)*opt.deepStrength)){note(b,'limit');continue;}
  for(const e of flips){
   touched.add(e.i);touched.add(e.j);
   bounds.push(box(coords(g,e.vertices,edits).concat(coords(g,e.vertices,new Map()))));
  }
  for(const f of touched){
   const ps=Spatial.points(g,f);
   for(const v of tri(g,f))if(edits.has(v)){
    const p=point(g,v);ps.push(add(p,add(edits.get(v),p,-1),4.01));
   }
   bounds.push(box(ps));
  }
  if(bounds.some(p=>obstacles.some(q=>overlap(p,q)))){note(b,'conflict');continue;}
  for(const [v,q] of edits)moves.set(v,q);
  for(const e of flips){swaps.set(e.i,e.A);swaps.set(e.j,e.B);}
  for(const f of t.faces){fences.add(f);stationary?.add(f);}
  for(const f of touched)prior.add(f);
  reservations.push(...bounds);for(let i=0;i<flips.length;i++)boxes.push(...bounds[i]);
  report.maxShift=Math.max(report.maxShift,peak);report.accepted++;report.second+=second;
  accepted.add(t);
  changed+=touched.size;
 }
 report.arcs=0;report.arcPoints=0;
 if(accepted.size&&plan.arcs?.length)extend(g,plan.arcs,accepted,prior,supports,moves,permitted,reservations,opt,b,report,progress);
 if(b.left<0||b.guard.left<0||b.guard.angles<0||b.pairs<0)report.limited=true;
 report.flipped=swaps.size;report.moved=moves.size;report.rejected=tracks.length-report.accepted;
 const combined={...base.stats,acceptedVertices:old.vertices.length+moves.size,filled:(base.stats.filled||0)+moves.size,depth:report,limited:!!(base.stats.limited||report.limited),
  maxDisplacement:Math.max(base.stats.maxDisplacement,report.maxShift)};
 if(!moves.size)return {...base,stats:combined,fit:{...old,stats:combined,reasonCode:'reference'}};
 const concat=(Type,a,b)=>{const c=new Type((a?.length||0)+b.length);if(a)c.set(a);c.set(b,a?.length||0);return c;};
 const extra=[],newPoints=[],ids=Uint32Array.from(swaps.keys()).sort();
 for(const f of ids)for(const p of coords(g,swaps.get(f),moves))extra.push(...p);
 for(const q of moves.values())newPoints.push(...q);
 const result={...old,stats:combined,vertices:concat(Uint32Array,old.vertices,Array.from(moves.keys())),
  positions:concat(Float32Array,old.positions,newPoints),featureVertices:concat(Uint32Array,old.featureVertices,Array.from(moves.keys())),
  pocketBounds:concat(Float32Array,old.pocketBounds,boxes)};
 if(ids.length)result.patch={replace:concat(Uint32Array,patch?.replace,ids).sort(),parents:concat(Uint32Array,patch?.parents,ids),
  positions:concat(Float32Array,patch?.positions,extra)};
 return {faces:Uint32Array.from(new Set([...base.faces,...affected(g,moves),...ids])).sort(),stats:combined,fit:result};
}
// Expand the visible selection before showing it, never during commit.
// Only contiguous stations with a direct stroke on a verified ring count.
function band(g,marked,progress){
 const selected=new Set(marked);
 for(const {model:t,local} of prepare(g,[],marked,progress).tracks){
  const hits=new Set(),station=v=>dot(add(point(g,v),t.F.origin,-1),t.F.n);
  for(const f of local)for(const v of tri(g,f)){
   const s=S.sample(t,point(g,v));
   if(s)hits.add(Math.round(s.u));
  }
  for(let i=0;i<t.cuts.length;i++){
   if(!hits.has(i))continue;
   const first=i;
   while(hits.has(i+1))i++;
   if(i-first<3)continue;
   for(const f of t.faces)if(tri(g,f).every(v=>{
    const z=station(v);return z>=t.cuts[first].h&&z<=t.cuts[i].h;
   }))selected.add(f);
   if(selected.size>100000)return marked;
  }
 }
 return Uint32Array.from(selected).sort();
}
const api={band,polish,prepare,apply,compare,refine,metric};root.SurfaceDepth214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
