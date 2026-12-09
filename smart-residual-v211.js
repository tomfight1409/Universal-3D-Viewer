/* Local residual color islands; exact edge graph, no geometry mutation. */
(function(root){'use strict';
function residual(graph, changed, isNew, color, allowed, target, limits) {
 const {nb,area}=graph, n=area.length, seen=new Uint8Array(n), result=[];
 for(const t of changed) for(let e=0;e<3;e++){
  const seed=nb[t*3+e]; if(seed<0||seen[seed]||isNew(seed)||color(seed)===target)continue;
  const source=color(seed); if(source===0xffffffff){seen[seed]=1;continue;}
  let q=[seed], unsafe=false, sum=0; seen[seed]=1;
  for(let h=0;h<q.length&&!unsafe;h++){
   const u=q[h]; sum+=area[u];
   if(!allowed(u)||!area[u]||sum>limits.area||q.length>limits.faces){unsafe=true;break;}
   for(let j=0;j<3;j++){
    const v=nb[3*u+j];
    if(v<0){unsafe=true;break;}
    if(isNew(v)||color(v)===target)continue;
    if(color(v)!==source){unsafe=true;break;}
    if(seen[v]===1){if(!q.includes(v)){unsafe=true;break;}continue;}
    seen[v]=1;q.push(v);
    if(q.length>limits.faces){unsafe=true;break;}
   }
  }
  if(!unsafe){if(result.length+q.length>limits.total)return [];for(const u of q)result.push(u);}
 }
 return result;
}
root.SmartResidual={find:residual};
})(globalThis);
