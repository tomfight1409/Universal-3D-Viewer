/* A bounded extension of the original, geometry-confirmed pocket collar. */
(function(root){
'use strict';
function region(g,pocket){
 const base=pocket.baseRegion||pocket.region;
 if(!base?.length)return new Uint32Array();
 const seen=new Set(base),limit=Math.min(3200,base.length*3);
 // Inspect a wider stationary collar on the same indexed sheet. Where the
 // footprint is too large, retain the last complete ring.
 let fringe=pocket.faces,work=new Set(fringe);
 for(let layer=0;layer<14;layer++){
  const next=[];for(const f of fringe)for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h>=0&&!work.has(h)){work.add(h);next.push(h);}
  }
  if(work.size>limit)break;
  for(const f of next)seen.add(f);fringe=next;
 }
 return Uint32Array.from(seen).sort();
}
// Estimate the mouth on the fitted surface. Clip the *original* triangles
// at the noise floor, so neither the support collar nor mesh density sets
// the axis. The adjacent extension excludes its original pocket.
function width(g,{chart,set},ref,omit){
 const pieces=[],cache=new Map();
 function point(v){
  if(!cache.has(v)){
   const [x,y,z]=chart.p2(v);
   cache.set(v,[x,y,ref.at(x,y)-z-2*ref.error]);
  }
  return cache.get(v);
 }
 let area=0,X=0,Y=0,XX=0,XY=0,YY=0;
 for(const f of set){
  if(omit?.has(f))continue;
  const poly=[];
  for(let k=0;k<3;k++){
   const a=point(g.idx[3*f+k]),b=point(g.idx[3*f+(k+1)%3]);
   if(a[2]>0)poly.push(a);
   if((a[2]>0)!==(b[2]>0)){
    const t=a[2]/(a[2]-b[2]);
    poly.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
   }
  }
  if(poly.length<3)continue;
  pieces.push(poly);
  for(let j=2;j<poly.length;j++){
   const [x,y]=poly[0],[u,v]=poly[j-1],[s,t]=poly[j];
   const a=Math.abs((u-x)*(t-y)-(v-y)*(s-x)),sx=x+u+s,sy=y+v+t;
   area+=a;X+=a*sx/3;Y+=a*sy/3;
   XX+=a*(sx*sx+x*x+u*u+s*s)/12;XY+=a*(sx*sy+x*y+u*v+s*t)/12;YY+=a*(sy*sy+y*y+v*v+t*t)/12;
  }
 }
 if(!(area>1e-14))return null;
 const angle=.5*Math.atan2(2*(XY-X*Y/area),XX-YY-(X*X-Y*Y)/area);
 const c=Math.cos(angle),s=Math.sin(angle);
 let lo=Infinity,hi=-Infinity;
 const sections=pieces.map(poly=>poly.map(([x,y])=>{
  const u=c*x+s*y;
  lo=Math.min(lo,u);hi=Math.max(hi,u);
  return [u,c*y-s*x];
 }));
 const height=(u,v)=>ref.at(c*u-s*v,s*u+c*v);
 let max=0;
 // Bound work independently of model size. Merge touching intervals only.
 for(let i=0;i<33;i++){
  const u=lo+(hi-lo)*(i+.5)/33,spans=[];
  for(const poly of sections){
   let a=Infinity,b=-Infinity;
   for(let j=0;j<poly.length;j++){
    const [x,y]=poly[j],[p,q]=poly[(j+1)%poly.length];
    if((x>u)===(p>u))continue;
    const v=y+(q-y)*((u-x)/(p-x));
    a=Math.min(a,v);b=Math.max(b,v);
   }
   if(b>a)spans.push([a,b]);
  }
  spans.sort((a,b)=>a[0]-b[0]);
  let start,end=-Infinity;
  for(const [a,b] of spans){
   if(a>end+1e-10)start=a;
   end=Math.max(end,b);
   max=Math.max(max,Math.hypot(end-start,height(u,end)-height(u,start)));
  }
 }
 const value=max*chart.radius;
 return Number.isFinite(value)&&value>0?value:null;
}
function accepts(range,width){
 if(!Number.isInteger(range.min)||!Number.isInteger(range.max)||range.min<0||range.min>range.max||
    range.max>100||!Number.isFinite(range.mmPerUnit)||range.mmPerUnit<=0)throw Error('Ungültiger Bereich für die Rinnenbreite.');
 const mm=width*range.mmPerUnit;
 return mm>0&&mm>=range.min/100&&mm<=range.max/100;
}
// Source IDs and child provenance, never triangle order, identify a disk.
// Each candidate was checked against the original sheet and the other caps.
function withoutDisks(out,withheld){
 const {fit}=out,old=fit.patch,keep=f=>!withheld.has(f);
 const replace=old.replace.filter(keep),parents=old.parents.filter(keep);
 if(replace.length+withheld.size!==old.replace.length||!!parents.length!==!!replace.length)
  throw Error('Rinnenabschnitt nicht eindeutig zugeordnet.');
 const positions=new Float32Array(parents.length*9);
 let j=0;
 old.parents.forEach((f,i)=>{
  if(keep(f)){positions.set(old.positions.subarray(i*9,i*9+9),j);j+=9;}
 });
 const patch=parents.length?{replace,parents,positions}:undefined;
 return {...out,faces:out.faces.filter(keep),fit:{...fit,patch}};
}
const api={region,width,accepts,withoutDisks};root.SurfaceGroove214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
