/* Export-only removal of repeated-index zero-area faces. No source mutation. */
(function(root){'use strict';
function repairGroups(groups){
 const result=[];let removed=0,empty=0,original=0,retained=0;
 const bad=(idx,i)=>idx[i]===idx[i+1]||idx[i]===idx[i+2]||idx[i+1]===idx[i+2];
 for(const g of groups){
  const idx=g.idx,n=idx.length/3;
  if(!Number.isInteger(n)||g.chunks.some(c=>c.c.length%9)||g.chunks.reduce((s,c)=>s+c.c.length/9,0)!==n)throw Error('Dreiecks-/Farbzuordnung stimmt nicht überein.');
  let count=0;for(let i=0;i<idx.length;i+=3)if(bad(idx,i))count++;
  original+=n;removed+=count;retained+=n-count;
  if(!n||count===n){empty++;continue;}
  if(!count){result.push(g);continue;}
  const clean=new Uint32Array((n-count)*3),chunks=[];let offset=0,out=0;
  for(const c of g.chunks){
   const len=c.c.length/9;let start=0;
   for(let t=0;t<len;t++){let i=(offset+t)*3;
    if(bad(idx,i)){if(t>start)chunks.push({c:c.c.subarray(start*9,t*9)});start=t+1;}
    else{clean[out++]=idx[i];clean[out++]=idx[i+1];clean[out++]=idx[i+2];}
   }
   if(start<len)chunks.push({c:c.c.subarray(start*9)});
   offset+=len;
  }
  if(out!==clean.length)throw Error('Interner Export-Zuordnungsfehler.');
  result.push({label:g.label,xyz:g.xyz,idx:clean,chunks});
 }
 if(!retained||!result.length)throw Error('Keine gültigen Dreiecke für 3MF übrig.');
 return {groups:result,removed,empty,original,retained};
}
root.ExportRepair2119={repairGroups};
})(globalThis);
