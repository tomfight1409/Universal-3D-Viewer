/* V2.2 conservative local color analysis. No geometry mutation. */
(function(root){
'use strict';
const NONE=0xffffffff;
const pause=()=>new Promise(r=>setTimeout(r,0));
function colorsOf(group,C){let a=new Uint32Array(group.count);for(let c of group.chunks)for(let i=0;i<c.n;i++){let k=C.faceKey(c.c,i);a[c.local+i]=C.sameFlat(c.c,i*9,k)?k:NONE;}return a;}
function len(p,a,b){a*=3;b*=3;return Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);}
async function graph(g,angle,C,report=()=>{},yieldFn=pause){
 await C.adjacency(g,yieldFn);let n=g.idx.length/3,nb=new Int32Array(n*3).fill(-1),area=new Float64Array(n),normal=new Float32Array(n*3),p=g.xyz,ix=g.idx,total=0;
 for(let t=0;t<n;t++){let i=t*3,a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);area[t]=l/2;total+=area[t];if(l){normal[i]=x/l;normal[i+1]=y/l;normal[i+2]=z/l;}if(t&&t%65536===0)await yieldFn();}
 let cos=Math.cos(angle*Math.PI/180);
 for(let t=0;t<n;t++){let i=t*3;if(!area[t])continue;for(let e=0;e<3;e++){let a=ix[i+e],b=ix[i+(e+1)%3];if(a===b)continue;let other=-1,matches=0;
  for(let j=g.offsets[a];j<g.offsets[a+1];j++){let u=g.inc[j];if(u===t)continue;let k=u*3;if(ix[k]!==b&&ix[k+1]!==b&&ix[k+2]!==b)continue;matches++;other=u;if(matches>1)break;}
  if(matches!==1||!area[other])continue;let k=other*3,d=normal[i]*normal[k]+normal[i+1]*normal[k+1]+normal[i+2]*normal[k+2];if(angle<180&&d<cos-1e-6)continue;nb[i+e]=other;
 }if(t&&t%32768===0){report(t/n);await yieldFn();}}
 return {nb,area,total};
}
function distance(a,b){return Math.hypot((a>>>16)-(b>>>16),((a>>>8)&255)-((b>>>8)&255),(a&255)-(b&255));}
async function paletteMap(labels,area,locked,strength,yieldFn=pause){let totals=new Map();for(let i=0;i<labels.length;i++){let k=labels[i];if(k!==NONE)totals.set(k,(totals.get(k)||0)+area[i]);if(i&&i%65536===0)await yieldFn();}if(totals.size>2048)return {map:new Map(),skipped:true};let sorted=[...totals].sort((a,b)=>b[1]-a[1]||a[0]-b[0]),map=new Map(),canonical=[];let threshold=4+strength*.26;for(let [k,w] of sorted){if(locked.has(k)){canonical.push([k,w]);continue;}let target=null,best=Infinity;for(let [j,v] of canonical){if(v<w*1.5)continue;let d=distance(k,j);if(d<=threshold&&d<best){target=j;best=d;}}if(target===null)canonical.push([k,w]);else map.set(k,target);}return {map,skipped:false};}
async function analyze(g,labels,opts,C,report=()=>{},yieldFn=pause){
 let n=labels.length,reason=new Uint8Array(n),out=labels.slice(),strength=Math.max(0,Math.min(100,Number(opts.strength)||0)),counts={spots:0,edges:0,palette:0},locked=opts.locked||new Set(),protectedFaces=opts.protectedFaces,skippedPalette=false;
 if(!strength||!n)return {out,reason,counts,skippedPalette};
 let isLocked=t=>labels[t]===NONE||locked.has(labels[t])||!!protectedFaces?.[t];
 let {nb,area,total}=await graph(g,opts.geometry===false?180:(opts.angle||45),C,x=>report('Kantennetz',x),yieldFn),ix=g.idx,p=g.xyz;
 if(opts.spots){let seen=new Uint8Array(n),q=new Uint32Array(n),maxArea=total*(0.000015+0.0012*(strength/100)**2),maxFaces=Math.round(12+600*(strength/100)**2),done=0;
  for(let seed=0;seed<n;seed++){if(seen[seed])continue;let col=labels[seed];seen[seed]=1;if(col===NONE)continue;let end=1,sum=0,unsafe=false,border=0,weights=new Map();q[0]=seed;
   for(let h=0;h<end;h++){let t=q[h],i=t*3;sum+=area[t];if(isLocked(t)||!area[t])unsafe=true;
    for(let e=0;e<3;e++){let u=nb[i+e];if(u<0){unsafe=true;continue;}if(labels[u]===col){if(!seen[u]){seen[u]=1;q[end++]=u;}continue;}let w=len(p,ix[i+e],ix[i+(e+1)%3]);border+=w;if(labels[u]!==NONE)weights.set(labels[u],(weights.get(labels[u])||0)+w);}
    if(h&&h%32768===0)await yieldFn();
   }
   if(!unsafe&&sum<=maxArea&&end<=maxFaces&&border>0){let best=-1,w=0;for(let [k,v] of weights)if(v>w){best=k;w=v;}if(best>=0&&w/border>=.92-.12*strength/100){for(let h=0;h<end;h++){out[q[h]]=best;reason[q[h]]=1;}counts.spots+=end;}}
   done+=end;if(done>=32768){report('Farbflecken',seed/n);done=0;await yieldFn();}
  }
 }
 if(opts.edges){let base=out.slice();for(let t=0;t<n;t++){if(isLocked(t)||reason[t]||!area[t])continue;let i=t*3,ns=[nb[i],nb[i+1],nb[i+2]];if(ns.some(u=>u<0||base[u]===NONE))continue;let own=base[t],a=base[ns[0]],b=base[ns[1]],c=base[ns[2]],target=a===b||a===c?a:b===c?b:NONE;if(target===NONE||target===own)continue;let votes=0,weight=0,totalW=0;for(let e=0;e<3;e++){let w=len(p,ix[i+e],ix[i+(e+1)%3]);totalW+=w;if(base[ns[e]]===target){votes++;weight+=w;}}if(votes>=2&&totalW>0&&weight/totalW>=.84-.20*strength/100){out[t]=target;reason[t]=2;counts.edges++;}if(t&&t%32768===0){report('Farbgrenzen',t/n);await yieldFn();}}
 }
 if(opts.palette){let pm=await paletteMap(out,area,locked,strength,yieldFn);skippedPalette=pm.skipped;for(let t=0;t<n;t++){if(!isLocked(t)&&pm.map.has(out[t])){let k=pm.map.get(out[t]);if(k!==out[t]){out[t]=k;if(!reason[t]){reason[t]=3;counts.palette++;}}}if(t&&t%65536===0){report('Ähnliche Farben',t/n);await yieldFn();}}}
 // Only count net modifications, never modify protected or mixed faces.
 counts={spots:0,edges:0,palette:0};for(let t=0;t<n;t++){if(isLocked(t)||out[t]===labels[t]){out[t]=labels[t];reason[t]=0;}else if(reason[t]===1)counts.spots++;else if(reason[t]===2)counts.edges++;else if(reason[t]===3)counts.palette++;}
 return {out,reason,counts,skippedPalette};
}
root.AutoColor={NONE,colorsOf,graph,analyze,paletteMap,distance};
})(globalThis);
