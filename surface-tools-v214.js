/* Localized excess and angular noise on a supported surface. No model colors
 * enter discovery; colors are checked before a proposed point can be moved. */
(function(root){
'use strict';
const defaults={smooth:0,fill:1,remove:0,reconstruct:1};
function profile(options={}){
 const given=options.toolStrengths||{},out={};
 for(const [name,initial] of Object.entries(defaults)){
  const s=given[name]??initial;
  if(!Number.isFinite(s)||s<0||s>1)throw Error('Ungültige Werkzeugstärke für '+name+'.');
  out[name]=s;
 }
 return out;
}
const point=(g,v)=>Array.from(g.xyz.subarray(3*v,3*v+3));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const unit=a=>{const l=Math.hypot(...a);return l?a.map(x=>x/l):[0,0,0];};
const evaluate=(c,x,y)=>c[0]+c[1]*x+c[2]*y+c[3]*x*x+c[4]*x*y+c[5]*y*y;
function quadratic(samples){
 const rows=Array.from({length:6},()=>new Float64Array(7));
 for(const {x,y,z} of samples){
  const b=[1,x,y,x*x,x*y,y*y];
  for(let i=0;i<6;i++){for(let j=0;j<6;j++)rows[i][j]+=b[i]*b[j];rows[i][6]+=b[i]*z;}
 }
 for(let i=0;i<6;i++){
  let h=i;for(let j=i+1;j<6;j++)if(Math.abs(rows[j][i])>Math.abs(rows[h][i]))h=j;
  if(Math.abs(rows[h][i])<.00001*samples.length)return null;
  [rows[h],rows[i]]=[rows[i],rows[h]];
  const div=rows[i][i];for(let j=i;j<7;j++)rows[i][j]/=div;
  for(let k=0;k<6;k++)if(k!==i){const ratio=rows[k][i];for(let j=i;j<7;j++)rows[k][j]-=ratio*rows[i][j];}
 }
 return rows.map(a=>a[6]);
}
// Walk a full cyclic, consistently oriented vertex fan. A boundary, pinch
// or multiple edge cannot supply a healthy collar or a movable point.
function fan(g,v){
 const start=g.offsets[v],end=g.offsets[v+1],n=end-start,first=g.inc[start],other=[];
 if(n<3||n>32)return null;
 let f=first;
 for(let j=0;j<n;j++){
  const i=3*f,s=g.idx[i]===v?0:g.idx[i+1]===v?1:2;
  if(!g.areas[f])return null;
  other.push(g.idx[i+(s+1)%3]);f=g.neighbors[i+s];
  if(f<0||f===first&&j+1!==n)return null;
 }
 return f===first?other:null;
}
function supported(g,v,pitch,sign){
 const bands=[[v]],seen=new Set([v]),origin=point(g,v);
 for(let d=0;d<4;d++){
  const next=[];
  for(const a of bands[d]){
   const ns=fan(g,a);if(!ns)return null;
   for(const w of ns)if(!seen.has(w)){seen.add(w);next.push(w);}
  }
  if(next.length<5||seen.size>240)return null;
  bands.push(next);
 }
 // Estimate the orientation from the two outer bands; these contain no
 // incident triangles of the candidate. Their normals must agree locally.
 const annulus=new Set(),sum=[0,0,0];
 for(const a of bands[3])for(let j=g.offsets[a];j<g.offsets[a+1];j++)annulus.add(g.inc[j]);
 for(const f of annulus)for(let k=0;k<3;k++)sum[k]+=g.normals[3*f+k]*g.areas[f];
 const n=unit(sum),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),w=cross(n,u);
 for(const f of annulus)if(dot(n,g.normals.subarray(3*f,3*f+3))<.79)return null;
 const map=b=>b.map(i=>{
  const delta=sub(point(g,i),origin),x=dot(delta,u)/pitch,y=dot(delta,w)/pitch;
  return {x,y,z:dot(delta,n)/pitch,sector:(Math.floor((Math.atan2(y,x)+Math.PI)*4/Math.PI)%8)};
 });
 const collar=[map(bands[3]),map(bands[4])],train=[[],[]];
 // Interleaved directions from *both* radii constrain both intercepts.
 // A fit to only one circle has no way to separate height from curvature.
 for(const ring of collar){
  if(new Set(ring.map(s=>s.sector)).size<7)return null;
  for(const s of ring)train[s.sector%2].push(s);
 }
 const fits=train.map(quadratic);if(fits.some(c=>!c||Math.hypot(c[1],c[2])>.53))return null;
 let noise=.012;
 for(let i=0;i<2;i++)for(const p of train[1-i])noise=Math.max(noise,Math.abs(evaluate(fits[i],p.x,p.y)-p.z));
 const height=sign*Math.min(...fits.map(c=>sign*c[0])),magnitude=Math.abs(height);
 if(sign*height<=0||magnitude<.10||magnitude<6*noise||Math.abs(fits[0][0]-fits[1][0])>.14*magnitude)return null;
 const c=fits[0].map((x,i)=>(x+fits[1][i])*.5),inner=map(bands[1]),middle=map(bands[2]);
 const residual=p=>sign*(evaluate(c,p.x,p.y)-p.z);
 // Restrict to a finite, nonregular disturbance. A machined V edge, ridge,
 // conical point or deliberate radial boss has continuing flanks, or a
 // coherent radial profile. An isolated one-vertex pole has no corroboration.
 if(middle.some(p=>residual(p)>.46*magnitude+noise||residual(p)<-2.8*noise))return null;
 const flank=inner.map(p=>({p,h:residual(p)}));
 if(flank.filter(a=>a.h>Math.max(.09*magnitude,2.4*noise)).length<2)return null;
 if(flank.some(a=>a.h>1.16*magnitude+noise||a.h< -2.8*noise))return null;
 const gradients=flank.map(({p,h})=>(magnitude-h)/Math.hypot(p.x,p.y)).sort((a,b)=>a-b);
 if(gradients[0]<-.08*magnitude||gradients.at(-1)-gradients[0]<.24*magnitude)return null;
 // At equal radial distances a regular cone, countersink or rounded boss
 // cannot supply these differing flank heights. Comparing slopes alone
 // would mistake nonuniform angular tessellation for asymmetry.
 let asymmetric=false;
 for(let i=0;i<flank.length;i++)for(let j=0;j<i;j++){
  const a=flank[i],b=flank[j],r=Math.hypot(a.p.x,a.p.y),s=Math.hypot(b.p.x,b.p.y);
  if(Math.abs(r-s)<.13*Math.max(r,s)&&Math.abs(a.h-b.h)>.20*magnitude+noise)asymmetric=true;
 }
 if(!asymmetric)return null;
 // Protect deliberately faceted corners whose planar sides continue into the
 // shoulder. At a defective spike the slope decays within the second band.
 const dir=unit(n.map((a,i)=>a-c[1]*u[i]-c[2]*w[i]));
 if(dot(dir,n)<.89)return null;
 return {offset:height*pitch*dot(dir,n),dir,noise:noise*pitch};
}
// A very small faceted spur need not have a quiet four-ring collar on a
// rough casting. Each edge opposite the tip has a directly joined outside
// triangle. Project these independent triangle planes back to the tip, check
// the two angular halves separately, and take only the supported near step.
function localSpur(g,v,pitch,sign){
 const ring=fan(g,v);if(!ring||ring.length<5||ring.length>16)return null;
 const p=point(g,v),sum=[0,0,0],facets=[];
 for(let j=g.offsets[v];j<g.offsets[v+1];j++){
  const f=g.inc[j],i=3*f,s=g.idx[i]===v?0:g.idx[i+1]===v?1:2;
  const edge=(s+1)%3,h=g.neighbors[i+edge];if(h<0)return null;
  const a=g.idx[i+edge],b=g.idx[i+(s+2)%3];
  const n=Array.from(g.normals.subarray(3*h,3*h+3)),d=sub(point(g,a),p);
  const old=Array.from(g.normals.subarray(i,i+3)),t=g.idx.subarray(3*h,3*h+3).find(w=>w!==a&&w!==b);
  if(t===undefined||ring.includes(t))return null;
  facets.push({n,old,d,a,b,t});
  for(let k=0;k<3;k++)sum[k]+=g.areas[f]*old[k];
 }
 const n=unit(sum),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),w=cross(n,u);
 const hits=[],slopes=[],outside=new Set(),tau=2*Math.PI;
 for(const f of facets){
  const align=dot(n,f.n);if(align<.52||dot(n,f.old)<.18)return null;
  outside.add(f.t);
  const ray=sub(point(g,f.b),p).map((x,i)=>(x+f.d[i])*.5);
  const angle=(Math.atan2(dot(ray,w),dot(ray,u))+tau)%tau;
  const x=dot(f.d,u),y=dot(f.d,w),r=Math.hypot(x,y);
  if(r<.20*pitch||r>2.25*pitch)return null;
  hits.push({angle,d:sign*dot(f.d,f.n)/align});
  slopes.push({r,h:sign*dot(f.d,n)});
 }
 if(outside.size<4)return null;
 hits.sort((a,b)=>a.angle-b.angle);
 if(hits.some((h,i)=>h.angle-(i?hits[i-1].angle:hits.at(-1).angle-tau)>2.0))return null;
 const byLevel=hits.map(a=>a.d).sort((a,b)=>a-b);
 const med=byLevel[byLevel.length>>1];
 if(med<.12*pitch||med>1.55*pitch||byLevel[0]<-.05*pitch)return null;
 // At most one outside plane may disagree, and two interleaved sets around
 // the *entire* mouth must both corroborate a majority of the same step.
 const margin=byLevel[Math.floor(.22*byLevel.length)];
 if(margin<.36*med||byLevel[Math.floor(.80*byLevel.length)]>1.95*med)return null;
 for(let j=0;j<2;j++){
  const samples=hits.filter((a,i)=>i%2===j&&a.d>.28*med);
  if(samples.length<2||!samples.some(a=>samples.some(b=>Math.cos(a.angle-b.angle)<-.1)))return null;
 }
 // Reject a machined pole and coherent slope: different actual heights at
 // comparable radii are required, not just nonuniform vertex spacing.
 if(!slopes.some(a=>slopes.some(b=>Math.abs(a.r-b.r)<.24*Math.max(a.r,b.r)&&Math.abs(a.h/a.r-b.h/b.r)>.29)))return null;
 let bends=0;
 for(const f of facets){
  const own=Math.acos(Math.max(-1,Math.min(1,dot(f.old,f.n))));
  if(own>.47)bends++;
  const forward=sub(point(g,f.a),p);
  // A strong crease that continues across the outer ring is a construction
  // feature. Test both sides of each radial edge on its own oriented fan.
  const neighbor=facets.find(h=>h.b===f.a);if(!neighbor)return null;
  if(dot(f.old,neighbor.old)>.83)continue;
  const current=unit(forward);
  if(!fan(g,f.a))return null;
  for(let i=g.offsets[f.a];i<g.offsets[f.a+1];i++){
   const h=g.inc[i],at=3*h,k=g.idx[at]===f.a?0:g.idx[at+1]===f.a?1:2,other=g.idx[at+(k+1)%3];
   if(other===v||ring.includes(other))continue;
   const across=g.neighbors[at+k];
   if(across<0)return null;
   const align=dot(current,unit(sub(point(g,other),point(g,f.a))));
   if(align>.60&&dot(g.normals.subarray(at,at+3),g.normals.subarray(3*across,3*across+3))<.87)return null;
  }
 }
 if(bends<2)return null;
 return {offset:sign*Math.min(margin,.72*med),dir:n,noise:.025*pitch};
}
// Rank by evidence on the adjacent faces, before retaining a bounded set
// per spatial tile. Ordering by the raw tip angle alone favors folded walls
// with mutually contradictory shoulders and excludes corroborated spurs.
function supportScore(g,v,score,pitch){
 let nx=0,ny=0,nz=0;
 const from=g.offsets[v],end=g.offsets[v+1],n=g.normals,p=g.xyz,at=3*v;
 for(let j=from;j<end;j++){
  const f=g.inc[j],i=3*f,area=g.areas[f];nx+=area*n[i];ny+=area*n[i+1];nz+=area*n[i+2];
 }
 const len=Math.hypot(nx,ny,nz);if(!len)return 0;nx/=len;ny/=len;nz/=len;
 let support=0,back=0,low=Infinity,high=-Infinity;
 for(let j=from;j<end;j++){
  const i=3*g.inc[j],k=g.idx[i]===v?1:g.idx[i+1]===v?2:0,h=g.neighbors[i+k];
  if(h<0)return 0;
  const a=3*g.idx[i+k],t=3*h,c=n[t]*nx+n[t+1]*ny+n[t+2]*nz;
  if(c<.45){back++;continue;}
  const d=Math.sign(score)*((p[a]-p[at])*n[t]+(p[a+1]-p[at+1])*n[t+1]+(p[a+2]-p[at+2])*n[t+2])/(pitch*c);
  if(d>.08&&d<1.6)support++;
  low=Math.min(low,d);high=Math.max(high,d);
 }
 const degree=end-from;
 if(back>.18*degree||support<.64*degree)return 0;
 return (.12+Math.min(.8,Math.abs(score)))*support/degree/(1+Math.max(0,high-low));
}
// Determine the largest usable motion before applying the user's level.
// Otherwise a high level can trip a crease limit which a medium level just
// passed. The subsequently combined moves still undergo the full mesh guard.
function angularLimit(g,v,dir,full){
 const origin=point(g,v),fan=[],pairs=[];
 for(let j=g.offsets[v];j<g.offsets[v+1];j++){
  const f=g.inc[j],i=3*f,s=g.idx[i]===v?0:g.idx[i+1]===v?1:2;
  fan.push({f,a:point(g,g.idx[i+(s+1)%3]),b:point(g,g.idx[i+(s+2)%3])});
 }
 const source=new Map(fan.map((a,i)=>[a.f,i]));
 const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*180/Math.PI;
 for(let j=0;j<fan.length;j++){
  const f=fan[j].f,normal=g.normals.subarray(3*f,3*f+3);
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h<0)return 0;
   const at=source.get(h);if(at!==undefined&&at<j)continue;
   const other=g.normals.subarray(3*h,3*h+3),prior=angle(normal,other);
   pairs.push({j,at,other,prior,limit:Math.min(prior<=60?60:180,Math.max(8,prior+4))});
  }
 }
 function acceptable(x){
  const q=origin.map((a,i)=>Math.fround(a+x*dir[i])),normals=fan.map(({a,b})=>unit(cross(sub(a,q),sub(b,q))));
  let gain=0;
  for(const p of pairs){
   const next=angle(normals[p.j],p.at===undefined?p.other:normals[p.at]);
   if(next>p.limit)return false;
   gain+=p.prior*p.prior-next*next;
  }
  return gain>0;
 }
 if(acceptable(full))return full;
 let low=0,high=full;
 for(let i=0;i<9;i++){
  const half=(low+high)*.5;
  if(acceptable(half))low=half;else high=half;
 }
 return low;
}
const tileCount=4,featureBudget=32768;
function collector(g,options={}){
 const strengths=profile(options);
 if(!strengths.smooth&&!strengths.remove)return null;
 const select=options.faces?new Set(options.faces):null,locked=new Set(options.lockedVertices||[]);
 const maxMove=options.maxMove??1,sensitivity=options.fillSensitivity??1;
 if(!(Number.isFinite(maxMove)&&maxMove>0&&Number.isFinite(sensitivity)&&sensitivity>=0&&sensitivity<=3))throw Error('Ungültige Parameter der lokalen Werkzeugprüfung.');
 const stats={featureCandidates:0,featureExamined:0,featureLimited:false,limited:false,smoothVertices:0,removeVertices:0},bins=new Map();
 let pos;
 if(select){
  const rim=new Set(),colors=options.current||options.original;
  if(colors){
   if(options.current?.length!==options.faces.length||options.original?.length!==options.faces.length)throw Error('Unvollständige Modellfarben für die Reparaturauswahl.');
   pos=new Map(Array.from(options.faces,(f,i)=>[f,i]));
  }
  for(const f of select){
   if(!Number.isInteger(f)||f<0||f>=g.faces)throw Error('Ungültige Fläche in der Werkzeugauswahl.');
   for(const v of g.idx.subarray(3*f,3*f+3)){
    for(let j=g.offsets[v];j<g.offsets[v+1];j++)if(!select.has(g.inc[j])){rim.add(v);break;}
    if(fanBoundary(g,f,v))rim.add(v);
   }
  }
  for(const f of select){
   const ids=g.idx.subarray(3*f,3*f+3);
   if(ids.some(v=>rim.has(v)))for(const v of ids)locked.add(v);
  }
 }
 const bounds=Array.from(g.bounds);
 if(select?.size){
  bounds.fill(Infinity,0,3);bounds.fill(-Infinity,3);
  for(const f of select)for(const v of g.idx.subarray(3*f,3*f+3))for(let k=0;k<3;k++){
   const x=g.xyz[3*v+k];bounds[k]=Math.min(bounds[k],x);bounds[k+3]=Math.max(bounds[k+3],x);
  }
 }
 const rank=(a,b)=>b.priority-a.priority||a.v-b.v;
 let retained=0;
 function trim(){
  if(retained<=featureBudget)return;
  // Distribute the finite detailed checks across occupied regions. Empty
  // tiles give up their allotment, so a small part can use the full budget.
  const rows=[...bins.values()].map(list=>list.sort(rank));
  let active=rows.slice(),kept=0,depth=0;
  while(active.length&&kept+active.length<=featureBudget){
   kept+=active.length;depth++;active=active.filter(list=>list.length>depth);
  }
  for(const list of rows){
   const next=depth+(list.length>depth&&kept<featureBudget?1:0);
   if(next>depth)kept++;
   list.length=Math.min(list.length,next);
  }
  retained=kept;
 }
 function consider(v,score,pitch){
  if(!Number.isFinite(score)||!Number.isFinite(pitch)||pitch<=0||locked.has(v))return;
  const abs=Math.abs(score);
  if(abs<(.18-.025*sensitivity)||score>0&&!strengths.smooth)return;
  if(select&&!select.has(g.inc[g.offsets[v]]))return;
  if(pos){
   const index=pos.get(g.inc[g.offsets[v]]),current=options.current[index],original=options.original[index];
   if(current===0xffffffff||original===0xffffffff)return;
   for(let j=g.offsets[v];j<g.offsets[v+1];j++){
    const i=pos.get(g.inc[j]);if(i===undefined||options.current[i]!==current||options.original[i]!==original)return;
   }
  }
  const priority=supportScore(g,v,score,pitch);if(!priority)return;
  let tile=0;for(let k=0;k<3;k++){
   const x=(g.xyz[3*v+k]-bounds[k])/(bounds[k+3]-bounds[k]||1);
   tile=tile*tileCount+Math.min(tileCount-1,Math.max(0,Math.floor(tileCount*x)));
  }
  if(!bins.has(tile))bins.set(tile,[]);
  const bin=bins.get(tile);bin.push({v,score,pitch,priority});stats.featureCandidates++;
  if(++retained>=2*featureBudget)trim();
 }
 function finish(progress=()=>{}){
  const moves=new Map(),tools=new Map(),request=[];
  trim();for(const bin of bins.values())for(const item of bin.sort(rank))request.push(item);
  stats.limited=stats.featureLimited=stats.featureCandidates>request.length;
  for(const {v,score,pitch} of request){
   if(stats.featureExamined%32===0)progress(stats.featureExamined/request.length,'Spitzen und lokale Erhebungen an der Umgebung prüfen');
   stats.featureExamined++;
   const sign=Math.sign(score);
   const defect=supported(g,v,pitch,sign)||localSpur(g,v,pitch,sign);if(!defect)continue;
   const abs=Math.abs(defect.offset),height=Math.max(0,abs-1.6*defect.noise);
   const topSmooth=strengths.smooth?Math.min(maxMove,.42*height,.30*pitch):0;
   const topRemove=score<0&&strengths.remove?Math.min(maxMove,.92*height,1.35*pitch):0;
   const direction=defect.dir.map(x=>sign*x);
   const limit=angularLimit(g,v,direction,Math.max(topSmooth,topRemove));
   const smooth=strengths.smooth*Math.min(limit,topSmooth),remove=strengths.remove*Math.min(limit,topRemove);
   const name=remove>0&&remove>=smooth?'remove':'smooth',d=Math.max(remove,smooth);
   if(d<=0)continue;
   const p=point(g,v),q=p.map((x,k)=>Math.fround(x+Math.sign(score)*d*defect.dir[k])),actual=Math.hypot(...sub(q,p));
   if(!actual||actual>maxMove)continue;
   moves.set(v,q);tools.set(v,name);stats[name+'Vertices']++;
  }
  progress(1,'Örtliche Werkzeugprüfung abgeschlossen');return {moves,tools,stats};
 }
 return {consider,finish};
}
function fanBoundary(g,f,v){
 const a=3*f,k=g.idx[a]===v?0:g.idx[a+1]===v?1:2;
 return g.neighbors[a+k]<0||g.neighbors[a+(k+2)%3]<0;
}
function features(g,options={},progress=()=>{}){
 const found=collector(g,options);
 if(!found)return {moves:new Map(),tools:new Map(),stats:{featureCandidates:0,featureExamined:0,featureLimited:false,limited:false,smoothVertices:0,removeVertices:0}};
 let candidates;
 if(options.faces){
  candidates=new Set();
  for(const f of options.faces)for(const v of g.idx.subarray(3*f,3*f+3))candidates.add(v);
 }
 function screen(v){
  const from=g.offsets[v],end=g.offsets[v+1],degree=end-from;
  if(degree<4||degree>36)return;
  let nx=0,ny=0,nz=0,dx=0,dy=0,dz=0,perimeter=0,short=Infinity,long=0;
  const p=g.xyz,x=p[3*v],y=p[3*v+1],z=p[3*v+2];
  for(let j=from;j<end;j++){
   const f=g.inc[j],i=3*f,k=g.idx[i]===v?0:g.idx[i+1]===v?1:2;
   if(g.neighbors[i+k]<0||!g.areas[f])return;
   const w=3*g.idx[i+(k+1)%3],a=p[w]-x,b=p[w+1]-y,c=p[w+2]-z,l=Math.sqrt(a*a+b*b+c*c);
   dx+=a;dy+=b;dz+=c;perimeter+=l;short=Math.min(short,l);long=Math.max(long,l);
   nx+=g.normals[i]*g.areas[f];ny+=g.normals[i+1]*g.areas[f];nz+=g.normals[i+2]*g.areas[f];
  }
  if(short<.055*long||!perimeter)return;
  found.consider(v,(dx*nx+dy*ny+dz*nz)/(perimeter*Math.sqrt(nx*nx+ny*ny+nz*nz)),perimeter/degree);
 }
 if(candidates)for(const v of candidates)screen(v);
 else for(let v=0;v<g.vertices;v++)screen(v);
 return found.finish(progress);
}
const api={profile,collector,features};root.SurfaceTools214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
