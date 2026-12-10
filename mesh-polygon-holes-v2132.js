/* Bounded planar polygon hole triangulation, preserving original boundary vertices. */
(function(root){
'use strict';
const MAX_LOOP=24,MAX_PATCH=256,MAX_WORK=3000000;
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let l=Math.hypot(...a);return l>0?a.map(x=>x/l):null;};
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function onSegment(a,b,c,eps){return Math.abs(orient(a,b,c))<=eps&&dot(sub(c,a),sub(c,b))<=eps;}
function intersects(a,b,c,d,eps){
 const o=[orient(a,b,c),orient(a,b,d),orient(c,d,a),orient(c,d,b)];
 if(((o[0]>eps&&o[1]<-eps)||(o[0]<-eps&&o[1]>eps))&&((o[2]>eps&&o[3]<-eps)||(o[2]<-eps&&o[3]>eps)))return true;
 return onSegment(a,b,c,eps)||onSegment(a,b,d,eps)||onSegment(c,d,a,eps)||onSegment(c,d,b,eps);
}
function triangulate(points,eps){
 let n=points.length;if(n<3||n>MAX_LOOP)return null;
 let area=0;for(let i=0;i<n;i++){let a=points[i],b=points[(i+1)%n];area+=a[0]*b[1]-a[1]*b[0];}
 if(!(area>eps))return null;
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){if(j===i+1||i===0&&j===n-1)continue;if(intersects(points[i],points[(i+1)%n],points[j],points[(j+1)%n],eps))return null;}
 let ids=Array.from({length:n},(_,i)=>i),out=[];
 while(ids.length>3){
  let found=false;for(let j=0;j<ids.length;j++){
   let a=ids[(j+ids.length-1)%ids.length],b=ids[j],c=ids[(j+1)%ids.length];
   if(orient(points[a],points[b],points[c])<=eps)continue;
   if(ids.some(i=>i!==a&&i!==b&&i!==c&&orient(points[a],points[b],points[i])>=-eps&&orient(points[b],points[c],points[i])>=-eps&&orient(points[c],points[a],points[i])>=-eps))continue;
   out.push([a,b,c]);ids.splice(j,1);found=true;break;
  }if(!found)return null;
 }
 if(orient(...ids.map(i=>points[i]))<=eps)return null;out.push(ids);
 if(Math.abs(out.reduce((s,f)=>s+orient(...f.map(i=>points[i])),0)-area)>Math.max(eps*n,area*1e-8))return null;
 return out;
}
// Strict positive-area projected triangle overlap by separating axes. Shared edges are allowed.
function overlap(a,b,eps){
 for(const t of [a,b])for(let i=0;i<3;i++){const u=t[i],v=t[(i+1)%3],axis=[-(v[1]-u[1]),v[0]-u[0]],l=Math.hypot(...axis);if(l<=eps)continue;
  const x=a.map(p=>dot(p,axis)/l),y=b.map(p=>dot(p,axis)/l);
  if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=eps)return false;
 }return true;
}
async function analyze(g,boundary,badVertex,skip,faceColors,excluded,limit,yieldFn=async()=>{}){
 if(!(limit?.diameter>0))return {patches:[],reason:''};
 const p=g.xyz,ix=g.idx,n=ix.length/3,point=v=>Array.from(p.subarray(v*3,v*3+3));
 const outgoing=new Map(),incoming=new Map(),visited=new Set(),patches=[],reserved=new Set(excluded.flatMap(h=>h.vertices));let work=0;
 for(const e of boundary){outgoing.set(e.a,outgoing.has(e.a)?null:e);incoming.set(e.b,incoming.has(e.b)?null:e);}
 const bounds=vertices=>{let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const v of vertices){let q=point(v);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],q[j]);hi[j]=Math.max(hi[j],q[j]);}}return {lo,hi};};
 const patchBounds=excluded.map(h=>bounds(h.vertices));
 const hasEdge=(a,b)=>{for(let j=g.offsets[a];j<g.offsets[a+1];j++){const i=g.inc[j]*3;if(ix[i]===b||ix[i+1]===b||ix[i+2]===b)return true;}return false;};
 for(let k=0;k<boundary.length;k++){
  if(k%512===0)await yieldFn();
  if(patches.length>=MAX_PATCH)return {patches,reason:'Maximal 256 Polygonlöcher je Objekt; erneut prüfen.'};
  const e=boundary[k];if(visited.has(e))continue;let loop=[],cur=e;
  while(cur&&!visited.has(cur)&&loop.length<=MAX_LOOP){visited.add(cur);loop.push(cur);if(outgoing.get(cur.a)!==cur||incoming.get(cur.b)!==cur){cur=null;break;}cur=outgoing.get(cur.b);}
  if(cur!==e||loop.length<4||loop.length>MAX_LOOP)continue;
  let v=loop.map(x=>x.a);
  if(new Set(v).size!==v.length||v.some(x=>badVertex[x]||reserved.has(x)))continue;
  const colors=loop.map(x=>faceColors(x.t));if(colors.some(x=>!x)||colors.some(x=>x.current!==colors[0].current||x.original!==colors[0].original))continue;
  v=v.slice().reverse();let pts=v.map(point),origin=pts[0],local=pts.map(x=>sub(x,origin)),diam=0;
  for(let i=0;i<v.length;i++)for(let j=0;j<i;j++)diam=Math.max(diam,Math.hypot(...sub(local[i],local[j])));
  if(!(diam>0)||diam>limit.diameter)continue;
  let sum=[0,0,0];for(let i=0;i<v.length;i++){let c=cross(local[i],local[(i+1)%v.length]);sum=sum.map((x,j)=>x+c[j]);}
  const norm=unit(sum),tol=diam*1e-6;if(!norm||local.some(x=>Math.abs(dot(x,norm))>tol))continue;
  const basis=unit(local.find(x=>Math.hypot(...x)>tol)||[0,0,0]);if(!basis)continue;const axis=unit(cross(norm,basis));if(!axis)continue;
  const project=x=>{let q=sub(x,origin);return [dot(q,basis),dot(q,axis)];};
  const points=pts.map(project),parts=triangulate(points,diam*diam*1e-10);if(!parts)continue;
  // No invented internal edge already exists anywhere in this indexed group.
  const boundaryKeys=new Set(v.map((a,i)=>[a,v[(i+1)%v.length]].sort((a,b)=>a-b).join(':')));
  const faces=parts.map(f=>f.map(i=>v[i]));
  if(faces.some(f=>f.some((a,i)=>{let b=f[(i+1)%3];return !boundaryKeys.has([a,b].sort((a,b)=>a-b).join(':'))&&hasEdge(a,b);})))continue;
  if(loop.some(x=>{let i=x.t*3,a=point(ix[i]),b=point(ix[i+1]),c=point(ix[i+2]),n=unit(cross(sub(b,a),sub(c,a)));return !n||dot(n,norm)<.9659;}))continue;
  // Bounded overlap check against existing geometry in the same group.
  // Nonplanar triangles whose box can touch the patch are conservatively rejected unless
  // they lie on one side of the plane and touch only at existing boundary vertices.
  let lo=origin.slice(),hi=origin.slice();for(const a of pts)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],a[j]);hi[j]=Math.max(hi[j],a[j]);}
  if(patchBounds.some(b=>[0,1,2].every(j=>hi[j]+tol>=b.lo[j]&&lo[j]-tol<=b.hi[j])))continue;
  let vertexSet=new Set(v),patch2=parts.map(f=>f.map(i=>points[i])),conflict=false;
  for(let t=0;t<n;t++){
   if(++work>MAX_WORK)return {patches,reason:'Polygonloch-Prüflimit erreicht; weitere Stellen nicht geprüft.'};
   if(t&&t%32768===0)await yieldFn();
   let ids=Array.from(ix.subarray(t*3,t*3+3)),q=ids.map(point);
   if([0,1,2].some(j=>Math.max(...q.map(a=>a[j]))<lo[j]-tol||Math.min(...q.map(a=>a[j]))>hi[j]+tol))continue;
   if(skip[t]){conflict=true;break;}
   let d=q.map(a=>dot(sub(a,origin),norm));
   if(d.every(x=>Math.abs(x)<=tol)){
    let tri=q.map(project);
    if(patch2.some(f=>overlap(f,tri,tol))){conflict=true;break;}
   }else{
    let on=d.map((x,i)=>Math.abs(x)<=tol?i:-1).filter(i=>i>=0);
    if((d.every(x=>x>=-tol)||d.every(x=>x<=tol))&&on.length===1&&vertexSet.has(ids[on[0]]))continue;
    if((d.every(x=>x>=-tol)||d.every(x=>x<=tol))&&on.length===2&&boundaryKeys.has(on.map(i=>ids[i]).sort((a,b)=>a-b).join(':')))continue;
    conflict=true;break;
   }
  }
  if(conflict)continue;
  // Do not allow two proposed patches to reuse vertices.
  for(const a of v)reserved.add(a);patchBounds.push({lo,hi});
  patches.push({vertices:v,faces,current:colors[0].current,original:colors[0].original,diameter:diam});
 }
 return {patches,reason:''};
}
root.MeshPolygonHoles2132={analyze,triangulate,overlap};
})(globalThis);
