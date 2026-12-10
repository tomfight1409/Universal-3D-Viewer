/* Exact model RGB palette and additive selection helpers. No geometry inference. */
(function(root){
'use strict';
function union(parts){
 const by=new Map();let total=0;
 for(const {g,ids} of parts){if(!g||!ids?.length)continue;let a=by.get(g);if(!a){a=[];by.set(g,a);}a.push(ids);}
 const groups=new Map();
 for(const [g,arrays] of by){
  if(arrays.length===1){groups.set(g,arrays[0]);total+=arrays[0].length;continue;}
  const mask=new Uint8Array(g.count);let n=0;
  for(const ids of arrays)for(const t of ids){if(t>=g.count)throw Error('Auswahlindex außerhalb Modell');if(!mask[t]){mask[t]=1;n++;}}
  const out=new Uint32Array(n);let j=0;for(let t=0;t<mask.length;t++)if(mask[t])out[j++]=t;
  groups.set(g,out);total+=n;
 }
 return {groups,total,parts:parts.length};
}
function palette(chunks,original=false,limit=1024){
 const counts=new Map();let limited=false;
 for(const chunk of chunks){const c=original?(chunk.original||chunk.c):chunk.c;if(!c)continue;
  for(let i=0;i<c.length;i+=3){let k=(c[i]<<16)|(c[i+1]<<8)|c[i+2],n=counts.get(k);if(n!==undefined)counts.set(k,n+1);else if(counts.size<limit)counts.set(k,1);else limited=true;}
 }
 return {keys:[...counts].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(x=>x[0]),limited};
}
function mergePalette(current,original){return [...new Set([...current,...original])];}
function exactSample(c,i){return (c[i*9]<<16)|(c[i*9+1]<<8)|c[i*9+2];}
root.ViewerWorkflow2122={union,palette,mergePalette,exactSample};
})(globalThis);
