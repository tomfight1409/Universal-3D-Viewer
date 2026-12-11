/* A bounded extension of the original, geometry-confirmed pocket collar. */
(function(root){
'use strict';
function region(g,pocket){
 const base=pocket.baseRegion||pocket.region;
 if(!base?.length)return new Uint32Array();
 const seen=new Set(base),limit=Math.min(3200,base.length*3);
 // Inspect a wider stationary collar on the same indexed sheet. Where the
 // footprint is too large, retain the last complete ring.
 let fringe=pocket.faces,work=new Set(fringe);
 for(let layer=0;layer<14;layer++){
  const next=[];for(const f of fringe)for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h>=0&&!work.has(h)){work.add(h);next.push(h);}
  }
  if(work.size>limit)break;
  for(const f of next)seen.add(f);fringe=next;
 }
 return Uint32Array.from(seen).sort();
}
const api={region};root.SurfaceGroove214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
