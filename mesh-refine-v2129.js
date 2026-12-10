/* Local conforming refinement for selected color borders. No global remesh. */
(function(root){
'use strict';
const MAX_SELECTION=250000,MAX_BORDER=4000,MAX_EDGES=12000,MAX_ADDED=24000;
const point=(p,v)=>[p[v*3],p[v*3+1],p[v*3+2]];
const key=(a,b)=>a<b?a+':'+b:b+':'+a;
const posKey=p=>p.join(',');
function flat(c,i){return c[i]===c[i+3]&&c[i]===c[i+6]&&c[i+1]===c[i+4]&&c[i+1]===c[i+7]&&c[i+2]===c[i+5]&&c[i+2]===c[i+8];}
function normal(a,b,c){let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];}
function children(v,m){
 const count=m.filter(Boolean).length;
 if(!count)return [v];
 if(count===1){const e=m.findIndex(Boolean),a=v[e],b=v[(e+1)%3],c=v[(e+2)%3],x=m[e];return [[a,x,c],[x,b,c]];}
 if(count===2){const e=m.findIndex((x,i)=>x&&m[(i+1)%3]),a=v[e],b=v[(e+1)%3],c=v[(e+2)%3],x=m[e],y=m[(e+1)%3];return [[a,x,c],[x,y,c],[x,b,y]];}
 return [[v[0],m[0],m[2]],[m[0],v[1],m[1]],[m[2],m[1],v[2]],[m[0],m[1],m[2]]];
}
function exactMid(a,b){const p=a.map((x,i)=>(x+b[i])/2);return p.every((x,i)=>Number.isFinite(x)&&Math.fround(x)===x&&2*x-a[i]===b[i]&&2*x-b[i]===a[i])&&posKey(p)!==posKey(a)&&posKey(p)!==posKey(b)?p:null;}
async function plan(group,g,ids,C,yieldFn=async()=>{}){
 if(!ids.length||ids.length>MAX_SELECTION)throw Error('Auswahl für lokale Netzverfeinerung zu groß oder leer.');
 await C.adjacency(g,yieldFn);
 const {xyz:p,idx:ix,offsets,inc}=g,n=ix.length/3,selected=new Set(ids),border=new Set(),edgeCache=new Map(),flatCache=new Map();let work=0;
 function face(t){
  if(flatCache.has(t))return flatCache.get(t);
  let lo=0,hi=group.chunks.length-1,ch=null;while(lo<=hi){let k=(lo+hi)>>1,c=group.chunks[k];if(t<c.local)hi=k-1;else if(t>=c.local+c.n)lo=k+1;else{ch=c;break;}}
  let v=[ix[t*3],ix[t*3+1],ix[t*3+2]].map(u=>point(p,u));
  const ok=!!ch&&flat(ch.c,(t-ch.local)*9)&&flat(ch.original,(t-ch.local)*9)&&Math.hypot(...normal(...v))>0;
  flatCache.set(t,ok);return ok;
 }
 function edge(t,e,borderOnly=false){
  const a=ix[t*3+e],b=ix[t*3+(e+1)%3],k=key(a,b);if(!borderOnly&&edgeCache.has(k))return edgeCache.get(k);
  let r=null;
  if(a!==b){
   let count=0,u=-1,rev=false;
   for(let j=offsets[a];j<offsets[a+1];j++){if(++work>5000000)throw Error('Kantennetz zu komplex. Kleinere Auswahl verwenden.');let s=inc[j];if(s===t)continue;let i=s*3;if(ix[i]!==b&&ix[i+1]!==b&&ix[i+2]!==b)continue;count++;u=s;for(let q=0;q<3;q++)if(ix[i+q]===b&&ix[i+(q+1)%3]===a)rev=true;if(count>1)break;}
   if(count===1&&rev&&(!borderOnly||!selected.has(u))&&face(t)&&face(u)){
    const c=ix[t*3+(e+2)%3];if(![ix[u*3],ix[u*3+1],ix[u*3+2]].includes(c))r={k,a,b,t,u};
   }
  }
  if(!borderOnly)edgeCache.set(k,r);return r;
 }
 for(let i=0;i<ids.length;i++){const t=ids[i];
  if(!Number.isInteger(t)||t<0||t>=n)throw Error('Ungültiger Auswahlindex.');
  for(let e=0;e<3;e++){const r=edge(t,e,true);if(!r)continue;const u=r.u;if(!selected.has(u)){border.add(t);border.add(u);if(border.size>MAX_BORDER)throw Error('Zu viele Randdreiecke. Bitte kleinere Fläche markieren.');}}
  if(i&&i%4096===0)await yieldFn();
 }
 let edges=new Map(),points=new Map(),skipped=0;
 for(const t of border)for(let e=0;e<3;e++){
  const r=edge(t,e);if(!r||edges.has(r.k))continue;
  const m=exactMid(point(p,r.a),point(p,r.b));if(!m){skipped++;continue;}
  const pk=posKey(m);if(!points.has(pk))points.set(pk,[]);points.get(pk).push(r.k);
  edges.set(r.k,{...r,m});if(edges.size>MAX_EDGES)throw Error('Zu viele neue Kanten.');
 }
 // Reject midpoint coincidences with existing vertices or another edge.
 if(edges.size)for(let v=0;v<p.length/3;v++){const a=points.get(posKey(point(p,v)));if(a)for(const k of a)edges.delete(k);if(v&&v%65536===0)await yieldFn();}
 for(const a of points.values())if(a.length>1)for(const k of a)edges.delete(k);
 const affected=new Map();for(const r of edges.values())for(const t of [r.t,r.u]){if(!affected.has(t))affected.set(t,Array(3).fill(null));let e=0;for(;e<3;e++)if(key(ix[t*3+e],ix[t*3+(e+1)%3])===r.k)break;if(e===3)throw Error('Kanten-Zuordnung fehlgeschlagen.');affected.get(t)[e]=r.m;}
 let added=0;
 for(const [t,m] of affected){
  const v=[ix[t*3],ix[t*3+1],ix[t*3+2]].map(u=>point(p,u)),nr=normal(...v),base=Math.hypot(...nr),parts=children(v,m);let sum=0;
  for(const a of parts){let no=normal(...a),len=Math.hypot(...no);if(!(len>0)||no.reduce((s,x,i)=>s+x*nr[i],0)<=0)throw Error('Ungültige lokale Unterteilung.');sum+=len;}
  if(Math.abs(sum-base)>base*1e-8)throw Error('Unterteilung verändert die Oberfläche.');
  added+=parts.length-1;affected.set(t,parts);
 }
 if(added>MAX_ADDED||added!==edges.size*2)throw Error('Unterteilungsgrenze oder Kantenkonsistenz verletzt.');
 return {group,affected,added,edges:edges.size,skipped};
}
function copyRows(groups,plans){
 const by=new Map(plans.map(p=>[p.group,p])),rows=[];let added=0,changed=0;
 for(const g of groups){const plan=by.get(g);for(const ch of g.chunks){
  let extra=0;if(plan)for(let i=0;i<ch.n;i++){const parts=plan.affected.get(ch.local+i);if(parts)extra+=parts.length-1;}
  if(!extra){rows.push({p:ch.p,c:ch.c,original:ch.original,part:g.part,label:g.label});continue;}
  const p=new Float32Array((ch.n+extra)*9),c=new Uint8Array(p.length),original=new Uint8Array(p.length);let at=0;
  for(let i=0;i<ch.n;i++){const j=i*9,parts=plan.affected.get(ch.local+i);if(!parts){p.set(ch.p.subarray(j,j+9),at);c.set(ch.c.subarray(j,j+9),at);original.set(ch.original.subarray(j,j+9),at);at+=9;continue;}
   changed++;for(const a of parts){for(let v=0;v<3;v++){p.set(a[v],at+v*3);c.set(ch.c.subarray(j,j+3),at+v*3);original.set(ch.original.subarray(j,j+3),at+v*3);}at+=9;}
  }
  rows.push({p,c,original,part:g.part,label:g.label});added+=extra;
 }}
 const triangles=rows.reduce((n,r)=>n+r.p.length/9,0);
 if(!added||added>MAX_ADDED||triangles>16777214||added!==plans.reduce((n,p)=>n+p.added,0))throw Error('Keine sichere lokale Verfeinerung möglich oder Modellgrenze erreicht.');
 return {rows,added,changed,triangles};
}
root.MeshRefine2129={plan,copyRows,children,exactMid};
})(globalThis);
