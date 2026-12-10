/* V2.12 conservative, copy-only repair. Exact indexed edges; no global welding. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
async function analyze(g,C,maxEdge,faceColors,report=()=>{},yieldFn=pause){
 await C.adjacency(g,yieldFn);
 const ix=g.idx,p=g.xyz,n=ix.length/3,skip=new Uint8Array(n),badVertex=new Uint8Array(p.length/3);
 let degenerate=0,openEdges=0,nonManifold=0,winding=0,overflow=false;
 const boundary=[],maxBoundary=50000;
 const area=(a,b,c)=>{a*=3;b*=3;c*=3;let ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);};
 const distance=(a,b)=>{a*=3;b*=3;return Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);};
 for(let t=0;t<n;t++){let j=t*3,a=ix[j],b=ix[j+1],c=ix[j+2];if(a===b||a===c||b===c||area(a,b,c)===0){skip[t]=1;degenerate++;}if(t&&t%65536===0)await yieldFn();}
 let work=0;
 for(let t=0;t<n;t++){
  if(!skip[t])for(let e=0;e<3;e++){
   const a=ix[t*3+e],b=ix[t*3+(e+1)%3];let count=0,reverse=false,first=t;
   for(let j=g.offsets[a];j<g.offsets[a+1];j++){if(++work>Math.max(10000000,n*150))throw Error('Kantennetz zu komplex für diese Analyse.');let u=g.inc[j];if(u===t||skip[u])continue;let k=u*3;if(ix[k]!==b&&ix[k+1]!==b&&ix[k+2]!==b)continue;count++;first=Math.min(first,u);for(let z=0;z<3;z++)if(ix[k+z]===b&&ix[k+(z+1)%3]===a)reverse=true;}
   if(!count){openEdges++;if(boundary.length<maxBoundary)boundary.push({a,b,t});else overflow=true;}
   else if(count>1){badVertex[a]=badVertex[b]=1;if(first===t)nonManifold++;}
   else if(!reverse){badVertex[a]=badVertex[b]=1;if(first===t)winding++;}
  }
  if(t&&t%32768===0){report(t/n);await yieldFn();}
 }
 const holes=[];
 if(!overflow&&maxEdge>0){
  const outgoing=new Map(),incoming=new Map();
  for(const e of boundary){outgoing.set(e.a,outgoing.has(e.a)?null:e);incoming.set(e.b,incoming.has(e.b)?null:e);}
  const used=new Set();
  for(const e of boundary){
   if(used.has(e)||holes.length>=2048)continue;
   const f=outgoing.get(e.b),h=f&&outgoing.get(f.b);
   if(!f||!h||h.b!==e.a||e.a===f.b||outgoing.get(e.a)!==e||incoming.get(e.a)!==h||incoming.get(e.b)!==e||incoming.get(f.b)!==f)continue;
   used.add(e);used.add(f);used.add(h);
   const a=e.a,b=e.b,c=f.b;
   if(badVertex[a]||badVertex[b]||badVertex[c]||new Set([e.t,f.t,h.t]).size!==3||Math.max(distance(a,b),distance(b,c),distance(c,a))>maxEdge||!(area(a,b,c)>0))continue;
   let exists=false;for(let j=g.offsets[a];j<g.offsets[a+1];j++){let t=g.inc[j],k=t*3;if(skip[t])continue;if((ix[k]===b||ix[k+1]===b||ix[k+2]===b)&&(ix[k]===c||ix[k+1]===c||ix[k+2]===c)){exists=true;break;}}
   if(exists)continue;
   const colors=[e,f,h].map(x=>faceColors(x.t));if(colors.some(x=>!x)||colors.some(x=>x.current!==colors[0].current||x.original!==colors[0].original))continue;
   holes.push({vertices:[a,c,b],current:colors[0].current,original:colors[0].original});
  }
 }
 report(1);return {skip,holes,degenerate,openEdges,nonManifold,winding,overflow};
}
function copyRows(items,opts,C){
 const rows=[];let removed=0,filled=0;
 for(const {group,top,plan} of items){
  for(const ch of group.chunks){
   const push=(a,b)=>{if(b>a)rows.push({p:ch.p.subarray(a*9,b*9),c:ch.c.subarray(a*9,b*9),original:ch.original.subarray(a*9,b*9),part:group.part,label:group.label});};
   if(!opts.degenerate){push(0,ch.n);continue;}
   let start=0;for(let i=0;i<ch.n;i++)if(plan.skip[ch.local+i]){push(start,i);start=i+1;removed++;}push(start,ch.n);
  }
  if(opts.holes&&plan.holes.length){
   const p=new Float32Array(plan.holes.length*9),c=new Uint8Array(p.length),original=new Uint8Array(p.length);
   for(let i=0;i<plan.holes.length;i++){const h=plan.holes[i];for(let j=0;j<3;j++)p.set(top.xyz.subarray(h.vertices[j]*3,h.vertices[j]*3+3),i*9+j*3);C.flatColor(c,i*9,h.current);C.flatColor(original,i*9,h.original);}
   rows.push({p,c,original,part:group.part,label:group.label});filled+=plan.holes.length;
  }
 }
 const triangles=rows.reduce((n,r)=>n+r.p.length/9,0);
 if(!triangles||triangles>16777214)throw Error('Keine gültige Projektgröße nach Reparatur.');
 return {rows,removed,filled,triangles};
}
root.MeshRepair212={analyze,copyRows};
})(globalThis);
