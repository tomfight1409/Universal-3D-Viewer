/* Exact model RGB palette and additive selection helpers. No geometry inference. */
(function(root){
'use strict';
// Adaptive exact union: sparse sorted merge or dense one-bit-per-face mask.
// All result IDs are unique, ascending, in-range.
function mostlyRuns(arrays){
 let adjacent=0,probes=0;
 for(const ids of arrays){const count=Math.min(128,ids.length-1);for(let i=0;i<count;i++){const j=Math.floor(i*(ids.length-1)/count);probes++;if(ids[j+1]===ids[j]+1)adjacent++;}}
 return probes>0&&adjacent/probes>=.5;
}
function union(parts){
 const by=new Map();let total=0;
 for(const {g,ids} of parts){if(!g||!ids?.length)continue;let a=by.get(g);if(!a){a=[];by.set(g,a);}a.push(ids);}
 const groups=new Map();
 for(const [g,arrays] of by){
  if(!Number.isSafeInteger(g.count)||g.count<=0||g.count>16777214)throw Error('Ungültige Modellgröße');
  let sum=0;for(const ids of arrays)sum+=ids.length;
  if(arrays.length===1){
   const ids=arrays[0],typed=ids instanceof Uint32Array;let prev=-1,ordered=true;
   for(let i=0;i<ids.length;i++){let t=ids[i];if(typed?t>=g.count:!Number.isInteger(t)||t<0||t>=g.count)throw Error('Auswahlindex außerhalb Modell');if(t<=prev)ordered=false;prev=t;}
   if(ordered){groups.set(g,ids);total+=ids.length;continue;}
  }
  let out;
  if(sum<=g.count/16){
   const work=new Uint32Array(sum);let at=0;
   for(const ids of arrays){const typed=ids instanceof Uint32Array;for(let i=0;i<ids.length;i++){let t=ids[i];if(typed?t>=g.count:!Number.isInteger(t)||t<0||t>=g.count)throw Error('Auswahlindex außerhalb Modell');}work.set(ids,at);at+=ids.length;}
   work.sort();let n=0,last=-1;for(let i=0;i<work.length;i++){let t=work[i];if(t!==last){work[n++]=t;last=t;}}
   out=n===work.length?work:work.slice(0,n);
  }else if(!mostlyRuns(arrays)){
   // Scattered dense selections favor the original byte mask over per-run bit arithmetic.
   const mask=new Uint8Array(g.count);let n=0;
   for(const ids of arrays){const typed=ids instanceof Uint32Array;for(let i=0;i<ids.length;i++){const t=ids[i];if(typed?t>=g.count:!Number.isInteger(t)||t<0||t>=g.count)throw Error('Auswahlindex außerhalb Modell');if(!mask[t]){mask[t]=1;n++;}}}
   out=new Uint32Array(n);let j=0;for(let t=0;t<mask.length;t++)if(mask[t])out[j++]=t;
  }else{
   // Set contiguous ID runs a word at a time; sparse isolated bits also work.
   const mask=new Uint32Array(Math.ceil(g.count/32));
   for(const ids of arrays){
    const typed=ids instanceof Uint32Array;let i=0;
    while(i<ids.length){
     let a=ids[i++],b=a;if(typed?a>=g.count:!Number.isInteger(a)||a<0||a>=g.count)throw Error('Auswahlindex außerhalb Modell');
     while(i<ids.length&&ids[i]===b+1){b++;i++;}
     if(b>=g.count)throw Error('Auswahlindex außerhalb Modell');
     let l=a>>>5,h=b>>>5,first=(0xffffffff<<(a&31))>>>0,last=0xffffffff>>>(31-(b&31));
     if(l===h)mask[l]|=first&last;
     else{mask[l]|=first;if(h>l+1)mask.fill(0xffffffff,l+1,h);mask[h]|=last;}
    }
   }
   let n=0;for(let i=0;i<mask.length;i++){let x=mask[i];x=x-((x>>>1)&0x55555555);x=(x&0x33333333)+((x>>>2)&0x33333333);n+=Math.imul((x+(x>>>4))&0x0f0f0f0f,0x01010101)>>>24;}
   out=new Uint32Array(n);let j=0;
   for(let i=0;i<mask.length;i++){
    let word=mask[i];if(word===0xffffffff){let start=i*32;for(let k=0;k<32;k++)out[j++]=start+k;continue;}
    while(word){let bit=word&-word;out[j++]=i*32+31-Math.clz32(bit);word=(word^bit)>>>0;}
   }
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
root.ViewerWorkflow2134={union,mostlyRuns,forEachChunk,forEachMask,palette,mergePalette,exactSample};
})(globalThis);
