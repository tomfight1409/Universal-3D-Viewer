/* Optional whole-model solid sleeves. Operate in the fitted profile frame.
   Original triangles are reserved only after the entire replacement passes. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Mesh=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const Tube=root.SurfaceTubeBand214||(typeof require==='function'&&require('./surface-tube-band-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const {dot,cross,point,add,tri}=S;
const TAU=2*Math.PI,N=64;
const sub=(a,b)=>add(a,b,-1);
const key=(a,b)=>a<b?a+'/'+b:b+'/'+a;
const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const angle=(x,y)=>(Math.atan2(y,x)+TAU)%TAU;
const reject=reason=>{throw Object.assign(new Error(reason),{solidRejection:true});};
function check(ok,reason){if(!ok)reject(reason);}
function frame(g,t,budget){
 const F=t.F,c=t.cuts[Math.floor(t.cuts.length/2)],cache=new Map();
 function local(v){
  if(cache.has(v))return cache.get(v);
  const d=sub(point(g,v),F.origin),q=[dot(d,F.n),dot(d,F.u),dot(d,F.v)];
  cache.set(v,q);return q;
 }
 const world=(z,x,y)=>add(add(add(F.origin,F.n,z),F.u,x),F.v,y);
 return {g,t,F,c,local,world,budget};
}
// Traverse only edges intersecting the open slab. A second skin, a branch
// or a neighbouring strut must never be reached via a distance weld.
function slab(ctx,lo,hi,collar=false){
 const {g,c,t,local,budget}=ctx,inside=new Set(),faces=new Set([c.faces[0]]);
 let edges=0,parts=1;
 // A short blind pore can turn back just behind the cutting plane. Only
 // consider pieces attached by original edges in this narrow collar.
 if(collar){
  const main=slab(ctx,lo,hi).faces;
  const witnesses=new Set(main);
  for(const f of witnesses){
   check(--budget.walk>0&&witnesses.size<22000,'limit');
   const ids=tri(g,f);
   for(let i=0;i<3;i++){
    const [a,x,y]=local(ids[i]),[b,u,v]=local(ids[(i+1)%3]);
    if(Math.min(a,b)>=hi+.36*t.r||Math.max(a,b)<=lo-.36*t.r)continue;
    if(Math.min(Math.hypot(x-c.cx,y-c.cy),Math.hypot(u-c.cx,v-c.cy))>2.05*t.r)continue;
    const n=g.neighbors[3*f+i];
    if(n>=0)witnesses.add(n);
   }
  }
  for(const f of witnesses){
   const pts=Array.from(tri(g,f),local),z=pts.map(p=>p[0]);
   if(main.has(f)||Math.min(...z)<hi&&Math.max(...z)>lo&&pts.every(([,x,y])=>Math.hypot(x-c.cx,y-c.cy)<1.86*t.r))faces.add(f);
  }
  const unseen=new Set(faces);parts=0;
  while(unseen.size){
   const todo=new Set([unseen.values().next().value]);
   let low=false,high=false;
   for(const f of todo){
    unseen.delete(f);
    const ids=tri(g,f);
    for(let i=0;i<3;i++){
     const a=local(ids[i])[0],b=local(ids[(i+1)%3])[0];
     if(Math.min(a,b)>=hi||Math.max(a,b)<=lo)continue;
     low||=Math.min(a,b)<lo;high||=Math.max(a,b)>hi;
     const n=g.neighbors[3*f+i];
     if(unseen.has(n))todo.add(n);
    }
   }
   if(parts>0&&[...todo].some(f=>[0,1,2].some(i=>{
    const a=local(g.idx[3*f+i])[0],b=local(g.idx[3*f+(i+1)%3])[0];
    return Math.min(a,b)<hi&&Math.max(a,b)>lo&&!todo.has(g.neighbors[3*f+i]);
   }))){
    for(const f of todo)faces.delete(f);
    continue;
   }
   check(parts===0?low&&high:low!==high&&todo.size<=600,'island');
   parts++;
  }
 }
 for(const f of faces){
  check(--budget.walk>0,'limit');
  check(f>=0&&faces.size<=18000&&g.areas[f]>0,'open');
  const ids=tri(g,f);
  for(let k=0;k<3;k++){
   const v=ids[k],w=ids[(k+1)%3],[z,x,y]=local(v),h=local(w)[0];
   check(z!==lo&&z!==hi,'tie');
   if(z>lo&&z<hi){
    check(Math.hypot(x-c.cx,y-c.cy)<2.05*t.r,'branch');
    inside.add(v);
   }
   if(Math.min(z,h)>=hi||Math.max(z,h)<=lo)continue;
   edges++;
   const n=g.neighbors[3*f+k];
   check(n>=0&&g.neighbors.subarray(3*n,3*n+3).includes(f),'open');
   faces.add(n);
  }
 }
 // Distinct closed fans can meet at a single indexed vertex. Count
 // their Euler contribution separately. Never take half of a fan.
 let split=0;
 for(const v of inside){
  const fan=new Set(g.inc.subarray(g.offsets[v],g.offsets[v+1]));
  check(fan.size<=64,'fan');
  let n=0;
  while(fan.size){
   const start=fan.values().next().value;
   let f=start;
   do{
    check(fan.delete(f)&&faces.has(f),'fan');
    f=g.neighbors[3*f+tri(g,f).indexOf(v)];
   }while(f!==start);
   n++;
  }
  split+=n-1;
 }
 return {faces,split,parts,chi:inside.size+split-edges/2+faces.size};
}
// Directed contour loops at one station. Cache an edge cut exactly once
// for both triangles so the two collars and the loft share Float32 corners.
function station(ctx,faces,h,probe=false){
 const {g,t,local,budget}=ctx,distAt=v=>local(v)[0]-h;
 const cuts=new Map(),link=new Map(),crossings=new Set();
 for(const f of faces){
  check(--budget.walk>0,'limit');
  const ids=tri(g,f);
  let a,b;
  for(let k=0;k<3;k++){
   const v=ids[k],w=ids[(k+1)%3],da=distAt(v),db=distAt(w);
   check(da&&db,'tie');
   if((da<0)===(db<0))continue;
   const code=key(v,w);
   if(!cuts.has(code)){
    const p=point(g,v),q=add(p,sub(point(g,w),p),da/(da-db)).map(Math.fround);
    const d=sub(q,t.F.origin);
    cuts.set(code,{point:q,x:dot(d,t.F.u),y:dot(d,t.F.v),parent:f});
   }
   if(da>0)a=cuts.get(code);else b=cuts.get(code);
  }
  if(a||b){
   check(a&&b&&a!==b&&!link.has(a),'open');
   link.set(a,b);crossings.add(f);
  }
 }
 const loops=[];
 while(link.size){
  const first=link.keys().next().value,ring=[];
  let v=first,A=0,x=0,y=0,L=0;
  do{
   const w=link.get(v);check(w&&ring.length<1200,'open');
   const d=v.x*w.y-v.y*w.x;
   A+=d;x+=d*(v.x+w.x);y+=d*(v.y+w.y);L+=Math.hypot(w.x-v.x,w.y-v.y);
   link.delete(v);ring.push(v);v=w;
  }while(v!==first);
  check(ring.length>=3&&Math.abs(A)>1e-10*t.r*t.r,'shape');
  loops.push({ring,A,x:x/(3*A),y:y/(3*A),compact:TAU*A/(L*L)});
 }
 loops.sort((a,b)=>b.A-a.A);
 const outer=loops.shift();
 // Keep the rejection. A grazing cut may justify measuring the axis
 // independently, never treating a disconnected outline as a support.
 if(probe&&outer?.A>0&&outer.ring.length>=12&&loops[0]?.A>0&&
    loops[0].A<.00005*outer.A&&loops[0].ring.length<=12&&
    loops.slice(1).every(l=>l.A<0)&&loops[0].ring.every(q=>!inside(outer.ring,q))){
  const tip=loops[0].ring;
  if(tip.every(a=>tip.every(b=>Math.hypot(a.x-b.x,a.y-b.y)<.12*t.r)))
   ctx.tips.push({h,tip,outer});
 }
 check(outer&&outer.A>0&&outer.ring.length>=12&&loops.every(l=>l.A<0||l.A<.04*outer.A&&l.ring.every(q=>inside(outer.ring,q))),'branch');
 const {ring,x,y}=outer;
 for(const p of cuts.values()){
  p.x-=x;p.y-=y;p.theta=angle(p.x,p.y);p.r=Math.hypot(p.x,p.y);
 }
 let hull;
 try{hull=Tube.convexProfile(ring);}catch{reject('shape');}
 const radius=Math.sqrt(outer.A/TAU),widths=Tube.widths(hull.hull,32);
 check(radius>.63*t.r&&radius<1.38*t.r&&Math.min(...widths)>1.16*t.r&&Math.max(...widths)<2.95*t.r,'branch');
 const totalVoid=loops.reduce((a,l)=>a-l.A,0);
 check(totalVoid<.42*outer.A&&loops.length<=20,'hollow');
 return {h,x,y,ring,loops,hull,widths,radius,compact:outer.compact,cuts,crossings,distAt};
}
function attempt(fn,report){
 try{return fn();}catch(e){
  if(!e.solidRejection||e.message==='limit')throw e;
  report[e.message]=(report[e.message]||0)+1;
 }
}
// Search beyond the intact track only while section widths, centroids
// and orientation remain supported. Stop at the first branch or open end.
function extent(ctx,side,reasons){
 const {t,c}=ctx,edge=side<0?t.cuts[0]:t.cuts.at(-1),d=t.r*.18;
 let previous=edge,h=edge.h;
 const range=z=>slab(ctx,Math.min(c.h,z),Math.max(c.h,z));
 for(let k=1;k<=14;k++){
  const z=edge.h+side*d*k;
  const s=attempt(()=>station(ctx,range(z).faces,z,!!ctx.tips),reasons);
  if(!s||Math.hypot(s.x-previous.cx,s.y-previous.cy)>1.25*d||
    Math.abs(s.radius-previous.r)>.16*t.r)break;
  previous={cx:s.x,cy:s.y,r:s.radius};h=z;
  if(k===2&&s.compact>.90&&!s.loops.length)return edge.h;
 }
 return h;
}
function inside(ring,q){
 let yes=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const a=ring[i],b=ring[j];
  if((a.y>q.y)!==(b.y>q.y)&&q.x<a.x+(b.x-a.x)*(q.y-a.y)/(b.y-a.y))yes=!yes;
 }
 return yes;
}
function seam(ctx,zone,h,side){
 const {g,t}=ctx,s=station(ctx,zone.faces,h);
 check(s.compact>.84&&s.ring.every(q=>q.r>.7*t.r),'lip');
 // Small secondary contours are blind ends of enclosed porosity only.
 // Never plug an annular bore or a cavity touching the outside seam.
 const voidArea=s.loops.reduce((a,l)=>a-l.A,0);
 check(voidArea<.18*TAU*s.radius*s.radius&&s.loops.every(l=>
  l.A<0&&-l.A<.095*TAU*s.radius*s.radius&&l.ring.length<=100&&l.ring.every(q=>inside(s.ring,q))),'bore');
 let quality=1;
 for(const f of s.crossings)for(const tri of Tube.clipped(g,f,s,side))
  quality=Math.min(quality,Tube.quality(tri));
 check(quality>.001,'sliver');
 let back=0;
 for(let j=0;j<s.ring.length;j++){
  const p=s.ring[j],q=s.ring[(j+1)%s.ring.length];
  if(p.x*q.y<p.y*q.x)back++;
 }
 check(back<=s.ring.length*.05,'fold');
 s.rank=Math.min(.04,quality)*2+.12*s.compact-.006*back-.003*s.loops.length;
 return s;
}
function ends(ctx,left,right,reasons){
 const {t,c}=ctx,zone=slab(ctx,left,right);
 function choose(h,side){
  const sites=[];
  for(let j=0;j<110;j++){
   const z=h-side*(j+.37)*.018*t.r;
   if((z-c.h)*side<.72*t.r)break;
   const s=attempt(()=>seam(ctx,zone,z,side),reasons);
   if(s){s.rank-=j*.002;sites.push(s);}
   if(sites.length>=10)break;
  }
  check(sites.length,'end');
  return sites.sort((a,b)=>b.rank-a.rank);
 }
 return [choose(left,-1),choose(right,1)];
}

// Close only secondary, inward-facing loops. The two exterior contours
// always remain connected by one mantle. No end disks across the shaft.
function cap(loop,side,emit){
 const ring=loop.ring.slice();
 if(side>0)ring.reverse();
 while(ring.length>2){
  let choice=-1,score=0;
  for(let i=0;i<ring.length;i++){
   const a=ring[(i+ring.length-1)%ring.length],b=ring[i],c=ring[(i+1)%ring.length];
   if(side*turn(a,b,c)<=0)continue;
   const q=Tube.quality([a.point,b.point,c.point]);
   if(q<=score)continue;
   if(ring.some(p=>p!==a&&p!==b&&p!==c&&side*turn(a,b,p)>=0&&side*turn(b,c,p)>=0&&side*turn(c,a,p)>=0))continue;
   score=q;choice=i;
  }
  check(choice>=0,'cap');
  const i=choice;
  emit([ring[(i+ring.length-1)%ring.length],ring[i],ring[(i+1)%ring.length]]);
  ring.splice(i,1);
 }
}
function connect(a,b,emit){
 // Both loops are in their original cyclic order. Sorting by angle would
 // silently permute edges at a small re-entrant corner.
 const start=r=>r.reduce((j,p,i)=>Math.abs(p.theta-Math.PI)<Math.abs(r[j].theta-Math.PI)?i:j,0);
 const rotate=r=>{
  const k=start(r),ordered=r.slice(k).concat(r.slice(0,k));
  let prev=ordered[0].theta;
  const phase=ordered.map(p=>{
   let x=p.theta;while(x<prev-Math.PI)x+=TAU;
   check(x<=prev+Math.PI,'fold');prev=x;return x;
  });
  phase.push(phase[0]+TAU);
  return {ordered,phase};
 };
 const {ordered:A,phase:s}=rotate(a),{ordered:B,phase:t}=rotate(b);
 let i=0,j=0;
 while(i<A.length||j<B.length){
  const u=A[i%A.length],v=B[j%B.length];
  if(i===A.length||j<B.length&&t[j+1]-s[i]<s[i+1]-t[j])emit([u,B[++j%B.length],v]);
  else emit([u,A[++i%A.length],v]);
 }
}
function samples(ctx,set,lo,hi){
 const {g,t,local}=ctx,span=hi.h-lo.h;
 check(span>=2*t.r&&span<=15*t.r,'span');
 const count=Math.ceil(span/(.105*t.r));
 const bins=Array.from({length:count+1},()=>[]);
 for(const f of set){
  const h=Array.from(tri(g,f),v=>(local(v)[0]-lo.h)*count/span);
  for(let i=Math.max(1,Math.ceil(Math.min(...h)));i<=Math.min(count-1,Math.max(...h));i++)bins[i].push(f);
 }
 const rows=[lo];
 for(let i=1;i<count;i++)rows.push(station(ctx,bins[i],lo.h+i*span/count));
 rows.push(hi);
 let disturbed=0,broken=0;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],p=rows[i-1];
  if(p){
   check(Math.hypot(p.x-r.x,p.y-r.y)<.46*t.r,'branch');
   check(p.widths.every((w,j)=>Math.abs(r.widths[j]-w)<.28*t.r),'step');
  }
  if(r.loops.length||r.compact<.83)disturbed++;
  if(!i||i===count)continue;
  const segments=r.ring.map((e,j)=>[e,r.ring[(j+1)%r.ring.length],e.parent]);
  const polar={segments};
  r.data=[];
  try{
   for(let j=0;j<N;j++){
    const theta=(j+.37)*TAU/N,outer=Tube.radial(r.hull,theta).r;
    const hit=Tube.radial(polar,theta);
    r.data.push({theta,outer,observed:hit.r,parent:hit.parent});
   }
  }catch{reject('section');}
  // A persistent notch, through slot, or open side is not surface noise.
  if(r.data.filter(q=>q.observed<.68*q.outer).length>N/6)broken++;
 }
 check(broken===0,'slot');
 for(let j=0;j<N;j++){
  const line=rows.slice(1,-1).map(s=>s.data[j]);
  check(line.filter(p=>p.observed<.92*p.outer).length<line.length*.49,'groove');
 }
 return {rows,disturbed};
}
function sweptBounds(ctx,zone,lo,hi){
 const {g,t,local,budget}=ctx;
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const f of zone.faces)for(const v of tri(g,f))for(let k=0;k<3;k++){
  const q=g.xyz[3*v+k];
  b[k]=Math.min(b[k],q);b[k+3]=Math.max(b[k+3],q);
 }
 for(let k=0;k<3;k++){b[k]-=.12*t.r;b[k+3]+=.12*t.r;}
 // Reject inner skins and foreign islands too, even when they would end
 // up wholly enclosed and never intersect a generated triangle.
 const slices=16;
 const bin=z=>Math.max(0,Math.min(slices-1,Math.floor((z-lo.h)*slices/(hi.h-lo.h))));
 const support=Array.from({length:16},(_,i)=>[Math.cos(TAU*i/16),Math.sin(TAU*i/16),-Infinity]);
 const bins=Array.from({length:slices},()=>support.map(v=>v.slice()));
 for(const f of zone.faces){
  const pts=Array.from(tri(g,f),local),idx=pts.map(p=>bin(p[0]));
  for(let i=Math.min(...idx);i<=Math.max(...idx);i++)for(const a of bins[i])
   for(const [,x,y] of pts)a[2]=Math.max(a[2],x*a[0]+y*a[1]);
 }
 let clear=true;
 const ok=Spatial.queryGroup(g,b,f=>{
  if(zone.faces.has(f))return;
  const pts=Array.from(tri(g,f),local);
  if(pts.every(p=>p[0]<=lo.h)||pts.every(p=>p[0]>=hi.h))return;
  const idx=pts.map(p=>bin(p[0]));
  for(let i=Math.min(...idx);i<=Math.max(...idx);i++){
   if(bins[i].some(([a,d,max])=>pts.every(p=>p[1]*a+p[2]*d>max+.06*t.r)))continue;
   clear=false;return false;
  }
 },budget);
 check(ok,'limit');check(clear,'foreign');
 return {b,bins,bin};
}
function loft(ctx,lo,hi,strength,maxMove){
 const {g,t,world}=ctx,zone=slab(ctx,lo.h,hi.h,true),replace=zone.faces;
 lo=seam(ctx,zone,lo.h,-1);hi=seam(ctx,zone,hi.h,1);
 check(lo.ring.every(q=>replace.has(q.parent))&&hi.ring.every(q=>replace.has(q.parent)),'branch');
 const handles=(2*(zone.parts-1)-zone.chi-lo.loops.length-hi.loops.length)/2;
 check(Number.isInteger(handles)&&handles>=0,'topology');
 check(handles>=4,'opening');
 const {b:bounds,bins,bin}=sweptBounds(ctx,zone,lo,hi);
 const {rows,disturbed}=samples(ctx,replace,lo,hi);
 check(disturbed>=5,'opening');
 // Require several solid witness sections along the track.
 check(rows.filter(s=>!s.loops.length&&s.compact>.85).length>=4,'bore');
 check(rows.some(s=>s.loops.length>=2)&&rows.some(s=>s.compact<.78),'regular');
 const child=[],parents=[],kind=[],points=new Map();
 function emit(q){
  const coords=q.map(x=>x.point);
  check(replace.has(q[0].parent)&&Tube.quality(coords)>.001,'quality');
  child.push(coords);parents.push(q[0].parent);kind.push('new');
 }
 const fixed=v=>{
  if(!points.has(v))points.set(v,point(g,v));
  return points.get(v);
 };
 for(const [s,side] of [[lo,-1],[hi,1]]){
  for(const f of s.crossings){
   check(replace.has(f),'branch');
   for(const q of Tube.clipped(g,f,s,side,fixed)){
    check(dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),g.normals.subarray(f*3,f*3+3))>0,'collar');
    child.push(q);parents.push(f);kind.push('collar');
   }
  }
  for(const l of s.loops)cap(l,side,emit);
 }
 let prev=lo.ring,maxGauge=0,maxChange=0;
 // Smooth the exterior supports in both directions. Each row has its
 // own centroid and angular support, with no global circular radius.
 for(let i=1;i<rows.length-1;i++){
  const s=rows[i],ring=[],profile=[];
  for(let j=0;j<N;j++){
   const {theta,outer,observed,parent}=s.data[j],x=Math.cos(theta),y=Math.sin(theta);
   let sum=0,w=0;
   for(let k=Math.max(1,i-3);k<=Math.min(rows.length-2,i+3);k++){
    const a=rows[k],d=(a.x-s.x)*x+(a.y-s.y)*y;
    for(let o=-2;o<=2;o++){
     const mass=(4-Math.abs(i-k))*(3-Math.abs(o));
     sum+=mass*(a.data[(j+o+N)%N].outer+d);w+=mass;
    }
   }
   const smooth=Math.min(outer*1.012,Math.max(outer*.97,sum/w));
   // The solid is always filled. Only the amount of fairing varies.
   const r=outer+strength*(smooth-outer);
   maxChange=Math.max(maxChange,Math.abs(r-observed));
   const q=world(s.h,s.x+x*r,s.y+y*r).map(Math.fround);
   check(q.every((v,k)=>v>=bounds[k]&&v<=bounds[k+3]),'bounds');
   for(let u=bin(rows[i-1].h);u<=bin(rows[i+1].h);u++)
    check(bins[u].every(([a,d,max])=>a*(s.x+x*r)+d*(s.y+y*r)<=max+.055*t.r),'bounds');
   ring.push({theta,point:q,parent});profile.push({x:x*r,y:y*r});
  }
  const widths=Tube.widths(profile,32);
  for(let k=0;k<widths.length;k++)maxGauge=Math.max(maxGauge,Math.abs(widths[k]/s.widths[k]-1));
  connect(prev,ring,emit);prev=ring;
 }
 connect(prev,hi.ring,emit);
 check(maxGauge<=.04&&maxChange<=maxMove,'gauge');
 // The difference between sheets with identical oriented seams is
 // closed. Measure the signed delta in a local frame for precision.
 const signed=q=>{
  const [a,b,c]=q.map(p=>sub(p,t.F.origin));
  return dot(a,cross(b,c))/6;
 };
 let volume=0;
 for(const f of replace)volume-=signed(Spatial.points(g,f));
 for(const q of child)volume+=signed(q);
 const reference=Math.PI*t.r*t.r*(hi.h-lo.h);
 check(volume>0&&volume<.28*reference,'volume');
 const data={replace,child,parents,kind};
 try{Mesh.validateMesh(g,data,{maxMove,solid:true});}catch(e){if(!e.geometryValidation)throw e;reject(e.message);}
 const axis={n:t.F.n,origin:t.F.origin,low:lo.h,high:hi.h,r:t.r,
  ends:[lo,hi].map(s=>world(s.h,s.x,s.y))};
 axis.low-=.015*t.r;axis.high+=.015*t.r;
 return {...data,axis,volume,bounds,handles,parts:zone.parts,split:zone.split,caps:lo.loops.length+hi.loops.length,euler:lo.loops.length+hi.loops.length-zone.chi+zone.split,maxGauge,maxChange,rows:rows.length};
}

// A tangent cut through a short fold can split off a tiny loop. Prove a
// local connection by reciprocal edges in a narrow slice, then require
// ordinary, unambiguous sections on both sides. A nearby pole fails here.
function refit(ctx){
 const {g,t,local,c,budget}=ctx,{h,tip,outer}=ctx.tips[0],d=.005*t.r;
 const seed=t.cuts.find(q=>q.h===0)?.faces[0];
 if(seed===undefined)return;
 const ring=new Set(outer.ring.map(q=>q.parent));
 const todo=new Set([tip[0].parent]);
 for(const f of todo){
  if(todo.size>32)return;
  if(ring.has(f))break;
  const ids=tri(g,f);
  for(let i=0;i<3;i++){
   const a=local(ids[i])[0],b=local(ids[(i+1)%3])[0];
   if(Math.min(a,b)>=h+d||Math.max(a,b)<=h-d)continue;
   const next=g.neighbors[3*f+i];
   if(next<0||!g.neighbors.subarray(3*next,3*next+3).includes(f))return;
   todo.add(next);
  }
 }
 if(!tip.every(q=>todo.has(q.parent))||!outer.ring.some(q=>todo.has(q.parent)))return;
 for(const z of [h-d,h+d]){
  const s=station(ctx,slab(ctx,Math.min(c.h,z),Math.max(c.h,z)).faces,z);
  if(!s.ring.some(q=>todo.has(q.parent))||s.loops.some(l=>l.A>0)||
     Math.hypot(s.x-outer.x,s.y-outer.y)>.03*t.r||Math.abs(s.radius-Math.sqrt(outer.A/TAU))>.03*t.r)return;
 }
 // Same seed and object. Estimate the normal tensor over two thirds of
 // the usual neighbourhood. Rebuild the full track and both collars.
 const allowance=Math.min(150000,budget.walk);
 const b={work:allowance,profiles:32,reasons:{}};
 const track=S.track(g,seed,b,768);
 budget.walk-=allowance-b.work;
 check(b.work>0&&b.profiles>0,'limit');
 if(!track||dot(track.F.n,t.F.n)<.999||
    Math.abs(track.r-t.r)>.03*t.r)return;
 const model=S.fit(track);
 if(model)return frame(g,model,budget);
}

function prepare(g,tracks,opt,progress=()=>{}){
 const budget={walk:18000000,left:8000000},reasons={},plans=[],faces=new Set();
 const {deepStrength,maxMove}=opt;
 check(Number.isFinite(deepStrength)&&deepStrength>0&&deepStrength<=1&&maxMove>0,'parameters');
 const retries=[];
 let count=0,limited=false;
 for(let i=0;i<tracks.length+retries.length;i++){
  const retry=i>=tracks.length?retries[i-tracks.length]:null;
  progress(Math.min(i/tracks.length,1),'Vollkörper und angrenzende Freiräume prüfen');
  try{
   const candidate=attempt(()=>{
    const ctx=retry?refit(retry):frame(g,tracks[i].model,budget);
    if(!ctx)return;
    if(!retry)ctx.tips=[];
    const [left,right]=ends(ctx,extent(ctx,-1,reasons),extent(ctx,1,reasons),reasons);
    // Retry only a few nearby seams. Never relax a geometric veto.
    const before=reasons.opening||0;
    for(const lo of left.slice(0,4)){
     const out=attempt(()=>loft(ctx,lo,right[0],deepStrength,maxMove),reasons);
     if(out){
      if(retry&&!retry.tips[0].tip.every(q=>out.replace.has(q.parent)))return;
      return out;
     }
    }
    // Defer the second measurement so it cannot starve original candidates.
    if(!retry&&ctx.tips.length===1&&left.length&&
       (reasons.opening||0)-before===Math.min(4,left.length)){
     if(retries.length<4)retries.push(ctx);else limited=true;
    }
   },reasons);
   if(!candidate||plans.some(p=>Basin.overlaps(p.bounds,candidate.bounds)))continue;
   const {replace,child,parents,kind,...metrics}=candidate;
   if(count+child.length>55000){limited=true;break;}
   const positions=new Float32Array(child.length*9);
   for(let i=0;i<child.length;i++)for(let j=0;j<3;j++)positions.set(child[i][j],9*i+3*j);
   const patch={replace:Uint32Array.from(replace).sort(),positions,parents:Uint32Array.from(parents)};
   plans.push({...metrics,patch});
   count+=child.length;
   for(const f of replace)for(const v of tri(g,f)){
    for(let n=g.offsets[v];n<g.offsets[v+1];n++)faces.add(g.inc[n]);
   }
  }catch(e){
   if(!e.solidRejection||e.message!=='limit')throw e;
   limited=true;break;
  }
 }
 return {plans,faces,deepStrength,maxMove,limited,reasons};
}
// A world-aligned box of an inclined shaft reaches well into the joint.
 // Use the two planes enclosing the rebuilt solid. Collars are checked separately.
function touches(mesh,f,axis){
 let low=Infinity,high=-Infinity;
 for(let k=0;k<3;k++){
  const i=mesh.idx[3*f+k]*3;
  const h=dot(sub(mesh.xyz.subarray(i,i+3),axis.origin),axis.n);
  low=Math.min(low,h);high=Math.max(high,h);
 }
 return low<=axis.high&&high>=axis.low;
}
function reserve(g,scan,opt,pos,locked){
 if(!opt.solid||!opt.contour||opt.deepStrength!==scan.deepStrength||opt.maxMove!==scan.maxMove)
  throw Error('Vollkörperprüfung ist nicht mehr aktuell.');
 const accepted=[];
 for(const p of scan.plans){
  const first=pos.get(p.patch.replace[0]),a=opt.current[first],b=opt.original[first];
  if(a===undefined||b===undefined||a===0xffffffff||b===0xffffffff)continue;
  if(!p.patch.replace.every(f=>{
   const i=pos.get(f);
   return opt.current[i]===a&&opt.original[i]===b&&tri(g,f).every(v=>!locked.has(v));
  }))continue;
  const vertices=new Set();
  for(const f of p.patch.replace)for(const v of tri(g,f))vertices.add(v);
  if(!Spatial.queryGroup(g,p.bounds,f=>{if(touches(g,f,p.axis))for(const v of tri(g,f))vertices.add(v);},{left:2000000}))continue;
  for(const v of vertices)locked.add(v);
  accepted.push(p);
 }
 for(const f of scan.extra)pos.delete(f);
 return accepted;
}
function combine(g,base,plans){
 if(!plans.length)return base;
 const prior=Basin.previousGeometry(g,base),old=new Set(base.faces),boxes=base.fit.pocketBounds||[];
 const valid=plans.filter(({patch,bounds,axis})=>{
  if(patch.replace.some(f=>old.has(f)))return false;
  if(!prior)return true;
  let clear=true;
  const budget={left:2000000};
  const inspect=(mesh,f)=>{
   if(touches(mesh,f,axis)){clear=false;return false;}
  };
  if(!Spatial.queryGroup(g,bounds,f=>{if(old.has(f))return inspect(g,f);},budget)||!clear)return false;
  if(!Spatial.queryGroup(prior,bounds,f=>inspect(prior,f),budget)||!clear)return false;
  // Some original triangles are long. Preserve their unchanged fragments
  // outside the cut, while allowing disjoint work near either end.
  const at=new Map(),vertices=new Set();
  for(const f of patch.replace)for(const v of tri(g,f))vertices.add(v);
  for(const v of vertices)at.set(point(g,v).join(','),v);
  const local={xyz:patch.positions,idx:Uint32Array.from({length:patch.positions.length/3},(_,i)=>i),bounds};
  for(let i=0;i<patch.parents.length;i++){
   const q=Spatial.points(local,i),ids=q.map(v=>at.get(v.join(','))??-1);
   const ok=Spatial.queryGroup(prior,Spatial.faceBox(local,i),f=>{
    const other=Spatial.points(prior,f);
    if(Mesh.unexpectedContact(q,other,ids,other.map(v=>at.get(v.join(','))??-1))){clear=false;return false;}
   },budget);
   if(!ok||!clear)return false;
  }
  return true;
 });
 if(!valid.length)return base;
 function join(Type,arrays){
  const out=new Type(arrays.reduce((n,a)=>n+a.length,0));
  let offset=0;
  for(const a of arrays){out.set(a,offset);offset+=a.length;}
  return out;
 }
 const patches=valid.map(p=>p.patch);
 const faces=join(Uint32Array,[base.faces,...patches.map(p=>p.replace)]).sort();
 if(base.fit.patch)patches.unshift(base.fit.patch);
 const patch={replace:join(Uint32Array,patches.map(p=>p.replace)).sort(),
  parents:join(Uint32Array,patches.map(p=>p.parents)),positions:join(Float32Array,patches.map(p=>p.positions))};
 const pocketBounds=join(Float32Array,[boxes,...valid.map(p=>p.bounds)]);
 const solid=valid.map(({patch,bounds,axis,joints,...metrics})=>({...metrics,source:patch.replace.length,children:patch.parents.length}));
 const stats={...base.stats,...base.fit.stats,depth:{...base.fit.stats.depth,solid}};
 return {...base,stats,faces,fit:{...base.fit,patch,pocketBounds,reason:'',reasonCode:undefined,stats}};
}
const api={prepare,reserve,combine};
root.SurfaceSolid214=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof self!=='undefined'?self:globalThis);
