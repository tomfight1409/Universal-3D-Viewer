/* Conservative isolated vertex correction; no global mesh smoothing. */
(function(root){
'use strict';
const MAX_FACES=200000,MAX_MOVES=512,COS=Math.cos(15*Math.PI/180);
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],length=a=>Math.hypot(...a);
const unit=a=>{const l=length(a);return l>0?a.map(x=>x/l):null;};
const point=(p,v)=>Array.from(p.subarray(v*3,v*3+3));
async function analyze(g,C,colors,limit,report=()=>{},yieldFn=async()=>{}){
 const {xyz:p,idx:ix}=g,n=ix.length/3,nv=p.length/3;
 if(n>MAX_FACES)return {moves:[],reason:'Gruppe über 200.000 Dreiecke'};
 if(!(limit?.shift>0&&limit?.radius>0))return {moves:[],reason:'Ungültige Glättungsgrenze'};
 await C.adjacency(g,yieldFn);
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i++){let k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i]);}
 const eps=Math.max(Math.max(...hi.map((x,i)=>x-lo[i]))*1e-8,1e-12);
 const locked=new Uint8Array(nv),moves=[],targets=new Map();
 function candidate(v){
  const pt=point(p,v);
  if(pt.some((x,i)=>x===lo[i]||x===hi[i]))return null;
  let start=g.offsets[v],end=g.offsets[v+1],degree=end-start;
  if(degree<4||degree>16)return null;
  const next=new Map(),incoming=new Set();let color=null;
  for(let j=start;j<end;j++){
   let t=g.inc[j],i=t*3,k=0;while(k<3&&ix[i+k]!==v)k++;
   if(k===3)return null;
   let a=ix[i+(k+1)%3],b=ix[i+(k+2)%3];
   if(a===b||a===v||b===v||next.has(a)||incoming.has(b))return null;
   let c=colors(t);if(!c||color&&(c.current!==color.current||c.original!==color.original))return null;color=c;
   next.set(a,b);incoming.add(b);
  }
  let first=next.keys().next().value,ring=[],u=first;
  do{if(!next.has(u)||ring.length>=degree||locked[u])return null;ring.push(u);u=next.get(u);}while(u!==first);
  if(ring.length!==degree)return null;
  const q=ring.map(u=>point(p,u)),center=[0,0,0];for(const x of q)for(let k=0;k<3;k++)center[k]+=x[k]/degree;
  let sum=[0,0,0];for(let i=0;i<degree;i++){let a=cross(sub(q[i],center),sub(q[(i+1)%degree],center));for(let k=0;k<3;k++)sum[k]+=a[k];}
  const norm=unit(sum);if(!norm)return null;
  const radii=q.map(x=>length(sub(x,center))),r=Math.max(...radii);
  if(!(r>eps)||r>limit.radius||Math.min(...radii)<r*.25)return null;
  const h=dot(sub(pt,center),norm),abs=Math.abs(h);
  if(abs<Math.max(eps*4,r*.015,limit.shift*.05)||abs>Math.min(limit.shift,r*.12))return null;
  if(q.some(x=>Math.abs(dot(sub(x,center),norm))>Math.min(abs*.1,r*.005)))return null;
  const dest=pt.map((x,i)=>Math.fround(x-h*norm[i]));
  const dist=length(sub(dest,pt));
  if(!(dist>eps)||dist>limit.shift||dest.some((x,i)=>x<lo[i]||x>hi[i])||Math.abs(dot(sub(dest,center),norm))>abs*.1)return null;
  for(let i=0;i<degree;i++){
   let a=q[i],b=q[(i+1)%degree],c=q[(i+2)%degree],edge=sub(b,a);
   if(dot(cross(edge,sub(c,b)),norm)<=eps*eps||dot(cross(edge,sub(dest,a)),norm)<=eps*eps)return null;
   const before=cross(sub(a,pt),sub(b,pt)),after=cross(sub(a,dest),sub(b,dest)),bn=unit(before),an=unit(after);
   if(!bn||!an||dot(bn,norm)<COS||dot(an,bn)<COS||length(after)<length(before)*.8||length(after)>length(before)*1.02)return null;
  }
  return {v,from:pt,to:dest,dist,ring};
 }
 for(let v=0;v<nv&&moves.length<MAX_MOVES;v++){
  if(!locked[v]){let m=candidate(v);if(m){moves.push(m);locked[v]=1;for(const u of m.ring)locked[u]=1;let k=m.to.join(',');if(!targets.has(k))targets.set(k,[]);targets.get(k).push(m);}}
  if(v%4096===0){report(v/nv);await yieldFn();}
 }
 const rejected=new Set();for(const a of targets.values())if(a.length>1)for(const m of a)rejected.add(m.v);
 for(let v=0;v<nv&&targets.size;v++){const a=targets.get(point(p,v).join(','));if(a)for(const m of a)rejected.add(m.v);if(v%16384===0)await yieldFn();}
 report(1);return {moves:moves.filter(m=>!rejected.has(m.v)),reason:moves.length>=MAX_MOVES?'Korrekturlimit erreicht; erneut prüfen möglich':''};
}
function positions(ch,top,moves){
 if(!moves.size)return ch.p;
 let out=null;for(let i=0;i<ch.n*3;i++){let v=top.idx[ch.local*3+i],m=moves.get(v);if(!m)continue;if(!out)out=ch.p.slice();out.set(m.to,i*3);}
 return out||ch.p;
}
root.MeshSmooth2131={analyze,positions};
})(globalThis);
