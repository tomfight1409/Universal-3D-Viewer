/* Optional local selection-mask smoothing, never changes mesh positions or RGB. */
(function(root){
'use strict';
const MAX_BASE=100000,MAX_RING=60000,MAX_FLIPS=512,COS=Math.cos(25*Math.PI/180);
function smooth(p,ix,nb,n,ids,seed){
 if(ids.length<12||ids.length>MAX_BASE||!ids.includes(seed))return null;
 const selected=new Set(ids),ring=new Set(),proposals=[];
 const area=t=>{let i=t*3,a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*.5;};
 let baseArea=0;
 for(const t of ids){baseArea+=area(t);for(let e=0;e<3;e++){const u=nb[t*3+e];if(u>=0&&!selected.has(u)){ring.add(t);ring.add(u);if(ring.size>MAX_RING)return null;}}}
 if(!(baseArea>0))return null;
 function evaluate(t){
  if(t===seed)return null;const i=t*3,inside=selected.has(t),neighbors=[];let same=0,perimeter=0,gain=0;
  if(Math.hypot(n[i],n[i+1],n[i+2])<.9)return null;
  for(let e=0;e<3;e++){
   const u=nb[i+e];if(u<0||u===t||neighbors.includes(u))return null;
   const a=ix[i+e],b=ix[i+(e+1)%3];if(a===b)return null;
   let reciprocal=false;for(let j=0;j<3;j++)if(nb[u*3+j]===t&&ix[u*3+j]===b&&ix[u*3+(j+1)%3]===a){reciprocal=true;break;}if(!reciprocal)return null;
   let j=u*3;if(Math.hypot(n[j],n[j+1],n[j+2])<.9||n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]<COS)return null;
   let l=Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]);if(!(l>0))return null;
   const equal=selected.has(u)===inside;neighbors.push(u);if(equal)same++;perimeter+=l;gain+=equal?-l:l;
  }
  // One same-state neighbor: a leaf removal or a concave notch addition; never split a selected component or create an isolated island by edge adjacency.
  const a=area(t);if(same!==1||gain<.08*perimeter||!(a>0))return null;
  return {t,inside,neighbors,gain,area:a};
 }
 for(const t of ring){const c=evaluate(t);if(c)proposals.push(c);}
 proposals.sort((a,b)=>b.gain-a.gain||a.t-b.t);
 const locked=new Set(),added=[],removed=[];let changeArea=0,gain=0;
 const countCap=Math.min(MAX_FLIPS,Math.max(1,Math.floor(ids.length*.04))),areaCap=baseArea*.03;
 for(const c of proposals){if(added.length+removed.length>=countCap)break;if(locked.has(c.t)||c.neighbors.some(u=>locked.has(u))||changeArea+c.area>areaCap)continue;
  const now=evaluate(c.t);if(!now||now.inside!==c.inside)continue;
  if(c.inside){selected.delete(c.t);removed.push(c.t);}else{selected.add(c.t);added.push(c.t);}locked.add(c.t);changeArea+=c.area;gain+=now.gain;
 }
 if(!added.length&&!removed.length)return null;
 return {ids:Uint32Array.from(selected).sort(),added:added.length,removed:removed.length,gain,areaFraction:changeArea/baseArea};
}
function variant(p,ix,nb,n,list,index,seed){
 const c=list[index];if(!c||!['shape','plane'].includes(c.kind)||c.bridged)return {list,index};
 const v=smooth(p,ix,nb,n,c.ids,seed);if(!v)return {list,index};
 let alternative=list.findIndex(x=>x.ids.length===v.ids.length&&x.ids.every((t,i)=>t===v.ids[i]));
 if(alternative>=0)return {list,index};
 const entry={...c,kind:'boundary',label:'Rand geglättet',ids:v.ids,boundarySmooth:true};
 const out=list.slice();let at=out.findIndex(x=>x.ids.length>v.ids.length);if(at<0)at=out.length;out.splice(at,0,entry);
 const baseIndex=index+(at<=index?1:0);
 return {list:out,index:baseIndex,boundarySmooth:{baseIndex,index:at,added:v.added,removed:v.removed,gain:v.gain,areaFraction:v.areaFraction}};
}
root.MeshBoundarySmooth2127={smooth,variant};
})(globalThis);
