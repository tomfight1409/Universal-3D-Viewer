/* V2.13.3 edge-once diagnostics with exact indexed edges; repair rules unchanged. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
async function analyze(g,C,maxEdge,faceColors,report=()=>{},yieldFn=pause,crackLimit=null,smoothLimit=null,polygonLimit=null){
 await C.adjacency(g,yieldFn);
 const ix=g.idx,p=g.xyz,n=ix.length/3,skip=new Uint8Array(n),badVertex=new Uint8Array(p.length/3);
 let degenerate=0,openEdges=0,nonManifold=0,winding=0,overflow=false;
 const boundary=[],maxBoundary=50000;
 const area=(a,b,c)=>{a*=3;b*=3;c*=3;let ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);};
 const distance=(a,b)=>{a*=3;b*=3;return Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);};
 for(let t=0;t<n;t++){let j=t*3,a=ix[j],b=ix[j+1],c=ix[j+2];if(a===b||a===c||b===c||area(a,b,c)===0){skip[t]=1;degenerate++;}if(t&&t%65536===0)await yieldFn();}
 let work=0;
 const workLimit=Math.max(10000000,n*150),offs=g.offsets,inc=g.inc;
 for(let t=0;t<n;t++){
  if(!skip[t])for(let e=0;e<3;e++){
   const a=ix[t*3+e],b=ix[t*3+(e+1)%3],v=offs[a+1]-offs[a]<=offs[b+1]-offs[b]?a:b,w=v===a?b:a;
   let count=0,reverse=false,earlier=false;
   // Count each undirected edge only at its lowest nondegenerate face ID.
   // The smaller incidence list is sufficient and avoids high-valence endpoint scans.
   for(let j=offs[v];j<offs[v+1];j++){
    if(++work>workLimit)throw Error('Kantennetz zu komplex für diese Analyse.');
    const u=inc[j];if(u===t||skip[u])continue;
    const k=u*3,x=ix[k],y=ix[k+1],z=ix[k+2];
    if(x!==w&&y!==w&&z!==w)continue;
    if(u<t){earlier=true;break;}
    count++;if((x===b&&y===a)||(y===b&&z===a)||(z===b&&x===a))reverse=true;
   }
   if(earlier)continue;
   if(!count){openEdges++;if(boundary.length<maxBoundary)boundary.push({a,b,t});else overflow=true;}
   else if(count>1){badVertex[a]=badVertex[b]=1;nonManifold++;}
   else if(!reverse){badVertex[a]=badVertex[b]=1;winding++;}
  }
  if(t&&t%32768===0){report(t/n);await yieldFn();}
 }
 const holes=[],cracks=[];
 if(!overflow&&(maxEdge>0||crackLimit?.width>0)){
  const outgoing=new Map(),incoming=new Map();
  for(const e of boundary){outgoing.set(e.a,outgoing.has(e.a)?null:e);incoming.set(e.b,incoming.has(e.b)?null:e);}
  const used=new Set();
  for(const e of boundary){
   if(used.has(e)||holes.length>=2048)continue;
   const f=outgoing.get(e.b),h=f&&outgoing.get(f.b);
   if(!f||!h||h.b!==e.a||e.a===f.b||outgoing.get(e.a)!==e||incoming.get(e.a)!==h||incoming.get(e.b)!==e||incoming.get(f.b)!==f)continue;
   used.add(e);used.add(f);used.add(h);
   const a=e.a,b=e.b,c=f.b;
   if(!(maxEdge>0)||badVertex[a]||badVertex[b]||badVertex[c]||new Set([e.t,f.t,h.t]).size!==3||Math.max(distance(a,b),distance(b,c),distance(c,a))>maxEdge||!(area(a,b,c)>0))continue;
   let exists=false;for(let j=g.offsets[a];j<g.offsets[a+1];j++){let t=g.inc[j],k=t*3;if(skip[t])continue;if((ix[k]===b||ix[k+1]===b||ix[k+2]===b)&&(ix[k]===c||ix[k+1]===c||ix[k+2]===c)){exists=true;break;}}
   if(exists)continue;
   const colors=[e,f,h].map(x=>faceColors(x.t));if(colors.some(x=>!x)||colors.some(x=>x.current!==colors[0].current||x.original!==colors[0].original))continue;
   holes.push({vertices:[a,c,b],current:colors[0].current,original:colors[0].original});
  }
  // A crack candidate is a short, narrow, convex four-edge boundary loop.
  // Patch the slit, not the surrounding geometry; never weld separate boundaries.
  if(crackLimit?.width>0&&crackLimit?.length>0){
   const point=v=>[p[v*3],p[v*3+1],p[v*3+2]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{let l=Math.hypot(...a);return l>0?a.map(v=>v/l):null;};
   const norm=(a,b,c)=>unit(cross(sub(point(b),point(a)),sub(point(c),point(a))));
   const hasEdge=(a,b)=>{for(let j=g.offsets[a];j<g.offsets[a+1];j++){let t=g.inc[j],i=t*3;if(ix[i]===b||ix[i+1]===b||ix[i+2]===b)return true;}return false;};
   const visited=new Set();
   for(const e of boundary){
    if(visited.has(e)||cracks.length>=1024)continue;
    const f=outgoing.get(e.b),h=f&&outgoing.get(f.b),k=h&&outgoing.get(h.b);
    if(!f||!h||!k||k.b!==e.a)continue;
    const loop=[e,f,h,k],v=loop.map(x=>x.a);
    if(new Set(v).size!==4||new Set(loop.map(x=>x.t)).size!==4||loop.some((x,i)=>outgoing.get(x.a)!==x||incoming.get(x.a)!==loop[(i+3)%4]||badVertex[x.a]))continue;
    for(const x of loop)visited.add(x);
    const lengths=loop.map(x=>distance(x.a,x.b));
    if(lengths.some(x=>!(x>0)))continue;
    const shift=lengths[0]+lengths[2]>=lengths[1]+lengths[3]?0:1;
    const long=Math.max(lengths[shift],lengths[(shift+2)%4]),short=Math.max(lengths[(shift+1)%4],lengths[(shift+3)%4]);
    if(short>crackLimit.width||long>crackLimit.length||Math.min(lengths[shift],lengths[(shift+2)%4])<5*short)continue;
    const d=loop.map(x=>unit(sub(point(x.b),point(x.a))));
    if(dot(d[shift],d[(shift+2)%4])>-.98||dot(d[(shift+1)%4],d[(shift+3)%4])>-.9)continue;
    if(loop.some((x,i)=>Math.abs(dot(d[i],d[(i+1)%4]))>.3))continue;
    const [a,b,c,dv]=v;
    if(hasEdge(a,c)||hasEdge(b,dv))continue;
    const fill=[a,dv,c,b],normal=norm(fill[0],fill[1],fill[2]);
    if(!normal||Math.abs(dot(sub(point(b),point(a)),normal))>short*.02)continue;
    // Convex and consistently oriented; all bordering surfaces must be locally coplanar.
    if(fill.some((x,i)=>{let n=norm(x,fill[(i+1)%4],fill[(i+2)%4]);return !n||dot(n,normal)<.999;}))continue;
    if(loop.some(x=>{let t=x.t*3,n=norm(ix[t],ix[t+1],ix[t+2]);return !n||dot(n,normal)<.9659;}))continue;
    const colors=loop.map(x=>faceColors(x.t));if(colors.some(x=>!x)||colors.some(x=>x.current!==colors[0].current||x.original!==colors[0].original))continue;
    cracks.push({vertices:fill,faces:[[fill[0],fill[1],fill[2]],[fill[0],fill[2],fill[3]]],current:colors[0].current,original:colors[0].original,width:short,length:long});
   }
  }

 }
 let polygons=[],polygonReason='';
 if(polygonLimit){
  if(overflow)polygonReason='Zu viele offene Kanten für Polygonlochsuche.';
  else if(!root.MeshPolygonHoles2132)polygonReason='Polygonloch-Modul fehlt.';
  else {const r=await root.MeshPolygonHoles2132.analyze(g,boundary,badVertex,skip,faceColors,[...holes,...cracks],polygonLimit,yieldFn);polygons=r.patches;polygonReason=r.reason;}
 }
 let smoothing=[],smoothReason='';
 if(smoothLimit){
  if(degenerate||openEdges||nonManifold||winding)smoothReason='Erst Netzfehler reparieren, danach erneut prüfen.';
  else if(!root.MeshSmooth2131)smoothReason='Glättungsmodul fehlt.';
  else {const r=await root.MeshSmooth2131.analyze(g,C,faceColors,smoothLimit,report,yieldFn);smoothing=r.moves;smoothReason=r.reason;}
 }
 report(1);return {skip,holes,cracks,polygons,polygonReason,smoothing,smoothReason,degenerate,openEdges,nonManifold,winding,overflow,scanVisits:work};
}
function copyRows(items,opts,C){
 const rows=[];let removed=0,filled=0,sealed=0,smoothed=0,polygonFilled=0,maxMove=0;
 for(const {group,top,plan} of items){
  const moves=new Map(opts.smooth?(plan.smoothing||[]).map(x=>[x.v,x]):[]);
  if(moves.size&&(plan.degenerate||plan.openEdges||plan.nonManifold||plan.winding))throw Error('Glättung bei Netzfehlern nicht zulässig.');
  smoothed+=moves.size;if(smoothed>2048)throw Error('Zu viele Glättungsstellen. Bitte kleinere Modelle separat bearbeiten.');
  for(const x of moves.values())maxMove=Math.max(maxMove,x.dist);
  for(const ch of group.chunks){
   let drop=0;if(opts.degenerate)for(let i=0;i<ch.n;i++)drop+=plan.skip[ch.local+i]?1:0;
   removed+=drop;if(drop===ch.n)continue;
   if(!drop){rows.push({p:moves.size?root.MeshSmooth2131.positions(ch,top,moves):ch.p,c:ch.c,original:ch.original,part:group.part,label:group.label});continue;}
   // One compact owned buffer per changed block, not thousands of views into shared backing buffers.
   const p=new Float32Array((ch.n-drop)*9),c=new Uint8Array(p.length),original=new Uint8Array(p.length);
   let at=0;for(let i=0;i<ch.n;i++)if(!plan.skip[ch.local+i]){let j=i*9;p.set(ch.p.subarray(j,j+9),at);c.set(ch.c.subarray(j,j+9),at);original.set(ch.original.subarray(j,j+9),at);at+=9;}
   rows.push({p,c,original,part:group.part,label:group.label});
  }
  if(opts.holes&&plan.holes.length){
   const p=new Float32Array(plan.holes.length*9),c=new Uint8Array(p.length),original=new Uint8Array(p.length);
   for(let i=0;i<plan.holes.length;i++){const h=plan.holes[i];for(let j=0;j<3;j++)p.set(top.xyz.subarray(h.vertices[j]*3,h.vertices[j]*3+3),i*9+j*3);C.flatColor(c,i*9,h.current);C.flatColor(original,i*9,h.original);}
   rows.push({p,c,original,part:group.part,label:group.label});filled+=plan.holes.length;
  }
  if(opts.cracks&&plan.cracks?.length){
   const p=new Float32Array(plan.cracks.length*18),c=new Uint8Array(p.length),original=new Uint8Array(p.length);let at=0;
   for(const h of plan.cracks)for(const f of h.faces){for(let j=0;j<3;j++)p.set(top.xyz.subarray(f[j]*3,f[j]*3+3),at+j*3);C.flatColor(c,at,h.current);C.flatColor(original,at,h.original);at+=9;}
   rows.push({p,c,original,part:group.part,label:group.label});sealed+=plan.cracks.length;
  }
  if(opts.polygons&&plan.polygons?.length){
   const count=plan.polygons.reduce((n,h)=>n+h.faces.length,0),p=new Float32Array(count*9),c=new Uint8Array(p.length),original=new Uint8Array(p.length);let at=0;
   for(const h of plan.polygons)for(const f of h.faces){for(let j=0;j<3;j++)p.set(top.xyz.subarray(f[j]*3,f[j]*3+3),at+j*3);C.flatColor(c,at,h.current);C.flatColor(original,at,h.original);at+=9;}
   rows.push({p,c,original,part:group.part,label:group.label});polygonFilled+=plan.polygons.length;
  }
 }
 const triangles=rows.reduce((n,r)=>n+r.p.length/9,0);
 if(!triangles||triangles>16777214)throw Error('Keine gültige Projektgröße nach Reparatur.');
 return {rows,removed,filled,sealed,smoothed,polygonFilled,maxMove,triangles};
}
function collectMarks(items,opts,origin,span,C){
 const bins=new Map(),cell=Math.max(span/32,1e-12);let total=0;
 function add(pt,kind){if(!pt.every(Number.isFinite))return;let key=pt.map((v,i)=>Math.floor((v-origin[i])/cell)).join(','),b=bins.get(key);
  if(!b){b={sum:[0,0,0],lo:pt.slice(),hi:pt.slice(),removed:0,holes:0,cracks:0,smooth:0,count:0};bins.set(key,b);}
  b.count++;b[kind]++;total++;for(let i=0;i<3;i++){b.sum[i]+=pt[i];b.lo[i]=Math.min(b.lo[i],pt[i]);b.hi[i]=Math.max(b.hi[i],pt[i]);}
 }
 for(const {top,plan} of items){
  if(opts.degenerate)for(let t=0;t<plan.skip.length;t++)if(plan.skip[t])add(C.centroid(top,t),'removed');
  if(opts.holes)for(const h of plan.holes){const q=[0,0,0];for(const v of h.vertices)for(let j=0;j<3;j++)q[j]+=top.xyz[v*3+j]/3;add(q,'holes');}
  if(opts.cracks)for(const h of plan.cracks||[]){const q=[0,0,0];for(const v of h.vertices)for(let j=0;j<3;j++)q[j]+=top.xyz[v*3+j]/4;add(q,'cracks');}
  if(opts.polygons)for(const h of plan.polygons||[]){const q=[0,0,0];for(const v of h.vertices)for(let j=0;j<3;j++)q[j]+=top.xyz[v*3+j]/h.vertices.length;add(q,'holes');}
  if(opts.smooth)for(const h of plan.smoothing||[])add(h.from,'smooth');
 }
 return {total,bins:[...bins.values()].map(b=>({...b,pt:b.sum.map(v=>v/b.count)}))};
}
function screenMarks(marks,project,w,h){
 const cells=new Map(),step=Math.max(48,Math.sqrt(w*h/160));
 for(const b of marks?.bins||[]){
  const p=project(b.pt);if(!p)continue;
  const corners=[];if(b.count>1)for(let mask=0;mask<8;mask++){const c=project(b.lo.map((v,i)=>mask&(1<<i)?b.hi[i]:v));if(c)corners.push(c);}
  const xs=[p[0],...corners.map(v=>v[0])],ys=[p[1],...corners.map(v=>v[1])],loX=Math.min(...xs),hiX=Math.max(...xs),loY=Math.min(...ys),hiY=Math.max(...ys);
  if(hiX<0||loX>w||hiY<0||loY>h)continue;
  const x=Math.max(0,Math.min(w-1,p[0])),y=Math.max(0,Math.min(h-1,p[1])),key=Math.floor(x/step)+','+Math.floor(y/step);
  let c=cells.get(key);if(!c){c={sx:0,sy:0,count:0,removed:0,holes:0,cracks:0,smooth:0,loX:w,loY:h,hiX:0,hiY:0};cells.set(key,c);}
  c.sx+=x*b.count;c.sy+=y*b.count;c.count+=b.count;c.removed+=b.removed;c.holes+=b.holes;c.cracks+=b.cracks||0;c.smooth+=b.smooth||0;c.loX=Math.min(c.loX,Math.max(0,loX));c.loY=Math.min(c.loY,Math.max(0,loY));c.hiX=Math.max(c.hiX,Math.min(w,hiX));c.hiY=Math.max(c.hiY,Math.min(h,hiY));
 }
 return [...cells.values()].map(c=>({...c,x:c.sx/c.count,y:c.sy/c.count}));
}
function projectData(meta,rows){
 let count=0,palette=new Set();
 if(!rows.length||rows.length!==meta.count)throw Error('Projektblöcke fehlen.');
 for(const r of rows){
  if(!(r.p instanceof Float32Array)||!(r.c instanceof Uint8Array)||!(r.original instanceof Uint8Array)||!r.p.length||r.p.length%9||r.c.length!==r.p.length||r.original.length!==r.p.length||!Number.isSafeInteger(r.part)||r.part<0||typeof r.label!=='string')throw Error('Ungültiger Reparaturblock.');
  count+=r.p.length/9;for(const x of r.p)if(!Number.isFinite(x))throw Error('Ungültige Koordinate.');
  for(let i=0;i<r.c.length&&palette.size<32;i+=3)palette.add(r.c[i]+','+r.c[i+1]+','+r.c[i+2]);
 }
 if(count!==meta.triangles||!count||count>16777214)throw Error('Reparatur-Dreiecksanzahl stimmt nicht.');
 return {chunks:rows,palette:[...palette],units:meta.units,warn:meta.warn||[],projectMeta:meta,restoredLocal:true};
}
root.MeshRepair2133={analyze,copyRows,collectMarks,screenMarks,projectData};
})(globalThis);
