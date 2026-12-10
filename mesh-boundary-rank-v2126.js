/* Optional conservative geometry-only start-stage ranking. No candidate or mesh mutation. */
(function(root){
'use strict';
const MAX_WORK=250000;
function measure(p,ix,nb,n,ids,mask){
 for(const t of ids)mask[t]=1;
 let perimeter=0,concave=0,strong=0,open=0,area=0;
 try{
  for(const t of ids){
   let i=t*3,a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
   area+=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*.5;
   for(let e=0;e<3;e++){
    const u=nb[i+e];if(u>=0&&mask[u])continue;
    let a=ix[i+e]*3,b=ix[i+(e+1)%3]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],l=Math.hypot(x,y,z);if(!(l>0))continue;
    perimeter+=l;if(u<0){open+=l;continue;}
    let j=u*3,ax=n[i],ay=n[i+1],az=n[i+2],bx=n[j],by=n[j+1],bz=n[j+2];
    if(!(ax||ay||az)||!(bx||by||bz)){open+=l;continue;}
    const ang=Math.atan2(((ay*bz-az*by)*x+(az*bx-ax*bz)*y+(ax*by-ay*bx)*z)/l,ax*bx+ay*by+az*bz)*180/Math.PI;
    concave+=l*Math.max(0,Math.min(1,-ang/30));if(ang<=-12)strong+=l;
   }
  }
 }finally{for(const t of ids)mask[t]=0;}
 return {score:perimeter?concave/perimeter:0,strong:perimeter?strong/perimeter:0,open:perimeter?open/perimeter:1,area};
}
function rank(p,ix,nb,n,list,index,seed){
 const current=list[index];if(!current||current.kind!=='shape'||current.bridged||current.ids.length<8||current.ids.length>MAX_WORK)return {index,changed:false};
 const eligible=[];let work=current.ids.length;
 for(let i=0;i<index;i++){const c=list[i];if(c.kind!=='shape'||c.bridged||c.ids.length<8||c.ids.length>=current.ids.length||!c.ids.includes(seed))continue;work+=c.ids.length;if(work>MAX_WORK)return {index,changed:false};eligible.push(i);}
 if(!eligible.length)return {index,changed:false};
 const mask=new Uint8Array(ix.length/3),base=measure(p,ix,nb,n,current.ids,mask);
 if(!(base.area>0)||base.open>.02||base.score>=.25)return {index,changed:false};
 let best=index,bestScore=-1,bestArea=-1;
 for(const i of eligible){const m=measure(p,ix,nb,n,list[i].ids,mask);
  if(m.open>.02||m.score<.8||m.strong<.85||!(m.area>=base.area*.6))continue;
  if(m.score>bestScore||(m.score===bestScore&&m.area>bestArea)){best=i;bestScore=m.score;bestArea=m.area;}
 }
 return {index:best,changed:best!==index};
}
root.MeshBoundaryRank2126={rank,measure};
})(globalThis);
