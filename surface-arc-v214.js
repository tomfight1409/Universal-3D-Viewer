/* Connect the visible side of a transition to a verified tube end.
   These partial arcs cannot replace a full ring or authorize a new cap. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const {point,tri,add,dot,cross,unit,quant}=S;
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const wrap=a=>a>Math.PI?a-2*Math.PI:a< -Math.PI?a+2*Math.PI:a;

function frame(t,side){
 if(t.cuts.length<8)return null;
 const cuts=side<0?t.cuts.slice().reverse():t.cuts,{F}=t,end=cuts.at(-1);
 // A normal end of the search window is not a transition.
 if(Math.abs(end.h)>=11.99*t.step)return null;
 const center=c=>add(add(add(F.origin,F.n,c.h),F.u,c.cx),F.v,c.cy);
 const o=center(end),n=unit(add(o,center(cuts.at(-8)),-1));
 if(side*dot(n,F.n)<.83)return null;
 const v=unit(cross(n,F.u)),u=cross(v,n);
 return {o,n,u,v,r:end.r,start:end.faces};
}
function projector(g,{o,n,u,v,r}){
 const uv=new Map();
 return id=>{
  if(!uv.has(id)){
   const d=add(point(g,id),o,-1),x=dot(d,u)/r,y=dot(d,v)/r,h=dot(d,n)/r;
   const a=Math.atan2(y,x),rho=Math.hypot(x,y);
   uv.set(id,{a,rho,h,dir:unit(add(u.map(k=>x*k),v,y))});
  }
  return uv.get(id);
 };
}
// Walk only reciprocal edges. The tangent and local radius crop the walk,
// never select a vertex by its distance to a neighbouring branch.
function follow(g,t,side,b){
 const F=frame(t,side);if(!F)return null;
 const project=projector(g,F),queue=[...F.start],seen=new Set(queue);
 let edge=0;
 for(let i=0;i<queue.length;i++){
  if(i>=7000||--b.walk<0){b.limited=true;return null;}
  const f=queue[i];
  for(const h of g.neighbors.subarray(f*3,f*3+3)){
   if(h<0||seen.has(h))continue;
   seen.add(h);
   const ids=tri(g,h);
   if(ids.some(id=>{
    const p=project(id);
    return p.h< -3.4||p.h>4.12||p.rho<.56||p.rho>1.48||dot(normal(g,h),p.dir)<.01;
   }))continue;
   queue.push(h);
   for(const id of ids)edge=Math.max(edge,project(id).h);
  }
 }
 if(edge<.96)return null;
 return {F,edge,ids:Uint32Array.from(queue)};
}

// Two disjoint sampling rings on the unwrapped wall. Interpolate each pair
// of opposite measured shoulders to the center, compensating for unequal
// sample distances. Check the lowest quartile and both independent medians.
function estimate(rings,p){
 const targets=[];
 for(const a of rings){
  const pair=[];
  let across=false,along=false;
  for(let i=0;i<8;i++){
   const l=a[i],m=a[i+8];if(!l||!m)continue;
   const r=(l.rho*m.l+m.rho*l.l)/(m.l+l.l);
   pair.push(r);
   if(r>p.rho+.009){
    if(i<=1||i>=7)across=true;
    if(i>=3&&i<=5)along=true;
   }
  }
  if(!along||!across||pair.length<4||quant(pair,.25)<p.rho-.01)return null;
  targets.push(quant(pair,.5));
 }
 const diff=Math.abs(targets[0]-targets[1]),gap=Math.min(...targets)-p.rho;
 // On a smooth bend the apparent gap grows roughly quadratically
 // with ring distance. Require a localized loss already at the near ring.
 if(diff>.055||gap<.017||gap>.22||targets[0]-p.rho<.56*(targets[1]-p.rho))return null;
 return gap-Math.max(.011,diff*.65);
}
function fit(g,chart,id,blocked,b,scale){
 const {faces,project}=chart,p=project(id);
 const queue=[fan(g,id)[0]],seen=new Set(queue),used=new Set();
 const rings=[new Array(16),new Array(16)];
 let rough=0;
 for(let i=0;i<queue.length;i++){
  if(i>=900){S.note(b,'span');return null;}
  if(--b.walk<0||--b.arcWalk<0){b.limited=true;return null;}
  const f=queue[i],ids=tri(g,f);
  let expand=false;
  for(const w of ids){
   const q=project(w),x=wrap(q.a-p.a),y=q.h-p.h,l=Math.hypot(x,y)/scale;
   if(l<.67)expand=true;
   if(l<.22||l>.67||used.has(w)||blocked.has(f))continue;
   used.add(w);
   const align=dot(normal(g,f),q.dir);
   if(align<.91)rough++;
   if(align<.52)continue;
   const ang=Math.atan2(y,x)*8/Math.PI+16,k=Math.round(ang),j=k%16;
   const ring=l<.42?0:1,dist=Math.abs(l-(ring?.52:.32))+.14*Math.abs(ang-k);
   const v=rings[ring][j];
   if(!v||v.dist>dist)rings[ring][j]={dist,rho:q.rho,l};
  }
  if(expand)for(const h of g.neighbors.subarray(f*3,f*3+3)){
   if(!seen.has(h)&&faces.has(h)){seen.add(h);queue.push(h);}
  }
 }
 return rough>=3?estimate(rings,p):null;
}
function clear(g,id,dir,r,b){
 const q=point(g,id),reach=.56*r,end=add(q,dir,reach);
 const bounds=q.map((x,k)=>Math.min(x,end[k])).concat(q.map((x,k)=>Math.max(x,end[k])));
 let blocked=false;
 return Spatial.queryGroup(g,bounds,f=>{
  if(tri(g,f).includes(id))return;
  if(Spatial.rayTriangle(q,dir,Spatial.points(g,f))<reach){blocked=true;return false;}
 },b)&&!blocked;
}
function propose(g,arc,permitted,prior,opt,b,backFace,rounded){
 const {F,ids,edge}=arc,project=projector(g,F),faces=new Set(ids);
 const chart={project,faces,r:F.r},moves=new Map(),tested=new Set(),walls=new Map();
 for(const f of ids)for(const id of tri(g,f)){
  if(tested.has(id))continue;
  tested.add(id);
  const a=project(id),fs=fan(g,id);
  if(a.h< -2.94||a.h>edge-.25||a.rho<.62||a.rho>1.34||fs.length<4)continue;
  if(!permitted(id)||fs.some(h=>!faces.has(h)||dot(a.dir,normal(g,h))<.45))continue;
  if(fs.reduce((sum,h)=>sum+dot(a.dir,normal(g,h)),0)<.8*fs.length)continue;
  let gap=null;
  for(const scale of [1,.73,1.28]){
   gap=fit(g,chart,id,prior,b,scale);
   if(b.walk<0||b.arcWalk<0)return null;
   if(gap!==null)break;
  }
  if(!(gap>.003+.003*(3-opt.fillSensitivity)))continue;
  const wall=backFace(g,id,{rho:F.r*a.rho,dir:a.dir},chart,b,prior);
  if(wall<0||!clear(g,id,a.dir,F.r,b)){
   S.note(b,'wall');if(b.left<0)return null;
   continue;
  }
  const q=point(g,id),delta=Math.min(.028*F.r,opt.maxMove,gap*F.r)*opt.deepStrength;
  const m=rounded(q,a.dir,delta);
  if(!m.every((x,k)=>x===q[k])){moves.set(id,m);walls.set(id,wall);}
 }
 // A stationary witness can lie outside a brush mask. It is read only.
 // Resolve conflicts simultaneously so iteration order cannot choose a side.
 const conflicts=[];
 for(const [id,f] of walls)if(tri(g,f).some(v=>moves.has(v)))conflicts.push(id);
 for(const id of conflicts)moves.delete(id);
 return {moves,walls};
}
const api={follow,propose};root.SurfaceArc214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
