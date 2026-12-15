/* Closed, irregular pits. Only the optional whole-model depth mode may
   replace a disk, and only inside the color-covered part of the scan. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
const Mesh=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const {dot,cross,unit,point,add,tri,quant,norm}=S;
const R=Round.flankGeometry,MAX_SITES=8000,MAX_CHILDREN=160000;
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const mean=q=>q.reduce((a,p)=>add(a,p,1/q.length),[0,0,0]);
// Rank vertices with several abrupt changes of slope and an inward
// residual relative to the directions of their incident edges. No RGB.
function candidates(g,allowed){
 const rank=(a,b)=>b.score-a.score;
 const out=[],idx=g.idx,n=g.normals,p=g.xyz,areas=g.areas;
 for(let v=0;v<g.vertices;v++){
  if(!allowed[v])continue;
  const start=g.offsets[v],end=g.offsets[v+1],degree=end-start;
  if(degree<4||degree>13)continue;
  const x=p[3*v],y=p[3*v+1],z=p[3*v+2];
  let nx=0,ny=0,nz=0,cx=0,cy=0,cz=0,rough=0,opp=0;
  for(let i=start;i<end;i++){
   const f=g.inc[i],k=3*f,j=idx[k]===v?0:idx[k+1]===v?1:2;
   const h=g.neighbors[k+j];if(h<0){rough=0;break;}
   const b=idx[k+(j+1)%3]*3,dx=p[b]-x,dy=p[b+1]-y,dz=p[b+2]-z;
   const s=1/Math.sqrt(dx*dx+dy*dy+dz*dz);
   cx+=dx*s;cy+=dy*s;cz+=dz*s;
   nx+=areas[f]*n[k];ny+=areas[f]*n[k+1];nz+=areas[f]*n[k+2];
   const r=3*h,a=n[k]*n[r]+n[k+1]*n[r+1]+n[k+2]*n[r+2];
   if(a<.74){rough++;opp+=1-a;}
  }
  if(rough<2)continue;
  const ln=Math.sqrt(nx*nx+ny*ny+nz*nz),l=Math.sqrt(cx*cx+cy*cy+cz*cz);
  const slope=(nx*cx+ny*cy+nz*cz)/(ln*degree);
  if(!(slope>.145&&slope>.42*l/degree))continue;
  if(out.length>=MAX_SITES*2){out.sort(rank);out.length=MAX_SITES;}
  out.push({v,n:[nx/ln,ny/ln,nz/ln],c:[cx/l,cy/l,cz/l],score:slope*opp/degree});
 }
 return out.sort(rank);
}
// Grow a connected sublevel set from the floor. Try several local frames
// because a folded floor normal may point across the mouth. The moving
// frontier must be exactly the rim of a single topological disk.
function profile(g,site,limit=28){
 const v=site.v,faces=new Set(fan(g,v)),layer=[...faces],origin=point(g,v);
 let len=0,start=0;
 for(let i=0;i<5;i++){
  const end=layer.length;
  for(;start<end;start++){
   const f=layer[start];if(!i){
    const t=tri(g,f),w=t[(t.indexOf(v)+1)%3];len+=norm(add(point(g,w),origin,-1))/end;
   }
   for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0&&!faces.has(h)){faces.add(h);layer.push(h);}
  }
 }
 const n=unit(layer.reduce((a,f)=>add(a,normal(g,f),g.areas[f]),[0,0,0]));
 const dirs=[n,site.n,unit(add(site.c,n)),unit(add(n,site.n)),site.c];
 const disks=[],seen=new Set();
 for(const d of dirs){
  const inner=new Set(),front=new Map([[v,0]]),hs=new Map([[v,0]]),mask=new Set();
  for(let k=0;k<limit;k++){
   let vertex=-1,low=Infinity;
   for(const [w,z] of front)if(z<low){vertex=w;low=z;}
   if(vertex<0||low< -1.6*len||low>5*len)break;
   if(g.offsets[vertex+1]-g.offsets[vertex]>32)break;
   front.delete(vertex);inner.add(vertex);
   for(const f of fan(g,vertex))if(!mask.has(f)){
    mask.add(f);for(const w of tri(g,f))if(!hs.has(w)){
     const z=dot(add(point(g,w),origin,-1),d);hs.set(w,z);front.set(w,z);
    }
   }
   if(mask.size>128)break;
   if(k<1||front.size<5||front.size>35||mask.size<13)continue;
   const threshold=Math.min(...front.values());
   if(threshold<.22*len||threshold<low-.05*len)continue;
   const key=[...inner].sort((a,b)=>a-b).join(',');if(seen.has(key))continue;seen.add(key);
   const disk=R.boundaryDisk(g,mask);if(!disk||disk.ring.length!==front.size)continue;
   const pts=disk.ring.map(w=>point(g,w)),o=mean(pts),ps=pts.map(p=>add(p,o,-1));
   const area=ps.reduce((a,p,i)=>add(a,cross(p,ps[(i+1)%ps.length])),[0,0,0]),N=unit(area);
   const r=Math.sqrt(norm(area)/(2*Math.PI)),depth=dot(add(o,origin,-1),N);
   if(dot(N,d)<.65||r<.6*len||depth<.27*r||depth>2.6*r)continue;
   const E=ps.map(p=>dot(p,N)),err=Math.sqrt(E.reduce((s,e)=>s+e*e,0)/E.length)/r;
   const spread=Math.max(...ps.map(norm))/r;
   if(err>.35||spread>2.05)continue;
   let align=0,count=0,worst=1;
   for(const f of mask)for(const h of g.neighbors.subarray(3*f,3*f+3))if(!mask.has(h)){
    if(h<0){worst=-1;continue;}
    const t=dot(normal(g,h),N);align+=t;count++;worst=Math.min(worst,t);
   }
   if(!count||align/count<.75||worst<.27)continue;
   disks.push({...disk,set:new Set(mask),r,depth,o,N,err,worst,align:align/count,v,score:depth/r+align/count-err});
  }
 }
 return disks.sort((a,b)=>b.score-a.score);
}


// A machined blind pocket can have an irregular triangulation and a
// partially sloped candidate rim. Protect the floor independently of it.
function planarFloor(g,d,sign=1){
 // A coarse triangulation may split the floor into pieces joined
 // only at a vertex. Count their coplanar area across the whole disk.
 for(const f of d.set){
  const n=normal(g,f);
  if(dot(n,d.N)<.72)continue;
  const anchor=point(g,g.idx[3*f]);
  if(sign*dot(n,add(anchor,d.o,-1))>-.18*d.r)continue;
  let area=g.areas[f];
  for(const k of d.set){
   if(k===f||dot(n,normal(g,k))<.9998)continue;
   if(tri(g,k).some(v=>Math.abs(dot(n,add(point(g,v),anchor,-1)))>.005*d.r))continue;
   area+=g.areas[k];
   if(area>.12*d.r*d.r)return true;
  }
 }
 return false;
}
function mouth(g,d,reason,reference){
 const {set,ring,r,o,N}=d,rim=new Set(ring);
 const outside=new Set(),normalSamples=[];
 let kinks=0,rough=0,edges=0,total=0;
 for(const f of set){
  total+=g.areas[f];
  for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(!set.has(h)){outside.add(h);continue;}
   if(h<f)continue;
   edges++;
   const c=dot(normal(g,f),normal(g,h));
   if(c<.7071)rough++;
   if(c<.342)kinks++;
  }
 }
 const alignment=quant([...set].map(f=>dot(normal(g,f),N)),.2);
 if(d.err<.035||planarFloor(g,d))return reason('regular');
 if(reference){
  // A noisy but less folded floor needs an independently supported model.
  if(alignment>.80||rough<.09*edges||kinks<1||total<1.10*Math.PI*r*r)return reason('regular');
 }else if(alignment>.42||rough<.15*edges||kinks<.035*edges||total<1.23*Math.PI*r*r)return reason('regular');
 const radius=2.1*r,u=unit(cross(N,add(point(g,ring[0]),o,-1))),v=cross(N,u);
 const p2=id=>{
  const q=add(point(g,id),o,-1);
  return [dot(q,u)/radius,dot(q,v)/radius,dot(q,N)/radius];
 };
 const chart={o,n:N,u,v,radius,p2,world:(x,y,z)=>add(add(add(o,u,x*radius),v,y*radius),N,z*radius)};
 const uv=ring.map(p2);
 const sign=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<ring.length;i++)for(let j=i+2;j<ring.length;j++){
  if(i===0&&j===ring.length-1)continue;
  const a=uv[i],b=uv[(i+1)%ring.length],c=uv[j],e=uv[(j+1)%ring.length];
  if(sign(a,b,c)*sign(a,b,e)<=0&&sign(c,e,a)*sign(c,e,b)<=0)return reason('projection');
 }
 for(const h of outside){
  const n=normal(g,h),w=dot(N,n);
  if(w<.38)continue;
  const p=Array.from(tri(g,h)).find(v=>rim.has(v)),[x,y,z]=p2(p);
  normalSamples.push(z+.5*(x*dot(n,u)+y*dot(n,v))/w);
 }
 if(normalSamples.length<5)return reason('samples');
 const rise=quant(normalSamples,.5);
 if(Math.abs(rise)>.125||quant(normalSamples,.75)-quant(normalSamples,.25)>.17)return reason('rise');
 // Infer the central rise from neighboring slopes, retaining a margin
 // for the disagreement between the measured lip and the outer profile.
 const ref={at:(x,y)=>Math.max(-.07,Math.min(.04,rise)-.04)*(1-(x*x+y*y)*4.41),error:.04};
 return {disk:{...d,uv,rim,folded:true},chart,ref,outside,reference};
}

// Cast through three rings in one BVH query. Each accepted support must be
// reachable on the same outward-facing sheet. A nearer foreign hit is a
// veto for that sample, never a support on a neighboring strut.
function shoulders(g,d,m,b,prior,support){
 const {o,N,r}=d,{chart,outside}=m;
 const box=o.map(x=>x-4*r).concat(o.map(x=>x+4*r));
 const rays=[],view=N.map(x=>-x),local=new Set();
 for(const a of [1.45,2,2.55])for(let i=0;i<16;i++){
  const x=a*Math.cos(i*Math.PI/8),y=a*Math.sin(i*Math.PI/8);
  rays.push({x,y,h:Infinity,f:-1,p:chart.world(x/2.1,y/2.1,3/2.1)});
 }
 let overflow=false;
 const complete=Spatial.queryGroup(g,box,f=>{
  if(local.size>=2400||(b.samples-=rays.length)<0){overflow=true;return false;}
  local.add(f);
  const pts=Spatial.points(g,f),uv=Array.from(tri(g,f),chart.p2);
  const lo=Math.min(...uv.map(p=>p[0]))*2.1,hi=Math.max(...uv.map(p=>p[0]))*2.1;
  const bottom=Math.min(...uv.map(p=>p[1]))*2.1,top=Math.max(...uv.map(p=>p[1]))*2.1;
  for(const a of rays){
   if(a.x<lo||a.x>hi||a.y<bottom||a.y>top)continue;
   const h=Spatial.rayTriangle(a.p,view,pts);
   if(h<a.h){a.h=h;a.f=f;}
  }
 },b.rays);
 if(!complete||overflow){b.limited=true;return false;}
 const sheet=new Set(outside);
 for(const f of sheet)for(const h of g.neighbors.subarray(3*f,3*f+3)){
  if(!local.has(h)||sheet.has(h)||d.set.has(h)||dot(N,normal(g,h))<=.08)continue;
  sheet.add(h);
 }
 const samples=[],fixed=[],fits=[];
 for(let i=0;i<3;i++){
  const count=samples.length,anchor=fixed.length;
  for(const {x,y,h,f} of rays.slice(16*i,16*i+16)){
   const z=3-h/r;
   if(!sheet.has(f)||dot(normal(g,f),N)<.42||Math.abs(z)>1.7)continue;
   samples.push([x,y,z]);
   if(!prior.has(f)){fixed.push([x,y,z]);support.add(f);}
  }
  if(samples.length-count<11||fixed.length-anchor<8)return false;
  if(i){
   // Estimates from the full original profile and its subset of
   // stationary samples must agree, even beside a previously filled pit.
   const coeff=R.fitQuadratic(samples),check=R.fitQuadratic(fixed);
   if(!coeff||!check||!(check[0]>0&&Math.abs(check[0]-coeff[0])<.10))return false;
   fits.push(coeff[0]);
  }
 }
 // The wider fit must place the healthy surface beyond the rim center.
 // Never raise the cap to that extrapolated height.
 if(!(fits[0]>.025&&fits[1]>.04&&Math.abs(fits[0]-fits[1])<.16))return false;
 return !m.reference||m.reference(m,fixed);
}
function bounds(points){
 const q=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const p of points)for(let k=0;k<3;k++){
  q[k]=Math.min(q[k],p[k]);q[k+3]=Math.max(q[k+3],p[k]);
 }
 return q;
}
function overlaps(a,b){
 return a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2];
}
// Keep the earlier result immutable. Build only its changed triangles,
// with the actual Float32 endpoints of all moves and all replacements.
function previousGeometry(g,base){
 const {fit,faces}=base,skip=new Set(fit.patch?.replace),moved=new Map();
 fit.vertices.forEach((v,i)=>moved.set(v,fit.positions.subarray(i*3,i*3+3)));
 const count=faces.length-skip.size+(fit.patch?.parents.length||0);
 if(!count)return null;
 const xyz=new Float32Array(count*9),idx=new Uint32Array(count*3);
 let n=0;
 for(const f of faces)if(!skip.has(f))for(const v of tri(g,f)){
  xyz.set(moved.get(v)||point(g,v),n);n+=3;
 }
 if(fit.patch)xyz.set(fit.patch.positions,n);
 for(let i=0;i<idx.length;i++)idx[i]=i;
 return {xyz,idx,bounds:g.bounds};
}
// Two oriented disks with the same seam bound the added material.
// Check both sheets for intersections and test winding inside the swept
// volume. Existing geometry along a common fixed rim vertex is permitted.
function clearVolume(g,d,patch,previous,b,box,ignore){
 const rim=new Map(d.ring.map(v=>[point(g,v).join(','),v]));
 // On a second lift the old sheet is the validated, already inserted disk.
 // Its unchanged triangles may coincide with the new sheet. The caller
 // checks identical connectivity, positive Jacobians and outward motion.
 const disk=patch.retained;
 if(disk&&(!previous||ignore?.size!==disk.children.length||disk.children.length!==patch.children.length))return false;
 const old=disk?disk.children.map(t=>{
  const p=t.map(i=>disk.verts[i]);
  return {p,ids:p.map(q=>rim.get(q.join(','))??-1)};
 }):Array.from(d.set,f=>({p:Spatial.points(g,f),ids:Array.from(tri(g,f))}));
 const cap=patch.children.map(t=>({p:t.map(i=>patch.verts[i]),ids:t.map(i=>patch.keys[i])}));
 const dir=d.N.map(x=>-x);
 for(const face of cap){
  const center=mean(face.p);
  let nearest=Infinity;
  if(!patch.retained)for(const src of old){
   if(--b.pairs<0||Mesh.unexpectedContact(face.p,src.p,face.ids,src.ids))return false;
   nearest=Math.min(nearest,Spatial.rayTriangle(center,dir,src.p));
  }
  if(!patch.retained&&!(nearest>0&&Number.isFinite(nearest)))return false;
  const end=add(center,d.N,2*d.r),range=bounds([center,end]);
  let clear=true;
  const free=mesh=>f=>{
   if(mesh===previous&&ignore?.has(f)||mesh===g&&patch.retained&&d.set.has(f))return;
   if(Spatial.rayTriangle(center,d.N,Spatial.points(mesh,f))<2*d.r){clear=false;return false;}
  };
  if(!Spatial.queryGroup(g,range,free(g),b.rays)||!clear)return false;
  if(previous&&(!Spatial.queryGroup(previous,range,free(previous),b.rays)||!clear))return false;
 }
 if(!previous)return true;
 let safe=true;
 const complete=Spatial.queryGroup(previous,box,f=>{
  if(ignore?.has(f))return;
  const p=Spatial.points(previous,f),center=mean(p),ids=p.map(q=>rim.get(q.join(','))??-1);
  let winding=0;
  for(const group of [old,cap])for(const src of group){
   if(--b.pairs<0||Mesh.unexpectedContact(src.p,p,src.ids,ids)){safe=false;return false;}
   winding+=(group===old?-1:1)*Mesh.crossing(center,src.p);
  }
  if(winding){safe=false;return false;}
 },b.rays);
 return complete&&safe;
}

function rebuild(g,d,state){
 const {prior,stationary,pos,opt,locked,b,previous,reason}=state;
 const {set,vertices,N}=d;
 // A previously moved vertex appears in every incident face of prior,
 // so the test also fixes all vertices shared with an earlier repair.
 if([...set].some(f=>stationary.has(f)||prior.has(f)))return reason('reservedFan');
 const m=mouth(g,d,reason,state.reference);if(!m)return;
 const {disk,chart,ref,outside}=m;
 const around=new Set();
 for(const v of vertices){
  if(g.offsets[v+1]-g.offsets[v]>32)return reason('span');
  for(const h of fan(g,v))around.add(h);
 }
 if([...outside].some(f=>prior.has(f)))return reason('reservedFan');
 const fs=Uint32Array.from(around).sort();
 if(!fs.every(f=>pos.has(f))||[...vertices].some(v=>locked.has(v)))return reason('protected');
 const local={maxMove:opt.maxMove*opt.deepStrength,fillSensitivity:opt.fillSensitivity,
  current:fs.map(f=>opt.current[pos.get(f)]),original:fs.map(f=>opt.original[pos.get(f)])};
 const ctx=R.automaticContext(g,fs,local,state.edgeCache);
 if(!ctx||[...vertices].some(v=>ctx.locked.has(v)))return reason('protected');
 const samples=new Set();
 if(!shoulders(g,d,m,b,prior,samples))return reason('reference');
 const support=new Set(),budget={rays:b.rays,walk:50000};
 const aroundN=unit([...outside].reduce((a,h)=>add(a,normal(g,h)),[0,0,0]));
 let ok=false;
 for(const n of [N,aroundN,unit(add(N,aroundN))]){
  if(dot(N,n)<.89)continue;
  if(Foot.verifyBackedDisk(g,[...set],fs,n,budget,support)){ok=true;break;}
  if(budget.walk<0||b.rays.left<0){b.limited=true;break;}
 }
 if(!ok||[...support].some(f=>prior.has(f)))return reason('wall');
 // Reducing the requested strength keeps part of the measured deficit.
 // If a valid transition is no longer possible, leave the disk untouched.
 disk.riseReserve=1-opt.deepStrength;
 const patch=R.triangulate(chart,ref,disk,ctx,local);
 if(!patch||patch.children.length>3*set.size||!Number.isFinite(R.patchContinuity(g,patch,true)))return reason('fold');
 const box=bounds([...patch.verts,...Array.from(vertices,v=>point(g,v))]);
 if(state.boxes.some(q=>overlaps(q,box))||!clearVolume(g,d,patch,previous,b,box))return reason('contact');
 if(!R.valid(g,patch,ctx))return reason('contact');
 let fit;
 try{fit=R.checkedAutomaticPatch(g,fs,local,ctx,patch);}
 catch(error){
  if(!error.geometryValidation)throw error;
  if(/Prüflimit/.test(error.message))b.limited=true;
  return reason('contact');
 }
 // The validated result must replace faces only. No pending moves can
 // be discarded and no subsequent disk may consume a reference sample.
 if(!fit||fit.vertices.length)return reason('protected');
 for(const f of samples)support.add(f);
 return {fit,support,box,around};
}
function apply(g,scan,opt,pos,locked,base,stationary,progress=()=>{},retry){
 const report=base.stats.depth,allowed=new Uint8Array(g.vertices),prior=new Set(base.faces);
 report.basins=report.basinSource=report.basinNew=report.basinTried=0;
 if(!(opt.deepStrength>0))return base;
 if(base.faces.length+(base.fit.patch?.parents.length||0)>200000){
  base.stats.limited=report.limited=true;return base;
 }
 const start=performance.now();
 // Reuse the whole-model search. It already localized damaged neighborhoods
 // and requested both color streams, including their outer collars.
 for(const list of [scan.fieldSites,scan.pockets])for(const site of list||[])for(const f of site.region){
  for(const v of tri(g,f))allowed[v]=1;
 }
 const sites=candidates(g,allowed),seen=new Set(),extra=[],boxes=[];
 const b={rays:{left:30000000},samples:65000000,pairs:4000000,limited:false};
 let lastReason;
 const reason=key=>{lastReason=key;report.reasons[key]=(report.reasons[key]||0)+1;};
 const state={prior,stationary,pos,opt,locked,b,previous:previousGeometry(g,base),boxes,reason,edgeCache:new Map()};
 const limit=Math.min(sites.length,MAX_SITES);
 let children=base.fit.patch?.parents.length||0;
 b.limited=limit<sites.length;
 for(let i=0;i<limit;i++){
  if(i%128===0)progress(i/limit,'Geschlossene Mulden und seitliche Durchgänge prüfen');
  if(b.rays.left<=0||b.samples<=0||b.pairs<=0||seen.size>=4500||extra.length>=96){
   b.limited=true;break;
  }
  for(const d of profile(g,sites[i])){
   if(seen.size>=4500||b.rays.left<=0||b.samples<=0||b.pairs<=0){b.limited=true;break;}
   if(d.depth>opt.maxMove||d.depth/d.r<.38+.10*(3-opt.fillSensitivity))continue;
   const key=Array.from(d.set).sort((a,b)=>a-b).join(',');
   if(seen.has(key))continue;
   seen.add(key);report.basinTried++;
   const item=rebuild(g,d,state);
   if(retry&&!item&&lastReason==='regular'){
    if(retry.length<640)retry.push(d);
    else b.limited=true;
   }
   if(!item)continue;
   const {fit,support,box,around}=item;
   if(children+fit.patch.parents.length>MAX_CHILDREN){b.limited=true;break;}
   children+=fit.patch.parents.length;
   for(const f of around)prior.add(f);
   for(const f of support)stationary.add(f);
   boxes.push(box);extra.push(fit.patch);
   report.basins++;report.basinSource+=fit.patch.replace.length;report.basinNew+=fit.patch.parents.length;
   report.maxShift=Math.max(report.maxShift,fit.stats.maxDisplacement);
   break;
  }
 }
 report.basinMs=performance.now()-start;
 report.limited||=b.limited||b.rays.left<0||b.pairs<0||b.samples<0;
 base.stats.limited||=report.limited;
 return combine(base,extra,boxes,report);
}
function combine(base,extra,boxes,report){
 if(!extra.length)return base;
 const old=base.fit,patch=old.patch;
 const join=(Type,key,first=patch?.[key])=>{
  const out=new Type((first?.length||0)+extra.reduce((n,p)=>n+p[key].length,0));
  let i=first?.length||0;if(first)out.set(first);
  for(const p of extra){out.set(p[key],i);i+=p[key].length;}
  return out;
 };
 const pocketBounds=new Float32Array((old.pocketBounds?.length||0)+boxes.length*6);
 if(old.pocketBounds)pocketBounds.set(old.pocketBounds);
 pocketBounds.set(boxes.flat(),old.pocketBounds?.length||0);
 base.stats.maxDisplacement=Math.max(base.stats.maxDisplacement,report.maxShift);
 return {...base,faces:join(Uint32Array,'replace',base.faces).sort(),fit:{...old,pocketBounds,reason:'',reasonCode:undefined,
  patch:{replace:join(Uint32Array,'replace').sort(),parents:join(Uint32Array,'parents'),positions:join(Float32Array,'positions')}}};
}
const api={apply,rebuild,combine,previousGeometry,clearVolume,planarFloor,bounds,overlaps};root.SurfaceBasin214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
