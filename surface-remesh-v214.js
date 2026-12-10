/* Local conforming edits. Every generated face keeps a source face for both RGB streams. */
(function(root){
'use strict';
const S=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const sub=(a,b)=>a.map((v,k)=>v-b[k]), dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a), unit=a=>a.map(v=>v/(len(a)||1));
const normal=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));
const distance=(a,b)=>len(sub(a,b));
const quality=t=>2*Math.sqrt(3)*len(normal(t))/t.reduce((s,v,i)=>s+distance(v,t[(i+1)%3])**2,0);
const point=(mesh,v)=>Array.from(mesh.xyz.subarray(v*3,v*3+3));
const triIds=(mesh,f)=>Array.from(mesh.idx.subarray(3*f,3*f+3));
const uniform=(opts,i)=>opts.current?.[i]!==undefined&&opts.original?.[i]!==undefined&&opts.current[i]!==0xffffffff&&opts.original[i]!==0xffffffff;
function existingEdge(g,a,b){
  for(let n=g.offsets[a];n<g.offsets[a+1];n++)if(triIds(g,g.inc[n]).includes(b))return true;
  return false;
}
function patchResult(replace,parents,positions){
  return {replace:Uint32Array.from(replace),parents:Uint32Array.from(parents),positions:Float32Array.from(positions)};
}
function refine(g,faces,fit,opts){
  if(!(opts.targetSize>0&&Number.isFinite(opts.targetSize)))throw Error('Ziel-Kantenlänge ungültig.');
  const at=new Map(Array.from(faces,(f,i)=>[f,i])),locked=new Set(fit.zones.fixed);
  const moved=new Map(Array.from(fit.vertices,(v,i)=>[v,Array.from(fit.positions.subarray(3*i,3*i+3))]));
  const pos=v=>moved.get(v)||point(g,v),used=new Set(),parents=[],positions=[];
  const budget={left:3000000},inserted=new Set(),diagonals=new Set(),landed=new Set([...moved.values()].map(p=>p.join(',')));
  function append(f,tris){used.add(f);for(const t of tris){parents.push(f);positions.push(...t.flat());}}
  for(const f of faces){
    if(used.has(f)||!uniform(opts,at.get(f)))continue;
    const ids=triIds(g,f),p=ids.map(pos);
    if(ids.some(v=>locked.has(v)))continue;
    const sides=[0,1,2].sort((a,b)=>distance(p[b],p[(b+1)%3])-distance(p[a],p[(a+1)%3]));
    for(const e of sides){
      const o=g.neighbors[3*f+e],j=at.get(o);
      if(j===undefined||used.has(o)||!uniform(opts,j))continue;
      const a=ids[e],b=ids[(e+1)%3],c=ids[(e+2)%3],d=triIds(g,o).find(v=>v!==a&&v!==b);
      if(d===undefined||d===c||locked.has(d))continue;
      const A=pos(a),B=pos(b),C=pos(c),D=pos(d),t=[A,B,C],u=[B,A,D],n=normal(t),m=normal(u);
      const old=Math.min(quality(t),quality(u)),ab=distance(A,B),same=opts.current[j]===opts.current[at.get(f)]&&opts.original[j]===opts.original[at.get(f)];
      const left=[C,D,B],right=[D,C,A];
      // A coplanar edge flip preserves the quadrilateral's occupied surface exactly.
      const diagonal=c<d?c+','+d:d+','+c;
      if(same&&!diagonals.has(diagonal)&&distance(C,D)<=Math.max(ab,1.35*opts.targetSize)&&dot(unit(n),unit(m))>1-1e-12 && !existingEdge(g,c,d) &&
        dot(normal(left),n)>0&&dot(normal(right),m)>0&&Math.min(quality(left),quality(right))>old+.035){
        diagonals.add(diagonal);append(f,[left]);append(o,[right]);break;
      }
      if(ab<=1.35*opts.targetSize)continue;
      const mid=A.map((x,k)=>Math.fround((x+B[k])/2));
      if(mid.some((v,k)=>v!==(A[k]+B[k])/2))continue;
      const children=[[A,mid,C],[mid,B,C],[B,mid,D],[mid,A,D]];
      if(Math.min(...children.map(quality))<Math.min(old,.38)-1e-9)continue;
      const key=mid.join(',');if(inserted.has(key)||landed.has(key))continue;
      let occupied=false;
      if(!S.queryGroup(g,[...mid,...mid],face=>{if(S.points(g,face).some(p=>p.every((x,k)=>x===mid[k]))){occupied=true;return false;}},budget))throw Error('Prüflimit für neue Punkte erreicht.');
      if(occupied)continue;
      inserted.add(key);append(f,children.slice(0,2));append(o,children.slice(2));break;
    }
    if(parents.length>24000)throw Error('Zu viele neue Dreiecke für eine lokale Vorschau.');
  }
  return patchResult(used,parents,positions);
}
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function segmentHit(a,b,c,d,eps){
  const on=(x,y,p)=>Math.abs(orient(x,y,p))<=eps&&dot(sub(p,x),sub(p,y))<=eps;
  return on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b)||
    (orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0);
}
function clipEars(uv,eps){
  const rest=uv.map((_,i)=>i),out=[];
  while(rest.length>3){
    let best=-1,score=0;
    for(let i=0;i<rest.length;i++){
      const a=rest[(i+rest.length-1)%rest.length],b=rest[i],c=rest[(i+1)%rest.length],t=[uv[a],uv[b],uv[c]];
      const area=orient(...t);if(area<=eps)continue;
      if(rest.some(j=>j!==a&&j!==b&&j!==c&&[0,1,2].every(k=>orient(t[k],t[(k+1)%3],uv[j])>=-eps)))continue;
      const q=area/t.reduce((s,p,k)=>s+distance(p,t[(k+1)%3])**2,0);
      if(q>score){best=i;score=q;}
    }
    if(best<0)return null;
    out.push([rest[(best+rest.length-1)%rest.length],rest[best],rest[(best+1)%rest.length]]);
    rest.splice(best,1);
  }
  if(orient(...rest.map(i=>uv[i]))<=eps)return null;
  out.push(rest);return out;
}
// Shared topological IDs identify legitimate seam contacts. Isolated touches
// and edge contacts elsewhere also count, even without positive intersection.
function unexpectedContact(a,b,aIds,bIds){
  const has=(id,ids)=>id>=0&&ids.includes(id);
  const common=aIds.filter(v=>has(v,bIds)).length;
  if(S.intersects(a,b,common>=2))return true;
  // Two nondegenerate triangles joined along the exact same edge can meet
  // elsewhere only through coplanar overlap, checked above.
  if(common>=2)return false;
  const scale=Math.max(...[a,b].flatMap(t=>t.map((p,i)=>distance(p,t[(i+1)%3])))),eps=scale*1e-8;
  function onFace(p,t){
    const n=unit(normal(t));if(Math.abs(dot(sub(p,t[0]),n))>eps)return false;
    return t.every((q,i)=>{
      const edge=sub(t[(i+1)%3],q);
      return dot(cross(edge,sub(p,q)),n)>=-eps*len(edge);
    });
  }
  if(a.some((p,i)=>!has(aIds[i],bIds)&&onFace(p,b))||b.some((p,i)=>!has(bIds[i],aIds)&&onFace(p,a)))return true;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const i2=(i+1)%3,j2=(j+1)%3;
    if([aIds[i],aIds[i2]].some(v=>has(v,[bIds[j],bIds[j2]])))continue;
    const u=sub(a[i2],a[i]),v=sub(b[j2],b[j]),w=sub(a[i],b[j]);
    const aa=dot(u,u),bb=dot(u,v),cc=dot(v,v),d=dot(u,w),e=dot(v,w),det=aa*cc-bb*bb;
    if(det<=1e-14*aa*cc)continue;
    const t=(bb*e-cc*d)/det,r=(aa*e-bb*d)/det;
    if(t>0&&t<1&&r>0&&r<1&&len(w.map((x,k)=>x+t*u[k]-r*v[k]))<=eps)return true;
  }
  return false;
}
function hole(g,faces,opts){
  const result={vertices:new Uint32Array(),positions:new Float32Array(),shape:'Lochfüllung',stats:{moved:0},reason:''};
  const refuse=msg=>({...result,reason:msg});
  const outgoing=new Map(),incoming=new Set();
  for(let i=0;i<faces.length;i++)for(let e=0;e<3;e++){
    const f=faces[i];
    if(g.neighbors[3*f+e]!==-1)continue;
    const a=g.idx[3*f+(e+1)%3],b=g.idx[3*f+e];
    if(outgoing.has(a)||incoming.has(b))return refuse('Verzweigter Rand. Eine eindeutige Kontur auswählen.');
    outgoing.set(a,{a,b,f,i});incoming.add(b);
  }
  if(outgoing.size<3||outgoing.size>256)return refuse('Einen vollständigen offenen Rand mit 3 bis 256 Kanten markieren.');
  const ring=[],seen=new Set();let edge=outgoing.values().next().value;
  while(edge&&!seen.has(edge.a)){seen.add(edge.a);ring.push(edge);edge=outgoing.get(edge.b);}
  if(edge!==ring[0]||ring.length!==outgoing.size)return refuse('Eine einzelne geschlossene Randkontur vollständig markieren.');
  const first=ring[0];
  if(!ring.every(e=>uniform(opts,e.i)&&opts.current[e.i]===opts.current[first.i]&&opts.original[e.i]===opts.original[first.i]))return refuse('Am Lochrand sind die aktuellen oder ursprünglichen Farben mehrdeutig.');
  // At each corner the entire group must have exactly the two known boundary half-edges.
  for(const {a} of ring){
    let ends=0;
    for(let h=g.offsets[a];h<g.offsets[a+1];h++){
      const f=g.inc[h],ids=triIds(g,f);
      for(let k=0;k<3;k++)if(ids[k]===a||ids[(k+1)%3]===a){
        const nb=g.neighbors[3*f+k];if(nb===-1)ends++;else if(nb<0)return refuse('Ungültige Kanteninzidenz am Lochrand.');
      }
    }
    if(ends!==2)return refuse('Mehrdeutige Randverbindung.');
  }
  const p=ring.map(e=>point(g,e.a)),n=p.length,center=p[0].map((_,k)=>p.reduce((s,v)=>s+v[k]/n,0));
  const local=p.map(v=>sub(v,center)),axis=unit(local.reduce((sum,v,i)=>{
    const c=cross(v,local[(i+1)%n]);return sum.map((s,k)=>s+c[k]);},[0,0,0]));
  const normals=ring.map(e=>Array.from(g.normals.subarray(3*e.f,3*e.f+3)));
  if(normals.some(v=>dot(v,axis)<.52))return refuse('Randnormalen ergeben keine eindeutige Fortsetzung der Oberfläche.');
  const t=unit(cross(Math.abs(axis[0])<.8?[1,0,0]:[0,1,0],axis)),b=cross(axis,t);
  const uv=local.map(v=>[dot(v,t),dot(v,b)]),span=Math.max(...local.map(len)),eps=span*span*1e-9;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    if(j===i+1||i===0&&j===n-1)continue;
    if(segmentHit(uv[i],uv[(i+1)%n],uv[j],uv[(j+1)%n],eps))return refuse('Randprojektion kreuzt sich.');
  }
  let tiles;
  // A star-shaped rim supports an internal section. Boundary slopes estimate its height
  // under a local quadratic cap. Limit extrapolation to the measured rim relief.
  if(n>4&&uv.every((v,i)=>orient(v,uv[(i+1)%n],[0,0])>eps)){
    const heights=local.map(v=>dot(v,axis)),slopes=local.map((v,i)=>dot(normals[i],v)/dot(normals[i],axis));
    const estimate=slopes.reduce((s,v,i)=>s+(v+heights[i])/(2*n),0);
    if(Math.abs(estimate)>span*.25)return refuse('Krümmung am Lochrand zu unsicher.');
    const apex=center.map((v,k)=>Math.fround(v+axis[k]*estimate));
    const convex=uv.every((v,i)=>orient(v,uv[(i+1)%n],uv[(i+2)%n])>=-eps);
    // Concentric rings reduce long spokes inside a large convex rim. Pieces join by
    // advancing whichever angular sample comes next, retaining every original rim edge.
    let outer=ring.map((_,i)=>i);
    tiles=[];
    const avgRadius=local.reduce((sum,v)=>sum+len(v)/n,0);
    const spacing=Math.max(opts.targetSize||avgRadius,avgRadius/12);
    const layers=convex?Math.min(12,Math.ceil(avgRadius/spacing)):1;
    for(let level=layers-1;level>=1;level--){
      const ratio=level/layers,inner=[],samples=Math.max(4,Math.round(n*ratio));
      for(let j=0;j<samples;j++){
        const f=j*n/samples,i=Math.floor(f),frac=f-i,q=p[i].map((v,k)=>v*(1-frac)+p[(i+1)%n][k]*frac);
        // Quadratic height in the tangent frame gives a level slope at the fitted apex.
        const h=dot(sub(q,apex),axis);
        inner.push(p.length);p.push(q.map((v,k)=>Math.fround(apex[k]+ratio*(v-apex[k])+axis[k]*h*(ratio*ratio-ratio))));
      }
      let i=0,j=0;
      while(i<outer.length||j<inner.length){
        const a=outer[i%outer.length],b=inner[j%inner.length];
        if((i+1)*inner.length<=(j+1)*outer.length){tiles.push([a,outer[(i+1)%outer.length],b]);i++;}
        else{tiles.push([a,inner[(j+1)%inner.length],b]);j++;}
      }
      outer=inner;
    }
    const last=p.length;p.push(apex);
    for(let i=0;i<outer.length;i++)tiles.push([outer[i],outer[(i+1)%outer.length],last]);
  }else{
    tiles=clipEars(uv,eps);if(!tiles)return refuse('Konkaver Rand nicht eindeutig triangulierbar.');
  }
  const unique=new Set(p.map(v=>v.join(',')));if(unique.size!==p.length)return refuse('Ersatzpunkte fallen im Ausgabemaßstab zusammen.');
  const positions=[],parents=[],budget={left:3000000};
  for(const ids of tiles){
    if(ids.some((v,j)=>{const w=ids[(j+1)%3];return v<n&&w<n&&Math.abs(v-w)!==1&&Math.abs(v-w)!==n-1&&existingEdge(g,ring[v].a,ring[w].a);}))return refuse('Eine innere Diagonale ist im Bestand bereits vorhanden.');
    const tri=ids.map(i=>p[i]),normalNew=unit(normal(tri));
    if(quality(tri)<.015||dot(normalNew,axis)<.5)return refuse('Ersatzdreiecke zu schmal oder zu stark geneigt.');
    const box=[0,1,2].map(k=>Math.min(...tri.map(v=>v[k]))).concat([0,1,2].map(k=>Math.max(...tri.map(v=>v[k]))));
    let conflict=false;
    const complete=S.queryGroup(g,box,f=>{
      if(unexpectedContact(tri,S.points(g,f),ids.map(i=>i<n?ring[i].a:-1),triIds(g,f))){conflict=true;return false;}
    },budget);
    if(conflict||!complete)return refuse('Konflikt mit Bestand oder räumliches Prüflimit erreicht.');
    positions.push(...tri.flat());parents.push(ring[ids.find(i=>i<n)??0].f);
  }
  result.patch=patchResult([],parents,positions);return result;
}
const api={refine,hole,unexpectedContact};root.SurfaceRemesh214=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
