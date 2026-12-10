/* Local directional thickness estimate (SDF-inspired, not certified wall thickness).
 * Exact closed, oriented, single connected indexed shell only. No RGB or geometry mutation.
 */
(function(root){
'use strict';
const MAX_FACES=60000,MAX_REGION=6000,MAX_WORK=3000000,MIN_RATIO=1.7;
function prepare(p,ix,nb,n,seed){
 const count=ix.length/3;
 if(count>MAX_FACES||count<12||!Number.isInteger(seed)||seed<0||seed>=count)return null;
 if(nb.length!==ix.length||n.length!==ix.length)return null;
 const seen=new Uint8Array(count),q=new Uint32Array(count);let end=1;seen[seed]=1;q[0]=seed;
 let volume=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let k=0;k<p.length;k++){let j=k%3;lo[j]=Math.min(lo[j],p[k]);hi[j]=Math.max(hi[j],p[k]);}
 const span=Math.hypot(...hi.map((x,i)=>x-lo[i]));if(!(span>0))return null;
 const origin=lo;
 for(let h=0;h<end;h++){
  let t=q[h],i=t*3,a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
  if(Math.abs(Math.hypot(n[i],n[i+1],n[i+2])-1)>.02)return null;
  let ax=p[a]-origin[0],ay=p[a+1]-origin[1],az=p[a+2]-origin[2],bx=p[b]-origin[0],by=p[b+1]-origin[1],bz=p[b+2]-origin[2],cx=p[c]-origin[0],cy=p[c+1]-origin[1],cz=p[c+2]-origin[2];
  volume+=ax*(by*cz-bz*cy)+ay*(bz*cx-bx*cz)+az*(bx*cy-by*cx);
  for(let e=0;e<3;e++){let u=nb[i+e];if(u<0||u>=count||u===t)return null;let x=ix[i+e],y=ix[i+(e+1)%3];if(x===y)return null;
   let reciprocal=false;for(let j=0;j<3;j++)if(nb[u*3+j]===t&&ix[u*3+j]===y&&ix[u*3+(j+1)%3]===x){reciprocal=true;break;}
   if(!reciprocal)return null;if(!seen[u]){seen[u]=1;q[end++]=u;}
  }
 }
 if(end!==count||!(volume>0))return null;
 const bounds=new Float64Array(count*6),centers=new Float64Array(count*3);
 for(let t=0;t<count;t++)for(let j=0;j<3;j++){let i=t*3,a=p[ix[i]*3+j],b=p[ix[i+1]*3+j],c=p[ix[i+2]*3+j];bounds[t*6+j]=Math.min(a,b,c);bounds[t*6+j+3]=Math.max(a,b,c);centers[i+j]=(a+b+c)/3;}
 function build(ids){
  let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(const t of ids)for(let k=0;k<3;k++){min[k]=Math.min(min[k],bounds[t*6+k]);max[k]=Math.max(max[k],bounds[t*6+k+3]);}
  const node={min,max};if(ids.length<=8){node.ids=ids;return node;}
  let axis=0;for(let k=1;k<3;k++)if(max[k]-min[k]>max[axis]-min[axis])axis=k;
  ids.sort((a,b)=>centers[a*3+axis]-centers[b*3+axis]||a-b);let mid=ids.length>>>1;
  node.left=build(ids.slice(0,mid));node.right=build(ids.slice(mid));return node;
 }
 const tree=build(Array.from({length:count},(_,i)=>i));
 return {p,ix,nb,n,centers,tree,span,epsilon:Math.max(span*1e-8,1e-10)};
}
function boxHit(node,o,d,max){
 let a=0,b=max;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-14){if(o[i]<node.min[i]||o[i]>node.max[i])return Infinity;continue;}
  let x=(node.min[i]-o[i])/d[i],y=(node.max[i]-o[i])/d[i];if(x>y)[x,y]=[y,x];a=Math.max(a,x);b=Math.min(b,y);if(b<a)return Infinity;}
 return a;
}
function intersect(s,t,o,d){
 const {p,ix}=s,i=t*3,a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],hx=d[1]*vz-d[2]*vy,hy=d[2]*vx-d[0]*vz,hz=d[0]*vy-d[1]*vx,det=ux*hx+uy*hy+uz*hz;
 if(Math.abs(det)<=1e-12*Math.hypot(ux,uy,uz)*Math.hypot(vx,vy,vz))return Infinity;
 let x=o[0]-p[a],y=o[1]-p[a+1],z=o[2]-p[a+2],u=(x*hx+y*hy+z*hz)/det;
 if(u< -1e-9||u>1+1e-9)return Infinity;
 let qx=y*uz-z*uy,qy=z*ux-x*uz,qz=x*uy-y*ux,v=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(v< -1e-9||u+v>1+1e-9)return Infinity;
 let dist=(vx*qx+vy*qy+vz*qz)/det;return dist>s.epsilon?dist:Infinity;
}
function ray(s,t,o,d,budget){
 let best=s.span*1.01,face=-1,stack=[s.tree];while(stack.length){let node=stack.pop();if(++budget.work>MAX_WORK)throw Error('Dickenanalyse-Arbeitslimit');
  if(boxHit(node,o,d,best)===Infinity)continue;
  if(node.ids){for(const u of node.ids){if(++budget.work>MAX_WORK)throw Error('Dickenanalyse-Arbeitslimit');if(u===t)continue;let dist=intersect(s,u,o,d);if(dist<best){best=dist;face=u;}}}
  else {let a=boxHit(node.left,o,d,best),b=boxHit(node.right,o,d,best);if(a<b){if(b!==Infinity)stack.push(node.right);if(a!==Infinity)stack.push(node.left);}else{if(a!==Infinity)stack.push(node.left);if(b!==Infinity)stack.push(node.right);}}
 }
 if(face<0)return null;let i=face*3;if(s.n[i]*d[0]+s.n[i+1]*d[1]+s.n[i+2]*d[2]<.5)return null;return best;
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{let l=Math.hypot(...a);return a.map(x=>x/l);};
function sample(s,t,budget={work:0}){
 let i=t*3,inward=[-s.n[i],-s.n[i+1],-s.n[i+2]],basis=Math.abs(inward[0])<.8?[1,0,0]:[0,1,0],u=unit(cross(inward,basis)),v=cross(inward,u),cos=Math.cos(Math.PI/12),sin=Math.sin(Math.PI/12);
 const dirs=[inward,...[u,v].flatMap(a=>[-1,1].map(sign=>inward.map((x,k)=>x*cos+sign*a[k]*sin)))];
 const o=[s.centers[i],s.centers[i+1],s.centers[i+2]],values=[];
 for(let k=0;k<dirs.length;k++){let d=dirs[k],dist=ray(s,t,o,d,budget);if(dist!==null)values.push(dist*(k?cos:1));}
 if(values.length<3)return null;values.sort((a,b)=>a-b);let median=values[values.length>>>1];
 const consistent=values.filter(x=>Math.abs(x-median)<=median*.22);
 if(consistent.length<3||!(median>s.epsilon*10))return null;
 return median;
}
function select(s,ids,seed,sampleFn=sample){
 if(ids.length<12||ids.length>MAX_REGION||!ids.includes(seed))return null;
 const budget={work:0},ref=sampleFn(s,seed,budget);if(!(ref>0))return null;
 const allowed=new Set(ids),seen=new Set([seed]),accepted=[seed],excluded=new Set();
 for(let h=0;h<accepted.length;h++){
  let t=accepted[h];for(let e=0;e<3;e++){let u=s.nb[t*3+e];if(!allowed.has(u)||seen.has(u))continue;seen.add(u);let d=sampleFn(s,u,budget);if(!(d>0))return null;
   if(d>=ref*MIN_RATIO){excluded.add(u);continue;}
   // Ambiguous intermediate thickness is kept; only confidently thicker faces form the boundary.
   accepted.push(u);
  }
 }
 if(accepted.length<8||accepted.length<ids.length*.1||accepted.length>ids.length*.9||excluded.size<3)return null;
 return {ids:Uint32Array.from(accepted).sort(),seedThickness:ref,excluded:excluded.size,work:budget.work};
}
function variant(p,ix,nb,n,list,index,seed){
 const base=list[index];if(!base||base.bridged||!['shape','plane','shell'].includes(base.kind)||base.ids.length<12||base.ids.length>MAX_REGION)return {list,index,thicknessReason:'Auswahl außerhalb der lokalen Analysegrenze'};
 try{
  const s=prepare(p,ix,nb,n,seed);if(!s)return {list,index,thicknessReason:'Nur geschlossene, orientierte Einzelschalen bis 60.000 Dreiecke'};
  const v=select(s,base.ids,seed);if(!v)return {list,index,thicknessReason:'Kein ausreichend eindeutiger Dickenübergang'};
  const existing=list.findIndex(c=>c.ids.length===v.ids.length&&c.ids.every((t,i)=>t===v.ids[i]));
  if(existing>=0)return {list,index,thickness:{baseIndex:index,index:existing,seedThickness:v.seedThickness,excluded:v.excluded}};
  const out=list.slice();let at=out.findIndex(c=>c.ids.length>v.ids.length);if(at<0)at=out.length;
  out.splice(at,0,{...base,ids:v.ids,kind:'thickness',label:'Dickenbasierte Auswahl'});
  const next=index+(at<=index?1:0);
  return {list:out,index:next,thickness:{baseIndex:next,index:at,seedThickness:v.seedThickness,excluded:v.excluded},insertAt:at};
 }catch(err){return {list,index,thicknessReason:err.message};}
}
root.MeshThickness2128={prepare,sample,select,variant};
})(globalThis);
