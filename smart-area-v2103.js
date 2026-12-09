/* V2.10: bounded multi-candidate shape selection inspired by MeshSplitter area levels. */
(function(root){
'use strict';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>a.map((x,i)=>x-b[i]),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pause=()=>new Promise(r=>setTimeout(r,0));
function contains(ids,t){let l=0,h=ids.length-1;while(l<=h){let m=(l+h)>>1;if(ids[m]===t)return true;if(ids[m]<t)l=m+1;else h=m-1;}return false;}
function similar(a,b){if(Math.abs(a.length-b.length)>.02*Math.max(a.length,b.length))return false;let i=0,j=0,common=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){common++;i++;j++;}else if(a[i]<b[j])i++;else j++;}return a.length+b.length-2*common<.02*Math.max(a.length,b.length);}
async function candidates(g,graph,seed,G,opt={},progress=()=>{},yieldFn=pause){
 const n=g.idx.length/3,nb=graph.nb,max=Math.min(n,opt.limit||250000),span=opt.span||1,blocked=opt.blocked||(()=>false),visible=opt.visible||(()=>true),color=opt.same?(opt.color||(()=>0)):null,same=!!opt.same,source=same?color(seed):null,out=[],cache=new Map();
 if(seed<0||seed>=n||blocked(seed)||!visible(seed))return {list:[],index:0};
 function face(t){let f=cache.get(t);if(!f){f=G.face(g,t);if(cache.size<max*1.1)cache.set(t,f);}return f;}
 let f0=face(seed);if(!f0.area)return {list:[],index:0};
 const visited=new Uint8Array(n),q=new Uint32Array(max);
 function add(ids,label,kind){let a=Uint32Array.from(ids);a.sort();if(!a.length||out.some(x=>similar(x.ids,a)))return;out.push({ids:a,label,kind});}
 async function grow(label,kind,accept,limit=max){visited.fill(0);let head=0,end=1,selected=[],marks=[128,1024,8192,65536].filter(x=>x<limit),at=0,capped=false;q[0]=seed;visited[seed]=1;
  for(;head<end;head++){let t=q[head];if(opt.retainOccluded||visible(t))selected.push(t);for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<0||visited[u])continue;if(blocked(u)||same&&color(u)!==source||!accept(t,u))continue;if(end>=limit){capped=true;continue;}visited[u]=1;q[end++]=u;}if(head&&head%8192===0){await yieldFn();}}
  if(capped&&selected.length>128){for(let size of marks)if(size<selected.length)add(selected.slice(0,size),label+' · Zwischenstufe','transition');}
  add(selected,capped?label+' · begrenzt':label,kind);return selected.length;
 }
 add([seed],'Einzeldreieck','face');
 const planeTol=Math.max(span*.0006,1e-8),pcos=Math.cos(15*Math.PI/180);
 await grow('Ebene · fein','plane',(t,u)=>{let f=face(u);return f.area&&dot(f0.n,f.n)>=pcos&&Math.abs(dot(sub(f.p,f0.p),f0.n))<=planeTol;});progress(.15);
 // Convex curvature may continue, sharp corners and concave valleys are boundaries.
 for(let [threshold,label] of [[5,'Form · fein'],[15,'Form · mittel'],[30,'Form · grob']]){
  const cos=Math.cos(Math.min(75,35+threshold)*Math.PI/180),cc=Math.cos(threshold*Math.PI/180);
  await grow(label,'shape',(t,u)=>{let a=face(t),b=face(u),d=clamp(dot(a.n,b.n),-1,1);if(!a.area||!b.area||d<cos)return false;if(d>=cc)return true;let v=sub(b.p,a.p),s=dot(a.n,v)+dot(b.n,v.map(x=>-x));return s<=span*1e-8;});progress(.15+threshold/70);}
 if(same)await grow('Farbfleck · verbunden','color-patch',(t,u)=>color(u)===source);progress(.7);
 await grow('Glatte Form · Winkel','shape',(t,u)=>dot(face(t).n,face(u).n)>=Math.cos(40*Math.PI/180));progress(.85);
 await grow('Schale · verbunden','shell',()=>true);
 out.sort((a,b)=>a.ids.length-b.ids.length);
 // Add bounded, connected intermediate steps for large jumps, within the larger candidate only.
 const natural=out.slice();let extra=0;for(let i=1;i<natural.length&&extra<10;i++){let a=natural[i-1].ids,b=natural[i].ids,ratio=b.length/a.length;if(ratio<=3||!a.every(t=>contains(b,t)))continue;let steps=Math.min(3,Math.ceil(Math.log(ratio)/Math.log(3))-1),targets=Array.from({length:steps},(_,j)=>Math.round(a.length*Math.pow(ratio,(j+1)/(steps+1))));visited.fill(0);let head=0,end=0,ti=0;for(let t of a){visited[t]=1;q[end++]=t;}while(head<end&&ti<targets.length&&extra<10){let t=q[head++];for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<0||visited[u]||!contains(b,u)||end>=max)continue;visited[u]=1;q[end++]=u;if(ti<targets.length&&end>=targets[ti]){let old=out.length;add(q.subarray(0,end),'Form · Zwischenstufe','transition');if(out.length>old)extra++;ti++;}}if(head%8192===0)await yieldFn();}}out.sort((a,b)=>a.ids.length-b.ids.length);
 // Prefer a small meaningful shape, not an entire shell. All levels remain selectable.
 let index=out.findIndex(x=>x.kind==='shape'&&x.ids.length>=8&&x.ids.length<=Math.max(32,max*.6));
 if(index<0)index=out.findIndex(x=>x.kind==='plane'&&x.ids.length>1);
 if(index<0)index=out.findIndex(x=>x.kind==='color-patch'&&x.ids.length>1);
 if(index<0)index=out.findIndex(x=>x.kind==='shape'&&x.ids.length>1&&x.ids.length<=50000);
 if(index<0)index=0;progress(1);return {list:out,index};
}
root.SmartArea={candidates,contains,similar};
})(globalThis);
