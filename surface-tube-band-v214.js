/* Replace a closed annular section of a single, consistently colored tube.
   All cut points are shared by indexed source-edge identity. The two exterior
   collars and original seam coordinates remain on the existing mesh. */
(function(root){
'use strict';
const S=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const F=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const R=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const tau=2*Math.PI;
const add=(a,b)=>a.map((v,k)=>v+b[k]),sub=(a,b)=>a.map((v,k)=>v-b[k]),mul=(a,t)=>a.map(v=>v*t);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(...a),unit=a=>mul(a,1/len(a)),mix=(a,b,t)=>add(a,mul(sub(b,a),t));
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),smooth=v=>(v=clamp(v,0,1))*v*(3-2*v);
const quantile=(a,t)=>a.slice().sort((x,y)=>x-y)[Math.floor((a.length-1)*t)];
const key=p=>p.join(','),edge=(a,b)=>a<b?a+'/'+b:b+'/'+a;
const normal=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));
const quality=t=>2*Math.sqrt(3)*len(normal(t))/t.reduce((s,p,k)=>s+len(sub(p,t[(k+1)%3]))**2,0);
function insist(value,message){if(!value)throw Error(message);}
function annulus(g,faces,opt){
  insist(faces instanceof Uint32Array&&faces.length>=64&&faces.length<=45000,'Einen geschlossenen Rohrstreifen mit 64 bis 45.000 Dreiecken markieren.');
  const set=new Set(faces),vertices=new Set(),rim=new Map(),incoming=new Set();
  insist(set.size===faces.length&&opt.current?.length===faces.length&&opt.original?.length===faces.length,'Farbquellen oder Auswahl ungültig.');
  for(let i=0;i<faces.length;i++){
    const f=faces[i];
    insist(f<g.faces&&g.areas[f]>0,'Entartete Fläche im Rohrstreifen.');
    insist(opt.current[i]!==0xffffffff&&opt.original[i]!==0xffffffff&&opt.current[i]===opt.current[0]&&opt.original[i]===opt.original[0],'Der Rohrstreifen benötigt eindeutige aktuelle und ursprüngliche Farben.');
    for(let k=0;k<3;k++){
      const n=g.neighbors[f*3+k],a=g.idx[f*3+k],b=g.idx[f*3+(k+1)%3];vertices.add(a);
      insist(n>=0,'Rohrstreifen trifft auf offenen oder mehrdeutigen Rand.');
      if(set.has(n))continue;
      insist(!rim.has(a)&&!incoming.has(b),'Verzweigter Auswahlrand.');rim.set(a,b);incoming.add(b);
    }
  }
  const unseen=new Set(rim.keys()),loops=[];
  for(const start of unseen){
    let v=start;const ids=[];
    while(unseen.delete(v)){ids.push(v);v=rim.get(v);}
    insist(v===start&&ids.length>=6,'Unvollständige Randkontur am Rohr.');loops.push(ids);
  }
  insist(loops.length===2&&2*vertices.size-(3*faces.length+rim.size)+2*faces.length===0,'Rohrstreifen muss genau zwei geschlossene Ränder ohne Seitenöffnung haben.');
  const fp=[faces[0]],connected=new Set(fp);
  for(let i=0;i<fp.length;i++)for(let e=0;e<3;e++){
    const f=g.neighbors[3*fp[i]+e];if(set.has(f)&&!connected.has(f)){connected.add(f);fp.push(f);}
  }
  insist(connected.size===set.size,'Getrennte Rohrabschnitte einzeln bearbeiten.');
  return {set,vertices,loops};
}
function axes(section,anchor){
 const n=section.tangent,u=unit(sub(anchor,mul(n,dot(n,anchor))));
 return {n,u,v:cross(n,u)};
}
function scan(g,faces,section,anchor,clip=false){
  const {p:origin,tangent:n}=section,frame=axes(section,anchor),dist=new Map(),cuts=new Map(),segments=[],ties=[];
  const distAt=v=>{
    if(!dist.has(v)){const i=3*v;dist.set(v,(g.xyz[i]-origin[0])*n[0]+(g.xyz[i+1]-origin[1])*n[1]+(g.xyz[i+2]-origin[2])*n[2]);}
    return dist.get(v);
  };
  const crossings=new Map();
  for(const f of faces){
    const ids=[g.idx[3*f],g.idx[3*f+1],g.idx[3*f+2]];
    const d=ids.map(distAt);if(d.every(x=>x>0)||d.every(x=>x<0))continue;
    if(d.some(x=>x===0))return null;
    const pair=[];
    for(let k=0;k<3;k++){
      const j=(k+1)%3;if((d[k]>0)===(d[j]>0))continue;
      const a=ids[k],b=ids[j],name=edge(a,b);
      if(!cuts.has(name)){
        const t=d[k]/(d[k]-d[j]),A=g.xyz.subarray(3*a,3*a+3),B=g.xyz.subarray(3*b,3*b+3);
        const point=[0,1,2].map(k=>Math.fround(A[k]+t*(B[k]-A[k]))),q=sub(point,origin);
        const x=dot(q,frame.u),y=dot(q,frame.v);
        cuts.set(name,{point,name,x,y,r:Math.hypot(x,y),theta:(Math.atan2(y,x)+tau)%tau});
        ties.push(Math.min(t,1-t));
      }
      pair.push(cuts.get(name));
    }
    if(pair.length!==2)return null;
    segments.push([pair[0],pair[1],f]);crossings.set(f,true);
  }
  if(segments.length<12||segments.length>1500||cuts.size!==segments.length)return null;
  const graph=new Map();
  for(const [a,b] of segments){
    for(const [p,q] of [[a,b],[b,a]]){if(!graph.has(p))graph.set(p,[]);graph.get(p).push(q);}
  }
  if([...graph.values()].some(list=>list.length!==2))return null;
  const first=cuts.values().next().value,ring=[];let curr=first,prev=null;
  do{ring.push(curr);const s=graph.get(curr);[prev,curr]=[curr,s[0]===prev?s[1]:s[0]];}while(curr!==first&&ring.length<=cuts.size);
  if(ring.length!==cuts.size)return null;
  const turn=(a,b)=>Math.atan2(a.x*b.y-a.y*b.x,a.x*b.x+a.y*b.y);
  if(ring.reduce((sum,p,i)=>sum+turn(p,ring[(i+1)%ring.length]),0)<0)ring.reverse();
  // Only seams are required to be simple polar graphs. Interiors can fold
  // inside the exterior envelope; those original faces are explicitly removed.
  let score=0;
  if(clip){
    const deltas=ring.map((p,i)=>turn(p,ring[(i+1)%ring.length]));
    if(Math.min(...deltas)<=1e-5||Math.max(...deltas)>.8)return null;
    score=Math.min(...deltas)*ring.length/tau+Math.min(...ties);
  }
  return {ring,frame,segments,cuts,distAt,crossings,score,section};
}
function polarRadius(section,dir){
 const {r,Q}=section;let form=0;
 for(let a=0;a<3;a++)for(let b=0;b<3;b++)form+=dir[a]*dir[b]*Q[3*a+b];
 return r/Math.sqrt(1-form);
}
function radial(scan,theta){
  const x=Math.cos(theta),y=Math.sin(theta);
  let r=-Infinity,parent=-1;
  for(const [a,b,f] of scan.segments){
    const tx=b.x-a.x,ty=b.y-a.y,det=x*ty-y*tx;if(Math.abs(det)<1e-12)continue;
    const t=(a.x*y-a.y*x)/det;if(t< -1e-8||t>1+1e-8)continue;
    const len=(a.x*ty-a.y*tx)/det;if(len>r){r=len;parent=f;}
  }
  insist(parent>=0&&r>0,'Unterbrochener Umfang in der Sollflächenmessung.');
  return {r,parent};
}
// A folded or pitted section can cross the same radial ray several times.
// Its exterior support in a direction is measured from the entire connected
// section. Interior folds cannot become dimensional reference points.
function convexProfile(ring){
 const sorted=ring.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
 const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 function half(points){
   const out=[];
   for(const p of points){
     while(out.length>=2&&turn(out[out.length-2],out[out.length-1],p)<=0)out.pop();
     out.push(p);
   }
   out.pop();return out;
 }
 const hull=half(sorted).concat(half(sorted.reverse()));
 insist(hull.length>=8,'Zu wenig verteilte Außenkontur für den Formschutz.');
 const segments=hull.map((a,i)=>[a,hull[(i+1)%hull.length],0]);
 return {hull,segments};
}
function widths(points,n=72){
 const result=[];
 for(let i=0;i<n;i++){
   const angle=Math.PI*i/n,x=Math.cos(angle),y=Math.sin(angle);let lo=Infinity,hi=-Infinity;
   for(const p of points){const h=x*p.x+y*p.y;lo=Math.min(lo,h);hi=Math.max(hi,h);}
   result.push(hi-lo);
 }
 return result;
}
function clipped(g,f,cut,keep,sourcePoint=v=>Array.from(g.xyz.subarray(3*v,3*v+3))){
  const ids=[g.idx[3*f],g.idx[3*f+1],g.idx[3*f+2]],out=[];
  for(let k=0;k<3;k++){
    const a=ids[k],b=ids[(k+1)%3],da=cut.distAt(a),db=cut.distAt(b);
    if(keep*da>0)out.push(sourcePoint(a));
    if((da>0)!==(db>0))out.push(cut.cuts.get(edge(a,b)).point);
  }
  if(out.length===3)return [out];
  insist(out.length===4,'Schnitt wird mehrdeutig.');
  const choices=[[[0,1,2],[0,2,3]],[[1,2,3],[1,3,0]]].map(pair=>pair.map(tri=>tri.map(i=>out[i])));
  return choices.sort((a,b)=>Math.min(...b.map(quality))-Math.min(...a.map(quality)))[0];
}
function loft(g,faces,opt,domain,model){
 const first=model.at(0),last=model.at(1),main=unit(sub(last.p,first.p));
 const candidates=[[1,0,0],[0,1,0],[0,0,1]].sort((a,b)=>Math.abs(dot(a,main))-Math.abs(dot(b,main)));
 const anchor=candidates[0],medianRadius=quantile(model.path.map(p=>p.r),.5);
 const scale=len(sub(last.p,first.p));
 // Test several transverse cuts; choose the pair with the best angular/edge
 // spacing that lies wholly inside the confirmed set (one fixed face collar).
 const outer=domain.loops.flat();
 const fixed=new Set();
 for(const v of outer)for(let h=g.offsets[v];h<g.offsets[v+1];h++)fixed.add(g.inc[h]);
 let cutWork=0,rayWork=0;
 function sectionScan(ids,s,clip){
   cutWork+=ids.length;insist(cutWork<=6000000,'Arbeitslimit für Rohrquerschnitte erreicht.');
   return scan(g,ids,s,anchor,clip);
 }
 function seam(end){
   let best=null;
   for(let j=0;j<20;j++){
     const v=.0213+j*.0067,t=end?1-v:v,s=sectionScan(faces,model.at(t),true);
     if(!s||[...s.crossings.keys()].some(f=>fixed.has(f)))continue;
     const nearFirst=domain.loops[0].map(s.distAt),nearSecond=domain.loops[1].map(s.distAt);
     if(!(Math.max(...nearFirst)<0&&Math.min(...nearSecond)>0 || Math.min(...nearFirst)>0&&Math.max(...nearSecond)<0))continue;
     let minQuality=1;
     for(const f of s.crossings.keys())for(const tri of clipped(g,f,s,end?1:-1))minQuality=Math.min(minQuality,quality(tri));
     if(minQuality<.012)continue;

     if(!best||s.score>best.score)best={...s,t};
   }
   insist(best,'Kein eindeutiger Querschnitt innerhalb des fixierten äußeren Rands.');return best;
 }
 const low=seam(false),high=seam(true),replace=new Set(),child=[],kind=[],parents=[];
 let originalArea=0;
 const inputPoints=new Map();
 function sourcePoint(v){
   if(!inputPoints.has(v))inputPoints.set(v,Array.from(g.xyz.subarray(3*v,3*v+3)));
   return inputPoints.get(v);
 }
 function addFace(f,tri,type){
   insist(tri.every(p=>p.every(Number.isFinite))&&quality(tri)>=.012,'Entartetes Dreieck am Rohranschluss.');
   parents.push(f);child.push(tri);kind.push(type);
   insist(child.length<=65000,'Rohrstreifen überschreitet das lokale Netzbudget.');
 }
 for(const f of faces){
   const ids=g.idx.subarray(3*f,3*f+3);
   if(ids.every(v=>low.distAt(v)<0)||ids.every(v=>high.distAt(v)>0))continue;
   insist(!fixed.has(f),'Schnitte reichen in den fixierten äußeren Rand.');
   insist(!(low.crossings.has(f)&&high.crossings.has(f)),'Schnittflächen schneiden dasselbe Dreieck.');
   replace.add(f);originalArea+=g.areas[f];
   const cut=low.crossings.has(f)?low:high.crossings.has(f)?high:null;
   if(cut)for(const tri of clipped(g,f,cut,cut===low?-1:1,sourcePoint)){
     const n=g.normals.subarray(3*f,3*f+3);insist(dot(normal(tri),n)>0,'Orientierungswechsel im Randbereich.');addFace(f,tri,'collar');
   }
 }
 insist(replace.size>=40,'Arbeitsbereich zu kurz.');
 const interior=Array.from(replace);
 const tspan=high.t-low.t,span=scale*tspan,perimeter=tau*medianRadius;
 const step=Math.min(opt.targetSize,Math.sqrt(2*originalArea/replace.size),medianRadius/7);
 const num=Math.max(24,Math.ceil(perimeter/step)),rows=Math.max(4,Math.ceil(span/step));
 insist(num*rows*2<=60000&&rows<=420&&num<=350,'Gewählte Zielgröße überschreitet das lokale Netzbudget.');
 const blend=Math.min(.22,Math.max(.06,1.15*medianRadius/span));
 let maxChange=0,maxDeficit=0,floorRatio=1,largestSource=0,maxGaugeChange=0;
 const signed=[],endLow=low.ring.map(v=>({...v,parent:null})),endHigh=high.ring.map(v=>({...v,parent:null}));
 function ringSort(r){return r.sort((a,b)=>a.theta-b.theta);}
 ringSort(endLow);ringSort(endHigh);
 const sourceR=[],traces=[],protect=opt.formProtection!==false;
 const budget={left:7000000};
 for(let i=1;i<rows;i++){
   const k=i/rows,t=low.t+tspan*k;
   const section=model.at(t),s=sectionScan(interior,section,false);
   insist(s,'Kein geschlossener Messquerschnitt im Rohrstreifen.');
   const envelope=convexProfile(s.ring);
   rayWork+=num*(s.segments.length+envelope.segments.length);insist(rayWork<=14000000,'Arbeitslimit für radiale Messungen erreicht.');
   const samples=[],diff=[];
   for(let j=0;j<num;j++){
     const angle=tau*(j+.37)/num,dir=add(mul(s.frame.u,Math.cos(angle)),mul(s.frame.v,Math.sin(angle)));
     const measured=radial(s,angle),base=polarRadius(section,dir),dr=base-measured.r;
     maxDeficit=Math.max(maxDeficit,dr);largestSource=Math.max(largestSource,Math.abs(dr));
     diff.push(dr/base);floorRatio=Math.min(floorRatio,measured.r/base);
     const outer=radial(envelope,angle).r;
     samples.push({angle,dir,r:measured.r,parent:measured.parent,base,outer,residual:outer-base});
   }
   traces.push({samples,section,widths:widths(envelope.hull)});signed.push(diff);
 }
 insist(floorRatio>.65&&largestSource<.36*medianRadius,'Ausgangsquerschnitt weicht zu weit von der gemessenen Rohrform ab.');
 // A coherent sharp ridge running along most of a tube or a circumferential
 // shoulder is evidence of an intentional feature. Preserve it for manual review.
 if(opt.edgeProtection!==false){
   for(const ring of signed)insist(ring.filter(v=>Math.abs(v)>.08).length<.7*num,'Umlaufender Absatz im gewählten Bereich.');
   for(let j=0;j<num;j++){
     const a=(j+num-1)%num,b=(j+1)%num;
     const crease=signed.filter(row=>Math.abs(row[j])>.07&&Math.abs(2*row[j]-row[a]-row[b])>.06);
     insist(crease.length<signed.length*.65&&signed.filter(row=>row[j]<-.075).length<signed.length*.68,'Beständige Längskante oder Rippe im gewählten Bereich.');
   }
 }
 const weights=[1,4,6,4,1];
 for(let i=0;i<traces.length;i++){
   const k=(i+1)/rows,{section,samples}=traces[i],out=[],generated=[];
   const w=opt.strength*smooth(Math.min(k,1-k)/blend);
   for(let j=0;j<num;j++){
     const {angle,dir,r,parent,base,outer}=samples[j];
     let target=base;
     if(protect){
       // Smooth only the departure from the fitted oval. Adjacent sections
       // contribute evidence, but an outlier cannot set other sections' gauge.
       let mean=0;
       for(let di=-2;di<=2;di++){
         const neighbor=traces[clamp(i+di,0,traces.length-1)];
         for(let dj=-2;dj<=2;dj++)mean+=weights[di+2]*weights[dj+2]*neighbor.samples[(j+dj+num)%num].residual;
       }
       target=base+mean/256;
       // A broad caliper change or an isolated sharp spur that exceeds this
       // local agreement cannot be resolved from these samples.
       insist(Math.abs(outer-target)<section.r*.085,'Außenkontur nur durch einen lokalen Ausreißer gestützt.');
       target=clamp(target,outer-.008*section.r,outer+.003*section.r);
     }
     const shift=w*(target-r),dist=r+shift;
     insist(Math.abs(shift)<=opt.maxMove*(1+1e-6),'Die Sollfläche überschreitet die maximale Punktverschiebung.');
     maxChange=Math.max(maxChange,Math.abs(shift));
     const point=add(section.p,mul(dir,dist)).map(Math.fround);
     // Reserve measured clearance to any unrelated part in the direction of movement.
     if(opt.wallProtection!==false&&Math.abs(shift)>target*.001){
       const from=add(section.p,mul(dir,r)),ray=mul(dir,Math.sign(shift)),reach=Math.abs(shift)*(shift<0?4:4/3),to=add(from,mul(ray,reach));
       let blocked=false;
       const box=from.map((x,k)=>Math.min(x,to[k])).concat(from.map((x,k)=>Math.max(x,to[k])));
       const ok=S.queryGroup(g,box,f=>{
         if(domain.set.has(f))return;
         const hit=S.rayTriangle(from,ray,S.points(g,f));
         if(hit<=reach){blocked=true;return false;}
       },budget);
       insist(ok&&!blocked,'Nachbarwand im Bewegungsraum oder räumliches Prüflimit erreicht.');
     }
     generated.push({x:dist*Math.cos(angle),y:dist*Math.sin(angle)});
     out.push({theta:angle,point,parent});
   }
   const newWidths=widths(generated);
   for(let j=0;j<newWidths.length;j++)maxGaugeChange=Math.max(maxGaugeChange,Math.abs(newWidths[j]/traces[i].widths[j]-1));
   if(protect)insist(maxGaugeChange<=.02,'Formschutz: Mehr als 2 % lokale Quermaßänderung an einer Messstation.');
   sourceR.push(out);
 }
 const rings=[endLow,...sourceR,endHigh];
 for(let k=0;k+1<rings.length;k++){
   const a=rings[k],b=rings[k+1],o=model.at(low.t+tspan*(k+.5)/rows).p;
   let i=0,j=0;
   while(i<a.length||j<b.length){
     const x=a[i%a.length],y=b[j%b.length],nextA=a[(i+1)%a.length],nextB=b[(j+1)%b.length];
     const ta=i+1===a.length?nextA.theta+tau:nextA.theta,tb=j+1===b.length?nextB.theta+tau:nextB.theta;
     const advanceB=i===a.length||j<b.length&&tb<ta;
     const verts=advanceB?[x,nextB,y]:[x,nextA,y];
     if(advanceB)j++;else i++;
     const tri=verts.map(p=>p.point),c=mul(add(add(tri[0],tri[1]),tri[2]),1/3);
     insist(dot(normal(tri),sub(c,o))>0,'Rohranschluss klappt um.');
     const source=verts.find(p=>replace.has(p.parent))?.parent??(k===0?b:a).find(p=>replace.has(p.parent))?.parent;
     insist(replace.has(source),'Farbquelle außerhalb der Ersatzzone.');addFace(source,tri,'new');
   }
 }
 return {replace,child,kind,parents,maxChange,maxDeficit,rows,num,medianRadius,maxGaugeChange};
}
function validate(g,data,opt){
 const {replace,child,kind}=data,ids=[],xyz=[],corners=new Map(),edges=new Map(),expected=new Set(),seamIds=new Map();
 const code=(a,b)=>a+'>'+b;
 const vertex=p=>{
   const name=key(p);
   if(!corners.has(name)){corners.set(name,xyz.length/3);xyz.push(...p);}
   return corners.get(name);
 };
 for(const f of replace)for(let k=0;k<3;k++){
   if(replace.has(g.neighbors[3*f+k]))continue;
   const a=g.idx[3*f+k],b=g.idx[3*f+(k+1)%3];
   const av=vertex(Array.from(g.xyz.subarray(3*a,3*a+3))),bv=vertex(Array.from(g.xyz.subarray(3*b,3*b+3)));
   expected.add(code(av,bv));seamIds.set(av,a);seamIds.set(bv,b);
 }
 // All intended repeats use the same point object: an original vertex from
 // its ID cache, an indexed edge cut, or a single loft sample. A Float32
 // coincidence between unrelated vertices must not become a legal joint.
 const identities=new Map();
 for(const tri of child){
   const face=tri.map(p=>{
     const v=vertex(p),prior=identities.get(v);
     insist(!prior||prior===p,'Unverbundene Punkte des Ersatznetzes berühren sich.');
     identities.set(v,p);return v;
   });ids.push(...face);
   for(let k=0;k<3;k++){
     const a=face[k],b=face[(k+1)%3],h=edge(a,b),old=edges.get(h);
     if(old===undefined)edges.set(h,[a,b]);
     else{insist(old&&old[0]===b&&old[1]===a,'Rohrnetz enthält eine mehrfach belegte oder gleichgerichtete Kante.');edges.set(h,null);}
   }
 }
 for(const val of edges.values())if(val)insist(expected.delete(code(...val)),'Unerwartete offene Kante im Ersatznetz.');
 insist(expected.size===0,'Offener Anschluss an das unveränderte Rohr.');
 const p=Float32Array.from(xyz),ix=Uint32Array.from(ids),bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(let i=0;i<p.length;i++){
   const k=i%3;bounds[k]=Math.min(bounds[k],p[i]);bounds[k+3]=Math.max(bounds[k+3],p[i]);
 }
 const local={xyz:p,idx:ix,bounds},budget={left:14000000};
 const indexIds=(mesh,f)=>mesh.idx.subarray(3*f,3*f+3);
 for(let i=0;i<child.length;i++){
   const tri=child[i],box=S.faceBox(local,i),localIds=indexIds(local,i);
   const originalIds=Array.from(localIds,v=>seamIds.get(v)??-1);
   let conflict=false;
   const completed=S.queryGroup(g,box,f=>{
     if(replace.has(f))return;
     if(R.unexpectedContact(tri,S.points(g,f),originalIds,indexIds(g,f))){conflict=true;return false;}
   },budget);
   insist(completed&&!conflict,'Ersatzfläche schneidet den Bestand oder erreicht das Prüflimit.');
   const self=S.queryGroup(local,box,f=>{
     if(f<=i)return;
     // Keep pre-existing contacts in untouched collar fragments only when both
     // fragments originated at an already intersecting source triangle pair.
     if(R.unexpectedContact(tri,child[f],localIds,indexIds(local,f))){
       const a=data.parents[i],b=data.parents[f];
       if(kind[i]==='collar'&&kind[f]==='collar'&&a!==b){
         const common=indexIds(g,a).filter(v=>indexIds(g,b).includes(v)).length;
         if(common<2&&S.intersects(S.points(g,a),S.points(g,b),false))return;
       }
       conflict=true;return false;
     }
   },budget);
   insist(self&&!conflict,'Ersatzfläche überschneidet sich oder erreicht das Prüflimit.');
 }
 // Directed distance from every removed original vertex AND face center to the
 // concrete new triangles. This also covers hidden folds behind the outermost
 // polar samples and protects the maximum displacement on the input side.
 const checked=new Set(),m=opt.maxMove*(1+1e-6);
 function closest(p,t){
   const [a,b,c]=t,ab=sub(b,a),ac=sub(c,a),ap=sub(p,a),d1=dot(ab,ap),d2=dot(ac,ap);
   if(d1<=0&&d2<=0)return len(ap);
   const bp=sub(p,b),d3=dot(ab,bp),d4=dot(ac,bp);if(d3>=0&&d4<=d3)return len(bp);
   const vc=d1*d4-d3*d2;
   if(vc<=0&&d1>=0&&d3<=0)return len(sub(ap,mul(ab,d1/(d1-d3))));
   const cp=sub(p,c),d5=dot(ab,cp),d6=dot(ac,cp);if(d6>=0&&d5<=d6)return len(cp);
   const vb=d5*d2-d1*d6;
   if(vb<=0&&d2>=0&&d6<=0)return len(sub(ap,mul(ac,d2/(d2-d6))));
   const va=d3*d6-d5*d4;
   if(va<=0&&(d4-d3)>=0&&(d5-d6)>=0)return len(sub(bp,mul(sub(c,b),(d4-d3)/((d4-d3)+(d5-d6)))));
   return Math.abs(dot(ap,unit(cross(ab,ac))));
 }
 function within(point,mesh,tri,include=()=>true){
   let found=false;
   const box=point.map(v=>v-m).concat(point.map(v=>v+m));
   const ok=S.queryGroup(mesh,box,f=>{if(include(f)&&closest(point,tri(f))<=m){found=true;return false;}},budget);
   insist(ok&&found,'Abstand zum Ausgangsnetz überschreitet das Limit oder blieb ungeprüft.');
 }
 for(const f of replace){
   const t=S.points(g,f);within(mul(add(add(t[0],t[1]),t[2]),1/3),local,f=>child[f]);
   for(let k=0;k<3;k++){const v=g.idx[3*f+k];if(checked.has(v))continue;checked.add(v);within(t[k],local,f=>child[f]);}
 }
 // Infinity for huge limits would make distance checks unnecessarily scan the
 // full object. Preserve the same limit and rely on the shared work counter.
 for(let i=0;i<child.length;i++)if(kind[i]==='new'){
   const t=child[i];within(mul(add(add(t[0],t[1]),t[2]),1/3),g,f=>S.points(g,f),f=>replace.has(f));
 }
 return {checks:14000000-budget.left};
}
function rebuild(g,faces,opt={}){
 const result={vertices:new Uint32Array(),positions:new Float32Array(),shape:'Rohrwand aus gemessenen Querschnitten',reason:'',stats:{moved:0}};
 try{
   insist(Number.isFinite(opt.targetSize)&&opt.targetSize>0&&Number.isFinite(opt.maxMove)&&opt.maxMove>0&&Number.isFinite(opt.strength)&&opt.strength>0&&opt.strength<=1,'Ungültige Parameter für den Rohrstreifen.');
   const domain=annulus(g,faces,opt),model=F.tubeModel(g,faces,opt);
   insist(model,'Mittelachse und Querschnitte nicht zuverlässig bestimmt.');
   const data=loft(g,faces,opt,domain,model),verified=validate(g,data,opt);
   const positions=new Float32Array(data.child.length*9);
   for(let i=0;i<data.child.length;i++)for(let k=0;k<3;k++)positions.set(data.child[i][k],9*i+3*k);
   result.patch={replace:Uint32Array.from(data.replace).sort(),parents:Uint32Array.from(data.parents),positions};
   result.stats={...result.stats,maxDisplacement:data.maxChange,deepestDeficit:data.maxDeficit,rows:data.rows,angularSamples:data.num,maxGaugeChange:data.maxGaugeChange,...verified};
 }catch(e){result.reason=e.message;}
 return result;
}
const api={rebuild};root.SurfaceTubeBand214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
