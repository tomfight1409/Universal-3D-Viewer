/* Local enclosed color defects, including mixed vertex colors; no geometry edits. */
(function(root){'use strict';
function residual(graph,seeds,isNew,color,allowed,target,limits){
 const {nb,area}=graph,n=area.length,seen=new Uint8Array(n),result=[];
 const filled=t=>isNew(t)||color(t)===target;
 const maxWork=Math.min(n*3,Math.max(12000,seeds.length*3));
 let work=0;
 for(const t of seeds)for(let e=0;e<3;e++){
  const seed=nb[t*3+e];
  if(seed<0||seen[seed]||filled(seed)||!allowed(seed))continue;
  const q=[seed],local=new Set(q);let sum=0,unsafe=false;
  for(let h=0;h<q.length&&!unsafe;h++){
   if(++work>maxWork)return result;
   const u=q[h];sum+=area[u];
   if(!allowed(u)||!(area[u]>0)||!Number.isFinite(sum)||sum>limits.area||q.length>limits.faces){unsafe=true;break;}
   for(let j=0;j<3;j++){
    const v=nb[3*u+j];
    if(v<0){unsafe=true;break;}
    if(filled(v)||local.has(v))continue;
    if(seen[v]||!allowed(v)){unsafe=true;break;}
    local.add(v);q.push(v);
    if(q.length>limits.faces){unsafe=true;break;}
   }
  }
  for(const u of q)seen[u]=1;
  if(!unsafe){if(result.length+q.length>limits.total)return result;result.push(...q);}
 }
 return result;
}
root.SmartResidual={find:residual};
})(globalThis);
