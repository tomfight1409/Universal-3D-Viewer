/* Indexed, color-independent surface evidence. All returned IDs belong to one
   group and one geometry revision. Structural findings are per triangle. */
(function(root){
'use strict';
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const MAX_SELECTED=160000,MAX_MARKERS=4096,MAX_BYTES=360*1024*1024;
const labels=[
  ['open','Offener Rand · Absicht prüfen','#04ccd0'],
  ['crater','Lokale Vertiefung','#e13c78'],['porous','Poröse Krümmungswechsel','#913feb'],
  ['bump','Lokale Erhebung','#ec8123'],['crack','Schmale Randspalte','#d549ab'],
  ['sliver','Sehr schmales Dreieck','#bfa72a'],['irregular','Ungleichmäßige Netzgröße','#609ceb'],
  ['intersection','Flächenüberschneidung','#d62129'],['nonmanifold','Mehrfachkante / entartete Inzidenz','#843336'],
  ['wall','Nahes Gegenlager · Dickenhinweis','#309369'],['orientation','Gleichgerichtete Kante','#d6653d'],
  ['regular','Regelmäßige Öffnung · mögliche Konstruktion','#49868f'],
  ['pinch','Nichtmannigfaltiger Eckpunkt · getrennte Fächer','#93614b']
];
const next=e=>(e+1)%3;
function build(input,progress=()=>{}){
  const {xyz,idx}=input;
  if(!(xyz instanceof Float32Array)||!(idx instanceof Uint32Array)||!xyz.length||!idx.length||xyz.length%3||idx.length%3)throw Error('Indiziertes Dreiecksnetz erforderlich.');
  const vertices=xyz.length/3,faces=idx.length/3;
  // Includes transient CSR cursor, worst-case Morton sort, packed BVH and analysis fields.
  if(8*(vertices+1)+75*faces+xyz.byteLength+idx.byteLength>MAX_BYTES)throw Error('Analyse überschreitet das Speicherbudget dieser Objektgruppe.');
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<xyz.length;i++){
    const k=i%3,v=xyz[i];if(!Number.isFinite(v))throw Error('Ungültige Koordinate.');
    bounds[k]=Math.min(bounds[k],v);bounds[k+3]=Math.max(bounds[k+3],v);
  }
  const offsets=new Uint32Array(vertices+1),inc=new Uint32Array(idx.length);
  for(const v of idx){if(v>=vertices)throw Error('Ungültiger Eckpunktindex.');offsets[v+1]++;}
  for(let v=1;v<=vertices;v++)offsets[v]+=offsets[v-1];
  const cursor=offsets.slice(0,vertices);
  const normals=new Float32Array(idx.length),areas=new Float64Array(faces);
  for(let f=0;f<faces;f++){
    const i=3*f,a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    for(let k=0;k<3;k++)inc[cursor[idx[i+k]]++]=f;
    const ax=xyz[b]-xyz[a],ay=xyz[b+1]-xyz[a+1],az=xyz[b+2]-xyz[a+2];
    const bx=xyz[c]-xyz[a],by=xyz[c+1]-xyz[a+1],bz=xyz[c+2]-xyz[a+2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,l=Math.hypot(x,y,z);
    if(l){normals[i]=x/l;normals[i+1]=y/l;normals[i+2]=z/l;areas[f]=l/2;}
    if(f%131072===0)progress(.2*f/faces,'Punktinzidenzen');
  }
  const neighbors=new Int32Array(idx.length).fill(-4);
  let visits=0;
  for(let f=0;f<faces;f++){
    const i=3*f;
    for(let e=0;e<3;e++){
      if(neighbors[i+e]!==-4)continue;
      const a=idx[i+e],b=idx[i+next(e)];
      if(!areas[f]||a===b){neighbors[i+e]=-2;continue;}
      const v=offsets[a+1]-offsets[a]<offsets[b+1]-offsets[b]?a:b;
      let count=0,other=-1,side=-1,opposite=false;
      for(let j=offsets[v];j<offsets[v+1];j++){
        if(++visits>Math.max(5000000,faces*100))throw Error('Mehrdeutige Inzidenzen über dem sicheren Arbeitslimit.');
        const g=inc[j];if(g===f)continue;
        for(let l=0;l<3;l++){
          const u=idx[3*g+l],w=idx[3*g+next(l)];
          if((u===b&&w===a)||(u===a&&w===b)){
            count++;other=g;side=l;opposite=u===b;
          }
        }
        if(count>1)break;
      }
      if(!count){neighbors[i+e]=-1;continue;}
      if(count===1&&areas[other]){
        neighbors[i+e]=opposite?other:-3;neighbors[3*other+side]=opposite?f:-3;
      }else neighbors[i+e]=-2;
    }
    if(f%65536===0)progress(.2+.8*f/faces,'Originalkanten');
  }
  progress(1,'Netz vorbereitet');
  return {xyz,idx,bounds,offsets,inc,normals,areas,neighbors,faces,vertices};
}
function dotNormal(g,a,b){
  const n=g.normals,i=3*a,j=3*b;
  return n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2];
}
function center(g,f){
  const {xyz:p,idx}=g,i=f*3,a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
  return [(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3];
}
function validFace(g,f){return Number.isInteger(f)&&f>=0&&f<g.faces;}
function checkedIDs(g,ids,limit=MAX_SELECTED){
  if(!(ids instanceof Uint32Array)||ids.length>limit)throw Error('Auswahl überschreitet das lokale Arbeitslimit oder enthält ungültige Daten.');
  for(let i=0;i<ids.length;i++)if(!validFace(g,ids[i]))throw Error('Face-ID gehört nicht zur aktuellen Gruppe.');
  return new Set(ids);
}
class MinHeap{
  constructor(){this.items=[];}
  add(f,d){
    const h=this.items,item=[f,d];let i=h.length;h.push(item);
    while(i){const p=(i-1)>>>1;if(h[p][1]<=d)break;h[i]=h[p];i=p;}
    h[i]=item;
  }
  pop(){
    const h=this.items,first=h[0],last=h.pop();
    if(h.length){
      let i=0;while(2*i+1<h.length){
        let j=2*i+1;if(j+1<h.length&&h[j+1][1]<h[j][1])j++;
        if(h[j][1]>=last[1])break;h[i]=h[j];i=j;
      }h[i]=last;
    }return first;
  }
}
// A visible crater can turn through more than 90° from one shoulder to the
// other while every face still presents the same oriented side to the camera.
// On perspective views the camera ray varies by face, even across one stroke.
function visibleSide(g,view,seed){
  if(!view||Boolean(view.direction)===Boolean(view.eye))throw Error('Eindeutige Pinselansicht erforderlich.');
  const {direction,eye}=view,vector=direction||eye;
  if(vector.length!==3||!Array.from(vector).every(Number.isFinite))throw Error('Ungültige Pinselansicht.');
  const length=direction?Math.hypot(...direction):0;
  if(direction&&!length)throw Error('Ungültige Blickrichtung.');
  function side(face){
    const i=3*face,n=g.normals;
    let x=vector[0],y=vector[1],z=vector[2],dist=length;
    if(eye){
      const v=3*g.idx[i];
      x-=g.xyz[v];y-=g.xyz[v+1];z-=g.xyz[v+2];dist=Math.hypot(x,y,z);
    }
    const facing=n[i]*x+n[i+1]*y+n[i+2]*z;
    return Math.abs(facing)>1e-6*dist?Math.sign(facing):0;
  }
  const start=side(seed);
  return face=>start!==0&&side(face)===start;
}
function select(g,{seed,radius,sensitivity=.5,mode='brush',allowed,surfaceView,footprint,previousFaces}){
  if(!validFace(g,seed)||!Number.isFinite(radius)||radius<=0||!Number.isFinite(sensitivity)||sensitivity<0||sensitivity>1)throw Error('Ungültiger Pinselstart oder Radius.');
  if(!['brush','detail','smart'].includes(mode))throw Error('Unbekannter Auswahlmodus.');
  const gate=allowed?checkedIDs(g,allowed):null;
  if(surfaceView!==undefined&&(!gate||mode==='smart'))throw Error('Kameragebundener Pinsel benötigt die sichtbar getroffenen Dreiecke.');
  if(!g.areas[seed]||(gate&&!gate.has(seed)))return {faces:new Uint32Array()};
  const reach=radius*(mode==='detail'?.4:1),angle=mode==='smart'?8+sensitivity*58:35+sensitivity*54;
  const edgeCos=Math.cos(angle*Math.PI/180),seedCos=mode==='smart'?Math.cos((25+60*sensitivity)*Math.PI/180):.02;
  if(surfaceView!==undefined){
    const sameSide=visibleSide(g,surfaceView,seed),origin=center(g,seed),queue=[seed];
    gate.delete(seed);
    // The raster gate already describes the swept brush. The old sum of
    // triangle-centroid steps can exceed its physical reach even on a plane
    // and leave visible holes in a stroke through irregular triangles.
    for(let i=0;i<queue.length;i++)for(let e=0;e<3;e++){
      const f=queue[i],u=g.neighbors[3*f+e];
      if(u<0||!gate.has(u)||dotNormal(g,f,u)<edgeCos||!sameSide(u))continue;
      const c=center(g,u);
      if(Math.hypot(c[0]-origin[0],c[1]-origin[1],c[2]-origin[2])>reach)continue;
      gate.delete(u);queue.push(u);
    }
    const faces=Uint32Array.from(queue).sort();
    if(!footprint)return {faces};
    const previous=previousFaces?checkedIDs(g,previousFaces):null;
    const footprintModule=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
    return footprintModule.complete(g,faces,previous,footprint,surfaceView,sameSide,edgeCos);
  }
  const distance=new Map([[seed,0]]),queue=new MinHeap();queue.add(seed,0);
  while(queue.items.length){
    const [f,d]=queue.pop();if(distance.get(f)!==d)continue;
    const a=center(g,f);
    for(let e=0;e<3;e++){
      const u=g.neighbors[f*3+e];
      if(u<0||(gate&&!gate.has(u))||dotNormal(g,f,u)<edgeCos||dotNormal(g,seed,u)<seedCos)continue;
      const b=center(g,u),nd=d+Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      if(nd>reach||nd>=(distance.get(u)??Infinity))continue;
      distance.set(u,nd);queue.add(u,nd);
      if(distance.size>MAX_SELECTED)throw Error('Pinselbereich zu groß. Radius verkleinern.');
    }
  }
  return {faces:Uint32Array.from(distance.keys()).sort()};
}
function lasso(g,{seed,faces}){
  const allowed=checkedIDs(g,faces),q=[];
  if(validFace(g,seed)&&g.areas[seed]&&allowed.delete(seed))q.push(seed);
  for(let i=0;i<q.length;i++)for(let e=0;e<3;e++){
    const n=g.neighbors[3*q[i]+e];if(n>=0&&allowed.delete(n))q.push(n);
  }
  return {faces:Uint32Array.from(q).sort()};
}
// A single visible stroke supplies both axial cuts. Traverse only edge
// neighbours. The candidate must be an annulus bounded by these two cuts.
function tubeStrip(g,{path}){
  if(!(path instanceof Uint32Array)||path.length<2||path.length>1200||!path.every(f=>validFace(g,f)))
    throw Error('Einen zusammenhängenden Strich längs über das Rohr ziehen.');
  const points=Array.from(path,f=>center(g,f));
  const first=points[0],last=points.at(-1),delta=(p,q)=>p.map((x,k)=>x-q[k]);
  const length=v=>Math.hypot(...v),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const span=length(delta(last,first));
  if(!span)throw Error('Anfang und Ende des Rohrstreifens müssen auseinanderliegen.');
  const direction=(a,b)=>{const v=delta(b,a),d=length(v);return v.map(x=>x/d);};
  const a=direction(first,points.find(p=>length(delta(p,first))>=span*.22));
  const b=direction(points.slice().reverse().find(p=>length(delta(p,last))>=span*.22),last);
  const mid=path[Math.floor(path.length/2)],seen=new Set(),queue=[mid],accepted=new Set();
  for(let i=0;i<queue.length;i++){
    const f=queue[i];if(seen.has(f))continue;seen.add(f);
    if(seen.size>50000)throw Error('Rohrstreifen zu groß. Kürzeren Abschnitt markieren.');
    const c=center(g,f);
    if(dot(delta(c,first),a)<-span*1e-8||dot(delta(c,last),b)>span*1e-8)continue;
    if(length(delta(c,first))+length(delta(c,last))>span*3)
      throw Error('Kein isolierter Rohrstreifen. Einen längeren geraden oder gebogenen Abschnitt markieren.');
    accepted.add(f);
    for(let k=0;k<3;k++){
      const n=g.neighbors[3*f+k];if(n<0)throw Error('Rohrstreifen berührt offene oder mehrdeutige Kanten.');
      if(!seen.has(n))queue.push(n);
    }
  }
  if(!path.every(f=>accepted.has(f)))throw Error('Der Strich muss durchgehend auf derselben Rohrwand liegen.');
  const rim=new Map(),vertices=new Set(),sides=new Set();
  for(const f of accepted)for(let k=0;k<3;k++){
    const u=g.idx[3*f+k],v=g.idx[3*f+(k+1)%3];vertices.add(u);
    const n=g.neighbors[3*f+k];if(accepted.has(n))continue;
    if(rim.has(u))throw Error('Verzweigter Auswahlrand. Endpunkte leicht versetzen.');
    const side=dot(delta(center(g,n),first),a)<0?0:1;rim.set(u,{v,side});
  }
  if(2*vertices.size!==accepted.size+rim.size)throw Error('Die Auswahl enthält eine Abzweigung oder einen offenen Mantel.');
  const remaining=new Set(rim.keys());
  for(const start of remaining){
    const side=rim.get(start).side;let u=start;
    while(remaining.delete(u)){
      const e=rim.get(u);if(e.side!==side)throw Error('Die beiden Schnitte überschneiden sich.');
      u=e.v;
    }
    if(u!==start||sides.has(side))throw Error('Kein einzelner vollständiger Rohrumfang. Endpunkte versetzen.');
    sides.add(side);
  }
  if(sides.size!==2)throw Error('Zwei getrennte Rohrquerschnitte erforderlich.');
  return {faces:Uint32Array.from(accepted).sort()};
}
function zones(g,faces){
  const ids=checkedIDs(g,faces),fixed=new Set(),transition=[],inner=[],hits=new Map();
  // Count selected incidences once. Re-scanning a highly connected vertex for
  // every selected triangle would be quadratic on a densely triangulated fan.
  for(const f of ids)for(let e=0;e<3;e++){
    const v=g.idx[3*f+e];hits.set(v,(hits.get(v)||0)+1);
  }
  for(const f of ids){
    for(let e=0;e<3;e++){
      const v=g.idx[3*f+e];
      if(g.neighbors[3*f+e]<0||hits.get(v)!==g.offsets[v+1]-g.offsets[v]){
        fixed.add(f);break;
      }
    }
  }
  for(const f of ids){
    if(fixed.has(f))continue;
    const edge=[0,1,2].some(e=>fixed.has(g.neighbors[3*f+e]));
    (edge?transition:inner).push(f);
  }
  const sorted=a=>Uint32Array.from(a).sort();
  return {inner:sorted(inner),transition:sorted(transition),fixed:sorted(fixed)};
}
// A valid oriented vertex has one fan, a cycle on an interior vertex or a
// chain with exactly two border edges. Multiple cycles can share a single
// vertex while every edge of both shells still has two incident triangles.
function pinched(g,v,cache){
  if(cache[v])return cache[v]===2;
  const from=g.offsets[v],end=g.offsets[v+1],degree=end-from;
  let start=g.inc[from],borders=0;
  const corner=f=>g.idx[3*f]===v?0:g.idx[3*f+1]===v?1:2;
  for(let j=from;j<end;j++){
    const f=g.inc[j],k=corner(f),out=g.neighbors[3*f+k],prev=g.neighbors[3*f+(k+2)%3];
    // Multiple/degenerate edges or winding errors are already reported by
    // their own category and prevent a reliable vertex-only diagnosis.
    if(out< -1||prev< -1){cache[v]=1;return false;}
    if(out===-1)borders++;
    if(prev===-1){borders++;start=f;}
  }
  let f=start,seen=0;
  if(borders===0||borders===2){
    do{seen++;f=g.neighbors[3*f+corner(f)];}while(f>=0&&f!==start&&seen<=degree);
  }
  cache[v]=seen===degree?1:2;return cache[v]===2;
}
function edgeLength(g,a,b){
  const p=g.xyz,i=3*a,j=3*b;
  return Math.hypot(p[i]-p[j],p[i+1]-p[j+1],p[i+2]-p[j+2]);
}
// Signed orthogonal offset of opposite vertices over their shared edge length.
// Differencing neighboring estimates suppresses ordinary smoothly curved tubes.
function bending(g,f){
  const {idx,xyz:p,neighbors,normals:n}=g,i=f*3;
  let sum=0,count=0;
  for(let e=0;e<3;e++){
    const u=neighbors[i+e];if(u<0)continue;
    const a=idx[i+e],b=idx[i+next(e)],length=edgeLength(g,a,b);
    let v=idx[3*u];if(v===a||v===b)v=idx[3*u+1];if(v===a||v===b)v=idx[3*u+2];
    const z=(p[v*3]-p[a*3])*n[i]+(p[v*3+1]-p[a*3+1])*n[i+1]+(p[v*3+2]-p[a*3+2])*n[i+2];
    sum+=Math.max(-1,Math.min(1,z/length));count++;
  }
  return count?sum/count:0;
}
function sharedCorners(g,a,b){
  const idx=g.idx;let count=0;
  for(let k=0;k<3;k++){
    const v=idx[3*a+k];if(v===idx[3*b]||v===idx[3*b+1]||v===idx[3*b+2])count++;
  }return count;
}
function nearCrack(g,f,u,limit){
  const {idx,xyz:p,neighbors}=g;
  for(let i=0;i<3;i++)if(neighbors[f*3+i]===-1){
    const a=idx[f*3+i],b=idx[f*3+next(i)],len=edgeLength(g,a,b);
    for(let j=0;j<3;j++)if(neighbors[u*3+j]===-1){
      const c=idx[u*3+j],d=idx[u*3+next(j)];
      if(a===c||a===d||b===c||b===d)continue;
      const len2=edgeLength(g,c,d);
      if(!len||!len2)continue;
      let perp=0,parallel=0,alignment=0;
      for(let k=0;k<3;k++){
        const axis=(p[3*b+k]-p[3*a+k])/len,other=(p[3*d+k]-p[3*c+k])/len2;
        const delta=(p[3*d+k]+p[3*c+k]-p[3*b+k]-p[3*a+k])/2;
        alignment+=axis*other;parallel+=axis*delta;perp+=delta*delta;
      }
      const width=Math.sqrt(Math.max(0,perp-parallel*parallel));
      if(alignment<-.96&&Math.abs(parallel)<Math.min(len,len2)*.55&&width>0&&width<Math.min(limit,.16*Math.min(len,len2)))return true;
    }
  }
  return false;
}
// A smooth circular rim is positive evidence for a designed opening. Irregular
// contours remain undecided. Even a perfectly regular hole is never auto-filled.
function regularRims(g,subset,record){
  const done=new Uint8Array(g.idx.length),scope=subset?new Set(subset):null;
  const count=subset?subset.length:g.faces;
  let visits=0;
  for(let it=0;it<count;it++)for(let e=0;e<3;e++){
    const seed=3*(subset?subset[it]:it)+e;
    if(done[seed]||g.neighbors[seed]!==-1)continue;
    const ring=[];let edge=seed,closed=false;
    while(edge>=0&&!done[edge]){
      if(++visits>1500000)return false;
      done[edge]=1;ring.push(edge);
      if(ring.length>4096)break;
      const f=Math.floor(edge/3),v=g.idx[3*f+next(edge%3)];
      let out=-1,ins=0,outs=0;
      for(let j=g.offsets[v];j<g.offsets[v+1];j++){
        if(++visits>1500000)return false;
        const t=g.inc[j];
        for(let l=0;l<3;l++){
          if(g.neighbors[3*t+l]!==-1)continue;
          if(g.idx[3*t+l]===v){out=3*t+l;outs++;}
          if(g.idx[3*t+next(l)]===v)ins++;
        }
      }
      edge=ins===1&&outs===1?out:-1;
      if(edge===seed){closed=true;break;}
    }
    if(!closed||ring.length<8)continue;
    const points=ring.map(i=>{
      const v=3*g.idx[i];return [g.xyz[v],g.xyz[v+1],g.xyz[v+2]];
    });
    const mid=[0,0,0],area=[0,0,0];let perimeter=0;
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],w=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      perimeter+=w;for(let k=0;k<3;k++)mid[k]+=w*(a[k]+b[k])/2;
    }
    if(!perimeter)continue;
    for(let k=0;k<3;k++)mid[k]/=perimeter;
    let rmin=Infinity,rmax=0;
    for(let i=0;i<points.length;i++){
      const a=points[i].map((x,k)=>x-mid[k]),b=points[(i+1)%points.length].map((x,k)=>x-mid[k]);
      const r=Math.hypot(...a);rmin=Math.min(rmin,r);rmax=Math.max(rmax,r);
      area[0]+=a[1]*b[2]-a[2]*b[1];area[1]+=a[2]*b[0]-a[0]*b[2];area[2]+=a[0]*b[1]-a[1]*b[0];
    }
    const magnitude=Math.hypot(...area);
    if(!rmax||rmin<.9*rmax||2*Math.PI*magnitude/perimeter**2<.92)continue;
    if(points.some(p=>Math.abs(p.reduce((sum,x,k)=>sum+(x-mid[k])*area[k],0))>rmax*.045*magnitude))continue;
    const found=new Set(ring.map(i=>Math.floor(i/3)));
    for(const f of found)if(!scope||scope.has(f))record('regular',f);
  }
  return true;
}
// Count edge-connected sets of marked faces. Keep the envelopes of up to
// 32 regions per class; the class-wide envelope and count always include all.
function regions(g,marks,subset,kinds){
  let queue=new Uint32Array(512);
  for(const rec of kinds){rec.regions=0;rec.regionBounds=[];}
  const bound=Array(6),size=subset?subset.length:g.faces;
  for(let i=0;i<size;i++){
    const seed=subset?subset[i]:i;
    while(marks[seed]){
      const bit=marks[seed]&-marks[seed],rec=kinds[31-Math.clz32(bit)];
      const keep=rec.regions++<32;let bounds=null,n=1;
      queue[0]=seed;marks[seed]&=~bit;
      for(let j=0;j<n;j++){
        const f=queue[j];
        if(keep){
          Spatial.faceBox(g,f,bound);
          if(!bounds)bounds=bound.slice();
          else for(let k=0;k<3;k++){
            bounds[k]=Math.min(bounds[k],bound[k]);bounds[k+3]=Math.max(bounds[k+3],bound[k+3]);
          }
        }
        for(let e=0;e<3;e++){
          const u=g.neighbors[3*f+e];
          if(u<0||!(marks[u]&bit))continue;
          marks[u]&=~bit;
          if(queue.length===n){const bigger=new Uint32Array(n*2);bigger.set(queue);queue=bigger;}
          queue[n++]=u;
        }
      }
      if(keep)rec.regionBounds.push({count:n,bounds});
    }
  }
}
function analyze(g,faces,options={},progress=()=>{}){
  const sens=options.sensitivity??.5;
  if(!Number.isFinite(sens)||sens<0||sens>1)throw Error('Ungültige Erkennungsgrenze.');
  if(options.wallLimit!=null&&(!Number.isFinite(options.wallLimit)||options.wallLimit<=0))throw Error('Ungültige Wandstärkengrenze.');
  const subset=faces?Uint32Array.from(checkedIDs(g,faces)).sort():null;
  const size=subset?subset.length:g.faces;
  const kinds=labels.map(([key,label,color])=>({key,label,color,count:0,faces:[],bounds:null}));
  const kindsByKey=Object.fromEntries(kinds.map(k=>[k.key,k]));
  const q=Array(6),warnings=[],marks=new Uint16Array(g.faces),fans=new Uint8Array(g.vertices);
  const bits=Object.fromEntries(kinds.map((k,i)=>[k.key,1<<i]));
  const record=(key,f)=>{
    const rec=kindsByKey[key];
    const bit=bits[key];if(marks[f]&bit)return;marks[f]|=bit;
    rec.count++;
    if(rec.faces.length<MAX_MARKERS)rec.faces.push(f);
    Spatial.faceBox(g,f,q);
    if(!rec.bounds){rec.bounds=q.slice();return;}
    for(let j=0;j<3;j++){
      rec.bounds[j]=Math.min(rec.bounds[j],q[j]);rec.bounds[j+3]=Math.max(rec.bounds[j+3],q[j+3]);
    }
  };
  const bendCache=subset?new Map():new Float32Array(g.faces);
  if(!subset)for(let f=0;f<g.faces;f++){
    bendCache[f]=bending(g,f);
    if(f%65536===0)progress(.2*f/g.faces,'Lokale Krümmung');
  }
  function curvature(f){
    if(!subset)return bendCache[f];
    if(!bendCache.has(f))bendCache.set(f,bending(g,f));
    return bendCache.get(f);
  }
  const shapeThreshold=.12-.09*sens, spatialStride=Math.max(1,Math.ceil(size/8000)),budget={left:3000000};
  let spatialExamined=0;
  for(let it=0;it<size;it++){
    const f=subset?subset[it]:it, i=3*f,area=g.areas[f];
    let border=false,nonManifold=!area,orientation=false,sizeJump=false,pos=0,neg=0,sum=0,n=0,perimeter2=0,longest=0;
    for(let e=0;e<3;e++){
      const len=edgeLength(g,g.idx[i+e],g.idx[i+next(e)]),u=g.neighbors[i+e];
      perimeter2+=len*len;longest=Math.max(longest,len);
      if(u===-1)border=true;
      if(u===-2)nonManifold=true;
      if(u===-3)orientation=true;
      if(u<0)continue;
      const val=curvature(u);sum+=val;n++;
      if(val>shapeThreshold)pos++;
      if(val< -shapeThreshold)neg++;
      if(area&&g.areas[u]&&Math.max(area/g.areas[u],g.areas[u]/area)>10-5*sens)sizeJump=true;
    }
    if(border)record('open',f);
    if(nonManifold)record('nonmanifold',f);
    if(pinched(g,g.idx[i],fans)||pinched(g,g.idx[i+1],fans)||pinched(g,g.idx[i+2],fans))record('pinch',f);
    if(orientation)record('orientation',f);
    if(area&&4*Math.sqrt(3)*area/perimeter2<.06+.12*sens)record('sliver',f);
    if(sizeJump)record('irregular',f);
    const val=curvature(f),diff=n?val-sum/n:0;
    if(val>shapeThreshold&&diff>shapeThreshold*.14)record('crater',f);
    if(val< -shapeThreshold&&diff< -shapeThreshold*.14)record('bump',f);
    if((val>shapeThreshold&&neg)||(val< -shapeThreshold&&pos)||(pos&&neg))record('porous',f);
    if(it%spatialStride===0&&budget.left>0&&area){
      // Conservative distance-to-opposed-face cue. Open shells and the nearest
      // external shell can also yield a hit, so it is only a diagnostic marker.
      const limits=options.wallLimit??Math.sqrt(area)*(.7+.6*sens),gap=.16*longest;
      const bounds=Spatial.faceBox(g,f),a=Spatial.points(g,f),origin=center(g,f),normal=g.normals.subarray(i,i+3);
      const dir=[-normal[0],-normal[1],-normal[2]],search=bounds.slice(),tol=longest*1e-8;
      for(let k=0;k<3;k++){
        search[k]=Math.min(search[k]-(border?gap:0),origin[k]+dir[k]*limits);
        search[k+3]=Math.max(search[k+3]+(border?gap:0),origin[k]+dir[k]*limits);
      }
      let hit=false,crack=false,dist=Infinity,wallOpposed=false;
      const complete=Spatial.queryGroup(g,search,u=>{
        if(u===f||!g.areas[u])return;
        const ub=Spatial.faceBox(g,u),share=sharedCorners(g,f,u);
        if(!hit&&ub[0]<=bounds[3]&&ub[3]>=bounds[0]&&ub[1]<=bounds[4]&&ub[4]>=bounds[1]&&ub[2]<=bounds[5]&&ub[5]>=bounds[2]){
          hit=Spatial.intersects(a,Spatial.points(g,u),share>=2);
        }
        if(!share){
          const d=Spatial.rayTriangle(origin,dir,Spatial.points(g,u));
          if(d>tol&&d<=limits&&d<dist){dist=d;wallOpposed=dotNormal(g,f,u)<-.6;}
        }
        if(border&&!crack)crack=nearCrack(g,f,u,gap);
      },budget);
      if(hit)record('intersection',f);
      if(crack)record('crack',f);
      if(complete){
        spatialExamined++;if(wallOpposed)record('wall',f);
      }
    }
    if(it%16384===0)progress(.2+.8*it/Math.max(1,size),'Schadenshinweise');
  }
  if(!regularRims(g,subset,record))warnings.push('Prüflimit für regelmäßige Randkonturen erreicht.');
  if(spatialExamined<size)warnings.push('Räumliche Detailprüfung für '+spatialExamined+' von '+size+' Dreiecken abgeschlossen (Stichprobe, Nullflächen oder Arbeitslimit).');
  warnings.push('Offene Konturen können konstruiert sein. Krümmungs- und Dickenhinweise benötigen eine Sichtprüfung. Kontakte zwischen Objektgruppen sind nicht enthalten.');
  regions(g,marks,subset,kinds);
  for(const rec of kinds){rec.faces=Uint32Array.from(rec.faces).sort();}
  if(kinds.some(k=>k.count>k.faces.length))warnings.push('Markierungen auf '+MAX_MARKERS+' Dreiecke pro Art begrenzt. Anzahl und Ausdehnung umfassen alle erkannten Treffer.');
  progress(1,'Analyse abgeschlossen');
  return {kinds,examined:size,spatialExamined,warnings};
}
const api={build,select,lasso,tubeStrip,zones,analyze};
root.SurfaceAnalysis214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
