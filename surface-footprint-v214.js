/* Complete closed pockets before displaying a repair selection. All IDs refer
   to one original indexed group. Raster coordinates use WebGL's bottom edge. */
(function(root){
'use strict';
const S=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const MAX_POCKET=640,MAX_EXTRA=2400;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function normal(g,f){return g.normals.subarray(3*f,3*f+3);}
function point(g,v){return g.xyz.subarray(3*v,3*v+3);}
function direction(view,p){
  const u=view.direction||view.eye.map((x,k)=>x-p[k]),d=Math.hypot(...u);
  return u.map(x=>x/d);
}
function input(fp){
  const f=fp?.front,finite=(a,n)=>a?.length===n&&Array.from(a).every(Number.isFinite);
  return f&&finite(fp.matrix,16)&&finite(fp.origin,3)&&[fp.scale,fp.width,fp.height,fp.radius].every(x=>Number.isFinite(x)&&x>0)&&
    Array.isArray(fp.points)&&fp.points.length>0&&fp.points.length<=1200&&fp.points.every(p=>finite(p,2))&&
    [f.width,f.height,f.fullWidth,f.fullHeight].every(n=>Number.isSafeInteger(n)&&n>0)&&
    [f.x,f.y].every(n=>Number.isSafeInteger(n)&&n>=0)&&f.x+f.width<=f.fullWidth&&f.y+f.height<=f.fullHeight&&
    f.ids instanceof Uint32Array&&f.ids.length===f.width*f.height&&f.ids.length<=4500000;
}
function project(p,fp){
  const x=(p[0]-fp.origin[0])/fp.scale,y=(p[1]-fp.origin[1])/fp.scale,z=(p[2]-fp.origin[2])/fp.scale,m=fp.matrix;
  const row=k=>m[k]*x+m[4+k]*y+m[8+k]*z+m[12+k],w=row(3);
  if(w<=0||Math.abs(row(2))>w)return null;
  return [(1+row(0)/w)*fp.width/2,(1-row(1)/w)*fp.height/2];
}
function inCapsule(p,a,b,r2){
  const x=b[0]-a[0],y=b[1]-a[1],u=p[0]-a[0],v=p[1]-a[1];
  const t=Math.max(0,Math.min(1,(u*x+v*y)/(x*x+y*y||1)));
  return (u-t*x)**2+(v-t*y)**2<=r2;
}
function cross2(a,b,x,y){return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);}
// One convex stroke capsule must contain the entire projected triangle. A
// concave bend in the polyline therefore cannot silently include its corner.
function covered(tri,fp,own,budget){
  if(tri.some(p=>!p))return false;
  let contained=false;
  for(let i=0;i<fp.points.length;i++){
    if(--budget.cells<0)return false;
    const a=fp.points[i],b=fp.points[Math.max(0,i-1)];
    if(tri.every(p=>inCapsule(p,a,b,fp.radius**2))){contained=true;break;}
  }
  if(!contained)return false;
  const f=fp.front,uv=tri.map(p=>[p[0]*f.fullWidth/fp.width-f.x,(1-p[1]/fp.height)*f.fullHeight-f.y]);
  const has=(x,y)=>x>=0&&y>=0&&x<f.width&&y<f.height&&own(f.ids[y*f.width+x]);
  if(uv.some(p=>!has(Math.floor(p[0]),Math.floor(p[1]))))return false;
  const [a,b,c]=uv,sign=Math.sign(cross2(a,b,...c));
  const x0=Math.ceil(Math.min(a[0],b[0],c[0])-.5),x1=Math.floor(Math.max(a[0],b[0],c[0])-.5);
  const y0=Math.ceil(Math.min(a[1],b[1],c[1])-.5),y1=Math.floor(Math.max(a[1],b[1],c[1])-.5);
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    if(--budget.cells<0)return false;
    if(sign*cross2(a,b,x+.5,y+.5)>=0&&sign*cross2(b,c,x+.5,y+.5)>=0&&sign*cross2(c,a,x+.5,y+.5)>=0&&!has(x,y))return false;
  }
  return true;
}
function manifoldFan(g,v){
  const incident=g.inc.subarray(g.offsets[v],g.offsets[v+1]);
  if(incident.length<3||incident.length>128)return false;
  const seen=new Set(),queue=[incident[0]];
  for(let i=0;i<queue.length;i++){
    const f=queue[i];if(seen.has(f))continue;seen.add(f);
    const start=3*f,k=g.idx.subarray(start,start+3).indexOf(v);
    if(k<0)return false;
    for(const edge of [k,(k+2)%3]){
      const n=g.neighbors[start+edge];if(n<0)return false;if(!seen.has(n))queue.push(n);
    }
  }
  return seen.size===incident.length;
}
// A point contact is separable only when it consists of exactly two
// disjoint, closed cycles. Walk oriented edge mates, never just proximity.
function splitFans(g,v){
  const start=g.offsets[v],end=g.offsets[v+1],n=end-start;
  if(n<6||n>24)return;
  function next(f){
    const k=3*f,i=g.idx[k]===v?0:g.idx[k+1]===v?1:g.idx[k+2]===v?2:-1;
    if(i<0)return -1;
    const h=g.neighbors[k+i];
    if(h<0)return -1;
    const b=g.idx[k+(i+1)%3];
    for(let j=0;j<3;j++)if(g.idx[3*h+j]===b&&g.idx[3*h+(j+1)%3]===v&&g.neighbors[3*h+j]===f)return h;
    return -1;
  }
  const first=g.inc[start];
  let k=first,count=0;
  do{ k=next(k);if(k<0||++count>n-3)return; }while(k!==first);
  if(count<3)return;
  const left=new Set(g.inc.subarray(start,end)),fans=[];
  if(left.size!==n)return;
  for(let i=0;i<2;i++){
    const a=left.values().next().value,cycle=[];k=a;
    do{if(!left.delete(k))return;cycle.push(k);k=next(k);}while(k!==a);
    if(cycle.length<3)return;
    fans.push(cycle);
  }
  if(!left.size)return fans;
}
function disk(g,faces,mask,separate){
  const ids=new Set(faces),vertices=new Set(),rim=new Map(),border=new Set();
  let hinges=0,rough=0,folded=0;
  for(const f of faces)for(let k=0;k<3;k++){
    const i=3*f+k,a=g.idx[i],b=g.idx[3*f+(k+1)%3],h=g.neighbors[i];
    vertices.add(a);
    if(ids.has(h)){
      if(h>f){
        hinges++;const cos=dot(normal(g,f),normal(g,h));
        if(cos<.7071)rough++;
        if(cos<.342)folded++;
      }
    }else{
      if(!mask.has(h)||rim.has(a))return null;
      rim.set(a,b);border.add(h);
    }
  }
  if(rim.size<3||vertices.size-(3*faces.length+rim.size)/2+faces.length!==1)return null;
  const start=rim.keys().next().value;let v=start;
  for(let i=0;i<rim.size;i++){v=rim.get(v);if(v===undefined||v===start&&i+1!==rim.size)return null;}
  if(v!==start)return null;
  for(const id of vertices)if(!manifoldFan(g,id)){
    if(!separate||rim.has(id))return null;
    const cycles=splitFans(g,id);
    if(!cycles)return null;
    const inside=cycles.find(q=>q.every(f=>ids.has(f)));
    const fixed=cycles.find(q=>q.every(f=>mask.has(f)));
    if(!inside||!fixed)return null;
    for(const f of fixed)separate.add(f);
  }
  return {vertices,border,rim,ids,rough:rough/(hinges||1),folded:folded/(hinges||1)};
}
function center(g,f){
  const a=point(g,g.idx[3*f]),b=point(g,g.idx[3*f+1]),c=point(g,g.idx[3*f+2]);
  return [0,1,2].map(k=>(a[k]+b[k]+c[k])/3);
}
function localBounds(g,vertices){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const v of vertices){
    const a=point(g,v);
    for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],a[k]);hi[k]=Math.max(hi[k],a[k]);}
  }
  return {span:Math.hypot(...hi.map((x,k)=>x-lo[k])),o:lo.map((x,k)=>(x+hi[k])/2)};
}
// A previous stroke may have selected the neighbouring strut as well. A
// foreground hit from that strut cannot certify this pocket, even in one group.
function frontConnected(g,p,required,mask,sameSide,bounds,budget){
  const {span,o}=bounds,queue=[...p.border].filter(sameSide),visited=new Set(queue);
  for(let i=0;i<queue.length;i++){
    if(--budget.walk<0)return false;
    const f=queue[i];required.delete(f);if(!required.size)return true;
    for(const n of g.neighbors.subarray(3*f,3*f+3)){
      if(n<0||!mask.has(n)||visited.has(n)||!sameSide(n)||dot(normal(g,f),normal(g,n))<.25)continue;
      visited.add(n);const c=center(g,n);
      if(Math.hypot(...c.map((x,k)=>x-o[k]))<2*span)queue.push(n);
    }
  }
  return !required.size;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// Distinguish a rough depression from its raised geometric mirror. Fit the
// visible shoulder independently of the unselected faces in a view-aligned
// coordinate chart; a consistently raised or uncertain pocket stays unmarked.
function lowerThanShoulder(g,faces,p,mask,view,bounds,minDepth=.018){
  const n=direction(view,bounds.o),raw=cross(n,Math.abs(n[0])<.7?[1,0,0]:[0,1,0]);
  const u=raw.map(x=>x/Math.hypot(...raw)),v=cross(n,u);
  const local=q=>{const d=q.map((x,k)=>(x-bounds.o[k])/bounds.span);return [dot(d,u),dot(d,v),dot(d,n)];};
  const reached=new Set(p.border);let outer=[...p.border];
  for(let depth=0;depth<8;depth++){
    const next=[];
    for(const f of outer)for(const h of g.neighbors.subarray(3*f,3*f+3)){
      if(mask.has(h)&&!reached.has(h)&&dot(normal(g,h),n)>.16){
        reached.add(h);next.push(h);
      }
    }
    outer=next;
  }
  const pts=[];
  for(const f of reached)if(dot(normal(g,f),n)>.16){
    const q=local(center(g,f));if(Math.hypot(...q)<2)pts.push(q);
  }
  if(pts.length<8)return false;
  const sectors=new Set(pts.map(([x,y])=>Math.floor((Math.atan2(y,x)+Math.PI)*4/Math.PI)%8));
  if(sectors.size<5)return false;
  const median=values=>values.sort((a,b)=>a-b)[values.length>>1];
  let coef=null,noise=0;
  for(let pass=0;pass<3;pass++){
    const eq=Array.from({length:3},()=>[0,0,0,0]);
    for(const [x,y,z] of pts){
      const error=coef?Math.abs(z-coef[0]-coef[1]*x-coef[2]*y):0;
      const weight=coef?Math.min(1,Math.max(.008,1.7*noise)/(error||1e-12)):1,r=[1,x,y];
      for(let j=0;j<3;j++){
        for(let k=0;k<3;k++)eq[j][k]+=weight*r[j]*r[k];
        eq[j][3]+=weight*r[j]*z;
      }
    }
    for(let i=0;i<3;i++){
      let row=i;for(let j=i+1;j<3;j++)if(Math.abs(eq[j][i])>Math.abs(eq[row][i]))row=j;
      [eq[i],eq[row]]=[eq[row],eq[i]];
      const pivot=eq[i][i];if(Math.abs(pivot)<1e-6)return false;
      for(let k=i;k<4;k++)eq[i][k]/=pivot;
      for(let j=0;j<3;j++)if(j!==i){const w=eq[j][i];for(let k=i;k<4;k++)eq[j][k]-=w*eq[i][k];}
    }
    coef=eq.map(row=>row[3]);
    noise=median(pts.map(([x,y,z])=>Math.abs(coef[0]+coef[1]*x+coef[2]*y-z)));
  }
  const depths=Array.from(faces,f=>{const [x,y,z]=local(center(g,f));return coef[0]+coef[1]*x+coef[2]*y-z;}).sort((a,b)=>a-b);
  return depths[depths.length>>1]>Math.max(minDepth,.6*noise)&&depths[Math.floor(depths.length*.25)]>-.35*noise;
}
// A disk alone also describes an intentional blind bore or the far side of a
// tube. For a self-occluding pocket require distributed sharp folds, an
// irregular rim, and actual connected rear wall behind the pocket.
function supportedPocket(g,faces,p,view,bounds,budget,supportFaces){
  if(faces.length<16||p.rim.size<8||p.rough<.20||p.folded<.06)return false;
  const {span,o}=bounds;
  if(!span)return false;
  // A nearly planar rim around a machined recess retains its separate boundary.
  let largest=0,rimPlane=null;
  const r=[...p.rim.keys()].map(v=>point(g,v)),a=r[0];
  const b=r.reduce((best,x)=>Math.hypot(...x.map((v,k)=>v-a[k]))>Math.hypot(...best.map((v,k)=>v-a[k]))?x:best,a);
  const u=[0,1,2].map(k=>b[k]-a[k]);
  for(const c of r){const v=[0,1,2].map(k=>c[k]-a[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
    if(l>largest){largest=l;rimPlane=n.map(x=>x/l);}}
  if(!rimPlane||r.every(x=>Math.abs(dot([x[0]-a[0],x[1]-a[1],x[2]-a[2]],rimPlane))<span*.035))return false;
  return rearWall(g,faces,p,view,bounds,budget,6,supportFaces);
}
function rearWall(g,faces,p,view,bounds,budget,reach,supportFaces,required,contacts){
  const {span,o}=bounds,hits=new Set(required);
  // A second fan touching this pocket at a single point is a fixed
  // witness during this operation. Record it separately only if it never
  // serves as an actual rim sample or rear-wall ray intersection.
  if(contacts&&required)for(const h of required)if(!supportFaces.has(h))contacts.add(h);
  for(const f of faces){
    const c=center(g,f),d=direction(view,c).map(x=>-x),end=c.map((x,k)=>x+d[k]*span*reach);
    let far=Infinity,farFace=-1;const crossings=[];
    const box=[...c.map((x,k)=>Math.min(x,end[k])),...c.map((x,k)=>Math.max(x,end[k]))];
    if(!S.queryGroup(g,box,h=>{
      if(p.ids.has(h))return;
      const t=S.rayTriangle(c,d,S.points(g,h));
      if(t<=span*1e-5||t>span*reach)return;
      crossings.push([h,t]);
      if(t<far&&t>=span*.18&&dot(normal(g,h),d)>.08){farFace=h;far=t;}
    },budget.rays))return false;
    if(farFace<0)return false;
    // Folds may cross the inward ray before it reaches supporting material.
    // Every intervening face, including that rear wall, must be reachable
    // around the original rim without traversing the proposed pocket.
    for(const [h,t] of crossings)if(t<=far){hits.add(h);contacts?.delete(h);}
    hits.add(farFace);
  }
  const witnesses=supportFaces?Array.from(hits):null;
  const queue=[...p.border],visited=new Set(queue);
  for(let i=0;i<queue.length;i++){
    if(--budget.walk<0)return false;
    const f=queue[i];hits.delete(f);
    if(!hits.size){
      if(witnesses)for(const h of witnesses)supportFaces.add(h);
      return true;
    }
    for(const n of g.neighbors.subarray(3*f,3*f+3)){
      if(n<0||p.ids.has(n)||visited.has(n))continue;
      visited.add(n);const c=center(g,n);
      if(Math.hypot(...c.map((x,k)=>x-o[k]))<(reach+.2)*span)queue.push(n);
    }
  }
  return false;
}
function complete(g,base,previous,fp,view,sameSide,edgeCos=.43){
  if(!base.length||!input(fp))return {faces:base,pockets:[]};
  const mask=new Set(previous);for(const f of base)mask.add(f);
  const starts=new Set();
  for(const f of base)for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0&&!mask.has(h))starts.add(h);
  const visited=new Set(),extra=[],pockets=[];
  const budget={walk:180000,cells:2400000,rays:{left:4000000}};
  for(const first of starts){
    if(visited.has(first))continue;
    let closed=true;const q=[first],ids=new Set(q);
    for(let i=0;i<q.length&&closed;i++)for(const n of g.neighbors.subarray(3*q[i],3*q[i]+3)){
      if(--budget.walk<0||n<0||visited.has(n)){closed=false;break;}
      if(!mask.has(n)&&!ids.has(n)){ids.add(n);q.push(n);if(q.length>MAX_POCKET){closed=false;break;}}
    }
    for(const f of q)visited.add(f);
    if(!closed||extra.length+q.length>MAX_EXTRA)continue;
    const p=disk(g,q,mask);if(!p)continue;
    const screen=new Map(),required=new Set(),bounds=localBounds(g,p.vertices);
    const own=f=>{
      if(ids.has(f))return true;
      if(!mask.has(f))return false;
      required.add(f);return true;
    };
    for(const v of p.vertices)screen.set(v,project(point(g,v),fp));
    if(!q.every(f=>covered([0,1,2].map(k=>screen.get(g.idx[3*f+k])),fp,own,budget)))continue;
    if(!frontConnected(g,p,required,mask,sameSide,bounds,budget))continue;
    // Small subpixel gaps in one smooth front-facing sheet need no back wall.
    const smooth=q.length<=32&&q.every(f=>sameSide(f)&&Array.from(g.neighbors.subarray(3*f,3*f+3)).every(n=>dot(normal(g,f),normal(g,n))>=edgeCos));
    if(!smooth){
      if(!lowerThanShoulder(g,q,p,mask,view,bounds)||!supportedPocket(g,q,p,view,bounds,budget))continue;
      const midpoint=[0,0,0];
      for(const v of p.vertices)for(let k=0;k<3;k++)midpoint[k]+=g.xyz[3*v+k]/p.vertices.size;
      pockets.push({faces:Uint32Array.from(q).sort(),normal:Array.from(direction(view,midpoint))});
    }
    for(const f of q)extra.push(f);
  }
  return {faces:extra.length?Uint32Array.from([...base,...extra]).sort():base,pockets};
}
// Shared between interactive picking and geometric whole-group discovery.
function verifyBlindDisk(g,faces,allowed,normal,budget,minDepth=.018){
  const mask=new Set(allowed);for(const f of faces)mask.delete(f);
  const p=disk(g,faces,mask);if(!p)return false;
  const bounds=localBounds(g,p.vertices),view={direction:normal};
  return lowerThanShoulder(g,faces,p,mask,view,bounds,minDepth)&&supportedPocket(g,faces,p,view,bounds,budget);
}
// Curved shoulders can already be signed and cross-validated in a local
// quadratic chart. Reuse the full manifold, irregular-fold and rear-wall
// tests for that chart without imposing a second, planar height reference.
function verifySupportedDisk(g,faces,allowed,normal,budget,supportFaces){
  const mask=new Set(allowed);for(const f of faces)mask.delete(f);
  const pocket=disk(g,faces,mask);if(!pocket)return false;
  return supportedPocket(g,faces,pocket,{direction:normal},localBounds(g,pocket.vertices),budget,supportFaces);
}
// A shallow one-sided basin has no overturned triangles. Its caller proves
// a signed enclosed floor separately. Keep the same manifold and connected
// material evidence behind every source triangle.
function verifyBackedDisk(g,faces,allowed,normal,budget,supportFaces,isolated,contacts){
  const mask=new Set(allowed);for(const f of faces)mask.delete(f);
  const fixed=isolated?new Set():undefined;
  const p=disk(g,faces,mask,fixed);if(!p)return false;
  // Keep the entire second fan well behind the lowest rim point and
  // require a path around the outside to it, without the removed faces.
  if(fixed){
    if(!fixed.size)return false;
    const low=Math.min(...Array.from(p.rim.keys(),v=>dot(point(g,v),normal)));
    for(const f of fixed)for(let k=0;k<3;k++){
      if(dot(point(g,g.idx[3*f+k]),normal)>=low-isolated.r*.5)return false;
    }
  }
  return rearWall(g,faces,p,{direction:normal},localBounds(g,p.vertices),budget,6,supportFaces,fixed,contacts);
}
const api={complete,verifyBlindDisk,verifySupportedDisk,verifyBackedDisk,splitFans};root.SurfaceFootprint214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
