/* Exact model RGB palette and additive selection helpers. No geometry inference. */
(function(root){
'use strict';
// Adaptive exact union: sparse sorted merge or dense one-bit-per-face mask.
// All result IDs are unique, ascending, in-range.
function union(parts){
 const by=new Map();let total=0;
 for(const {g,ids} of parts){if(!g||!ids?.length)continue;let a=by.get(g);if(!a){a=[];by.set(g,a);}a.push(ids);}
 const groups=new Map();
 for(const [g,arrays] of by){
  if(!Number.isSafeInteger(g.count)||g.count<=0||g.count>16777214)throw Error('Ungültige Modellgröße');
  let sum=0,ordered=true;
  for(const ids of arrays){sum+=ids.length;let prev=-1;for(let i=0;i<ids.length;i++){let t=ids[i];if(!Number.isInteger(t)||t<0||t>=g.count)throw Error('Auswahlindex außerhalb Modell');if(t<=prev)ordered=false;prev=t;}}
  if(arrays.length===1&&ordered){groups.set(g,arrays[0]);total+=arrays[0].length;continue;}
  let out;
  if(sum<=g.count/16){
   const work=new Uint32Array(sum);let at=0;for(const ids of arrays){work.set(ids,at);at+=ids.length;}work.sort();
   let n=0,last=-1;for(let i=0;i<work.length;i++){let t=work[i];if(t!==last){work[n++]=t;last=t;}}
   out=n===work.length?work:work.slice(0,n);
  }else{
   const mask=new Uint32Array(Math.ceil(g.count/32));let n=0;
   for(const ids of arrays)for(const t of ids){const i=t>>>5,bit=1<<(t&31);if(!(mask[i]&bit)){mask[i]|=bit;n++;}}
   out=new Uint32Array(n);let j=0;
   for(let i=0;i<mask.length;i++){let word=mask[i];while(word){let bit=word&-word;out[j++]=i*32+31-Math.clz32(bit);word=(word^bit)>>>0;}}
  }
  groups.set(g,out);total+=out.length;
 }
 return {groups,total,parts:parts.length};
}
// IDs are sorted by union. Walk chunks in order instead of binary-searching each face.
function forEachChunk(combined,visit){
 for(const [g,ids] of combined.groups){
  let j=0;
  for(const c of g.chunks){
   if(j===ids.length)break;
   if(ids[j]<c.local)throw Error('Auswahlblock fehlt');
   const start=j,end=c.local+c.n;
   while(j<ids.length&&ids[j]<end)j++;
   if(j>start)visit(c,ids,start,j);
  }
  if(j!==ids.length)throw Error('Auswahlblock fehlt');
 }
}
function forEachMask(combined,visit){
 forEachChunk(combined,(c,ids,start,end)=>{
  const mask=new Uint8Array(c.n*3);let i=start;
  while(i<end){let a=ids[i]-c.local,b=a;i++;
   while(i<end&&ids[i]-c.local===b+1){b++;i++;}
   mask.fill(1,a*3,(b+1)*3);
  }
  visit(c,mask);
 });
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
root.ViewerWorkflow2133={union,forEachChunk,forEachMask,palette,mergePalette,exactSample};
})(globalThis);
