/* One-sided crater reconstruction with an unchanged indexed seam. */
(function(root){
'use strict';
const S=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const R=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const sub=(a,b)=>a.map((v,k)=>v-b[k]), add=(a,b)=>a.map((v,k)=>v+b[k]), mul=(a,r)=>a.map(v=>v*r);
const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0), len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pts=(g,v)=>Array.from(g.xyz.subarray(3*v,3*v+3)), ids=(g,f)=>Array.from(g.idx.subarray(3*f,3*f+3));
const fn=(g,f)=>Array.from(g.normals.subarray(3*f,3*f+3));
const orient=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const basis=(x,y)=>[1,x,y,x*x,x*y,y*y];
const quantile=(a,t)=>a.length?a.slice().sort((x,y)=>x-y)[Math.floor(t*(a.length-1))]:Infinity;
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
function solve(rows,values,weights){
 const m=Array.from({length:6},()=>new Float64Array(7));
 for(let k=0;k<rows.length;k++)for(let i=0;i<6;i++){
  const w=(weights?.[k]??1)*rows[k][i];for(let j=0;j<6;j++)m[i][j]+=w*rows[k][j];m[i][6]+=w*values[k];
 }
 for(let i=0;i<6;i++){
  let p=i;for(let j=i+1;j<6;j++)if(Math.abs(m[j][i])>Math.abs(m[p][i]))p=j;
  if(Math.abs(m[p][i])<1e-8*rows.length)return null;[m[p],m[i]]=[m[i],m[p]];
  const d=m[i][i];for(let k=i;k<=6;k++)m[i][k]/=d;
  for(let j=0;j<6;j++)if(i!==j){const w=m[j][i];for(let k=i;k<=6;k++)m[j][k]-=w*m[i][k];}
 }
 return m.map(r=>r[6]);
}
function fitQuadratic(samples){
 const rows=samples.map(p=>basis(p[0],p[1])),values=samples.map(p=>p[2]);let c,weights;
 for(let pass=0;pass<4;pass++){
  c=solve(rows,values,weights);if(!c)return null;
  const e=values.map((z,i)=>z-dot(rows[i],c)),mad=quantile(e.map(Math.abs),.5);
  weights=e.map(v=>1/(1+(v/Math.max(.003,2.7*mad))**2));
 }
 return c;
}
// A wide bulge in the shoulder can bias both alternating-sector fits.
 // Refit with one whole quadrant missing and compare independent estimates
 // throughout the working area, including directions away from the seed.
function stableShoulders(samples,c,noise){
 const probes=[[0,0],[.34,0],[-.34,0],[0,.34],[0,-.34]];
 const tolerance=Math.max(.035,1.8*noise);
 for(let quadrant=0;quadrant<4;quadrant++){
  const train=samples.filter(s=>(s.sector>>2)!==quadrant);
  if(train.length<12)return false;
  const model=fitQuadratic(train.map(s=>s.p));if(!model)return false;
  for(const [x,y] of probes){
   const b=basis(x,y);if(Math.abs(dot(c,b)-dot(model,b))>tolerance)return false;
  }
 }
 return true;
}
function chartAt(g,seed,radius,ctx){
 const o=ctx.point(seed),queue=[],seen=new Set(),faces=[];
 for(let i=g.offsets[seed];i<g.offsets[seed+1];i++){queue.push(g.inc[i]);seen.add(g.inc[i]);}
 let normal=[0,0,0];
 for(let i=0;i<queue.length;i++){
  if(queue.length>1500||--ctx.work<0)return null;
  const f=queue[i],ii=ids(g,f),p=ii.map(ctx.point),dist=p.map(q=>len(sub(q,o)));
  if(Math.min(...dist)>1.3*radius)continue;
  faces.push(f);const n=fn(g,f);let weight=g.areas[f];
  if(ctx.weightCenter)weight*=Math.max(.1,1.4-(dist[0]+dist[1]+dist[2])/(3*radius));
  normal=add(normal,mul(n,weight));
  for(let k=0;k<3;k++){
   const nc=g.neighbors[3*f+k];if(nc<0||seen.has(nc)||Math.min(dist[k],dist[(k+1)%3])>1.3*radius)continue;
   if(dot(n,fn(g,nc))<.2)continue;
   if(ctx.locked.has(ii[k])&&ctx.locked.has(ii[(k+1)%3]))continue;
   seen.add(nc);queue.push(nc);
  }
 }
 if(faces.length<18)return null;
 const n=unit(normal),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),v=cross(n,u),coords=new Map();
 function p2(i){if(!coords.has(i)){const d=mul(sub(ctx.point(i),o),1/radius);coords.set(i,[dot(d,u),dot(d,v),dot(d,n)]);}return coords.get(i);}
 const triangles=faces.map(f=>{const p=ids(g,f).map(p2);return {p,det:orient(...p),f,box:[Math.min(...p.map(a=>a[0])),Math.min(...p.map(a=>a[1])),Math.max(...p.map(a=>a[0])),Math.max(...p.map(a=>a[1]))]};});
 function sample(x,y){
  let hit=null;const at=[x,y];
  for(const tri of triangles){
   if(--ctx.probes<0)return null;
   const {box,det,p,f}=tri;
   if(x<box[0]||y<box[1]||x>box[2]||y>box[3]||Math.abs(det)<1e-10)continue;
   const a=orient(p[1],p[2],at)/det,b=orient(p[2],p[0],at)/det,c=1-a-b;
   if(Math.min(a,b,c)<-1e-7)continue;
   const z=a*p[0][2]+b*p[1][2]+c*p[2][2];
   if(det<=0||hit&&Math.abs(z-hit[2])>1e-6)return null;
   hit=[x,y,z,f];
  }
  return hit;
 }
 return {o,n,u,v,radius,faces,p2,sample,world:(x,y,z)=>add(o,mul(add(add(mul(u,x),mul(v,y)),mul(n,z)),radius))};
}
// A cone's generators retain a consistent slope from the tip through
// independent inner and outer shoulder samples. A machined conical recess
// should not turn into a rounded floor merely because a quadratic fits it.
function conicalTip(chart){
 let agree=0,slopes=[];
 for(let i=0;i<12;i++){
  const a=(i+.17)*Math.PI/6,x=Math.cos(a),y=Math.sin(a);
  const p=chart.sample(.35*x,.35*y),q=chart.sample(.68*x,.68*y),r=chart.sample(x,y);
  if(!p||!q||!r)continue;
  const inner=p[2]/.35,mid=(q[2]-p[2])/.33,outer=(r[2]-q[2])/.32;
  if(inner>.06&&Math.max(Math.abs(inner-mid),Math.abs(mid-outer))<.035+.15*inner){agree++;slopes.push(inner);}
 }
 return agree>=10 && quantile(slopes,.9)-quantile(slopes,.1)<.25*quantile(slopes,.5)+.055;
}
function reference(g,chart,ctx,offset=.21){
 const obs=[];
 for(let k=0;k<16;k++)for(let ring=0;ring<3;ring++){
  const a=(k+offset)*2*Math.PI/16,r=[.62,.86,1.10][ring],p=chart.sample(r*Math.cos(a),r*Math.sin(a));
  if(p&&dot(fn(g,p[3]),chart.n)>.34)obs.push({p,k,ring});
 }
 const models=[],errors=[];
 for(let parity=0;parity<2;parity++){
  const train=obs.filter(s=>s.k%2===parity&&s.ring!==1),src=new Set(train.map(s=>s.p[3]));
  if(new Set(train.map(s=>s.k)).size<7||src.size<8)return null;
  const c=fitQuadratic(train.map(s=>s.p));if(!c||Math.hypot(c[1],c[2])>.85)return null;
  const eig=Math.hypot(c[3]-c[5],c[4]);
  if(Math.abs(c[3]+c[5])+eig>1.55)return null;
  const held=obs.filter(s=>!src.has(s.p[3])),cover=new Set(),e=[];
  for(const s of held){
   const [x,y,z,f]=s.p,d=Math.abs(dot(c,basis(x,y))-z);e.push(d);
   const dx=c[1]+2*c[3]*x+c[4]*y,dy=c[2]+c[4]*x+2*c[5]*y;
   const expected=unit(sub(sub(chart.n,mul(chart.u,dx)),mul(chart.v,dy)));
   if(d<.047&&dot(expected,fn(g,f))>.82)cover.add(s.k);
  }
  if(new Set(held.map(s=>s.p[3])).size<8||cover.size<7||[0,4,8,12].some(k=>![0,1,2,3].some(j=>cover.has(k+j))))return null;
  const error=quantile(e,.65);if(!(error<.043))return null;
  errors.push(error);models.push(c);
 }
 const c=models[0].map((x,i)=>(x+models[1][i])*.5),error=Math.max(...errors,.004,Math.abs(models[0][0]-models[1][0]));
 if(c[0]<=2.0*error||c[0]<=.018||!stableShoulders(obs.map(s=>({p:s.p,sector:s.k})),c,error))return null;
 if(conicalTip(chart)){
  for(const f of chart.faces)for(const v of ids(g,f)){
   const q=chart.p2(v);if(Math.hypot(q[0],q[1])<=1)ctx.locked.add(v);
  }
  return null;
 }
 return {at:(x,y)=>dot(c,basis(x,y)),c,error,models};
}
function boundaryDisk(g,faces){
 const links=new Map(),vertices=new Set();
 for(const f of faces){const tri=ids(g,f);for(let k=0;k<3;k++){
  const a=tri[k];vertices.add(a);if(faces.has(g.neighbors[3*f+k]))continue;
  if(links.has(a))return null;links.set(a,tri[(k+1)%3]);
 }}
 if(links.size<3||links.size>140||2*vertices.size!==faces.size+links.size+2)return null;
 const first=links.keys().next().value,ring=[],used=new Set();let v=first;
 while(links.has(v)&&!used.has(v)){ring.push(v);used.add(v);v=links.get(v);}
 return v===first&&used.size===links.size?{ring,vertices}:null;
}
function sourceDisk(g,seed,chart,ref,ctx){
 const set=new Set(),deeper=new Set(),fill=[];
 const accept=f=>{
  if(!ctx.allowed.has(f)||ctx.used.has(f)||!g.areas[f])return false;
  const verts=ids(g,f),points=verts.map(chart.p2);
  return points.every(p=>Math.hypot(p[0],p[1])<.87) && verts.every(v=>!ctx.locked.has(v));
 };
 // Affected original faces form a complete connected disk. Never use an
 // unmarked piece, an inner hole boundary, or the fixed outer band as a cap.
 for(let j=g.offsets[seed];j<g.offsets[seed+1];j++){
  const f=g.inc[j];if(!accept(f))return null;set.add(f);fill.push(f);
 }
 for(let i=0;i<fill.length;i++){
  const f=fill[i];for(let k=0;k<3;k++){
   const w=g.neighbors[3*f+k];if(w<0)return null;
   if(set.has(w)||!accept(w))continue;
   const p=ids(g,w).map(chart.p2);if(!p.some(q=>ref.at(q[0],q[1])-q[2]>.5*ref.error))continue;
   set.add(w);fill.push(w);
  }
 }
 if(set.size>260)return null;
 const disk=boundaryDisk(g,set);if(!disk)return null;
 const rim=new Set(disk.ring);if(rim.has(seed))return null;
 for(const v of disk.vertices)if(!rim.has(v)){
  if(ctx.fixed.has(v))return null;
  const p=chart.p2(v),d=ref.at(p[0],p[1])-p[2];if(d>ref.error*1.5)deeper.add(v);
 }
 if(!deeper.size)return null;
 // The entire seam must bound a simple disk viewed from its healthy side.
 const uv=disk.ring.map(chart.p2);
 for(let i=0;i<uv.length;i++)for(let j=i+1;j<uv.length;j++){
  if(j===i+1||!i&&j===uv.length-1)continue;
  const a=uv[i],b=uv[(i+1)%uv.length],c=uv[j],d=uv[(j+1)%uv.length];
  if(orient(a,b,c)*orient(a,b,d)<=0 && orient(c,d,a)*orient(c,d,b)<=0)return null;
 }
 return {...disk,set,uv,rim,deeper};
}
// Triangulate a simple concave rim in its tangent chart. Insert the source
// footprint samples, then flip internal edges toward an isotropic layout.
// Every exterior edge is a constraint shared with its original neighbor.
function concaveMesh(chart,ref,disk,ctx,addVertex){
 const {uv,ring}=disk,n=ring.length,xy=uv.slice(),active=ring.map((_,i)=>i),out=[];
 for(let k=0;k<n;k++)addVertex(uv[k],ring[k],ctx.point(ring[k]));
 function inside(p,a,b,c,margin){return orient(a,b,p)>=margin&&orient(b,c,p)>=margin&&orient(c,a,p)>=margin;}
 while(active.length>3){
  let best=-1,score=0;
  for(let i=0;i<active.length;i++){
   const a=active[(i+active.length-1)%active.length],b=active[i],c=active[(i+1)%active.length],area=orient(xy[a],xy[b],xy[c]);
   if(area<1e-8||active.some(v=>v!==a&&v!==b&&v!==c&&inside(xy[v],xy[a],xy[b],xy[c],-1e-9)))continue;
   const q=area/(Math.hypot(xy[a][0]-xy[c][0],xy[a][1]-xy[c][1])**2+1e-12);
   if(q>score){best=i;score=q;}
  }
  if(best<0)return null;
  out.push([active[(best+active.length-1)%active.length],active[best],active[(best+1)%active.length]]);active.splice(best,1);
 }
 if(orient(...active.map(i=>xy[i]))<1e-8)return null;out.push(active);
 function correction(x,y){
  let d=Infinity,weighted=0,sum=0;
  for(let i=0;i<n;i++){
   const a=uv[i],b=uv[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;
   const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(l||1)));
   const px=a[0]+t*dx,py=a[1]+t*dy,ds=(px-x)**2+(py-y)**2,w=Math.sqrt(l)/(ds+.0001)**1.5;
   d=Math.min(d,ds);weighted+=w*(a[2]+t*(b[2]-a[2])-ref.at(px,py));sum+=w;
  }
  return smooth(1-Math.sqrt(d)/.21)*weighted/sum;
 }
 function insert(p){
  const i=out.findIndex(t=>inside(p,...t.map(k=>xy[k]),1e-8));if(i<0)return false;
  const [a,b,c]=out[i],v=xy.length;xy.push(p);
  addVertex([p[0],p[1],ref.at(p[0],p[1])+correction(p[0],p[1])],-1);
  out[i]=[a,b,v];out.push([b,c,v],[c,a,v]);return true;
 }
 if(disk.folded){
  // The footprint of a folded wall is not a suitable target sampling
  // density. Match the median healthy seam edge in a triangular lattice.
  const sides=uv.map((p,i)=>Math.hypot(p[0]-uv[(i+1)%n][0],p[1]-uv[(i+1)%n][1]));
  const step=Math.max(.072,Math.min(.18,quantile(sides,.5)*.62)),rowHeight=step*Math.sqrt(3)/2;
  for(let row=0;row*rowHeight<2;row++)for(let col=0;col*step<2;col++){
   const p=[-1+(col+.19+.5*(row%2))*step,-1+(row+.27)*rowHeight];
   if(uv.some((a,i)=>{
    const b=uv[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)<.34*step;
   }))continue;
   insert(p);
  }
 }else{
  const inner=[...disk.vertices].filter(v=>!disk.rim.has(v)).map(chart.p2).sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1]);
  for(const p of inner){if(xy.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.025))continue;insert(p);}
 }
 if(xy.length===n)return null;
 for(let pass=0;pass<8;pass++){
  const sides=new Map(),used=new Set();let flipped=0;
  for(let j=0;j<out.length;j++)for(let k=0;k<3;k++){
   const [a,b,c]=[out[j][k],out[j][(k+1)%3],out[j][(k+2)%3]],key=a<b?a+'/'+b:b+'/'+a,prev=sides.get(key);
   if(!prev){sides.set(key,{j,c});continue;}
   if(used.has(j)||used.has(prev.j))continue;
   const d=prev.c;
   const q=(a,b,c)=>orient(xy[a],xy[b],xy[c])/(Math.max(...[[a,b],[b,c],[c,a]].map(([i,j])=>(xy[i][0]-xy[j][0])**2+(xy[i][1]-xy[j][1])**2))||1);
   if(Math.min(q(c,d,b),q(d,c,a))<=Math.min(q(a,b,c),q(b,a,d))+.002)continue;
   out[j]=[c,d,b];out[prev.j]=[d,c,a];used.add(j);used.add(prev.j);flipped++;
  }
  if(!flipped)break;
 }
 return out;
}
// On an inclined lip a straight chord from the seam to the new lattice
// can stand proud of the source even if the fitted centre is correct.
// Place the first interior sample back on the measured shoulder. Only
// move a sample with one unambiguous original rim edge.
function followLip(chart,disk,ctx,children,keys,verts,local,highest){
 const patches=new Map(),edges=new Map();
 for(const f of disk.set){
  const t=ids(ctx.g,f);
  for(let j=0;j<3;j++){
   const h=ctx.g.neighbors[3*f+j];
   if(!disk.set.has(h))edges.set(t[j],{f,h,b:t[(j+1)%3],opposite:t[(j+2)%3]});
  }
 }
 for(const t of children)for(let k=0;k<3;k++){
  const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3];
  if(keys[a]<0||keys[b]<0||keys[c]>=0)continue;
  const e=edges.get(keys[a]);
  if(!e||e.b!==keys[b])continue;
  patches.set(c,patches.has(c)?null:{a,b,f:e.f,h:e.h,opposite:e.opposite});
 }
 for(const [c,edge] of patches){
  if(!edge)continue;
  const {a,b,f,h,opposite}=edge,n=fn(ctx.g,f),slope=dot(n,chart.n);
  if(slope<.5||slope>.8||disk.rim.has(opposite))continue;
  const steep=dot(n,fn(ctx.g,h))<.5;
  const mid=mul(add(local(verts[a]),local(verts[b])),.5);
  const blend=(p,q,t)=>add(mul(p,1-t),mul(q,t));
  const anchor=blend(mid,chart.p2(opposite),steep?2/3:.5);
  const [x,y]=blend(local(verts[c]),anchor,steep?2/3:1);
  const top=highest(x,y);
  if(!top||top.parent!==f)continue;
  // Keep the new triangle just clear of its old counterpart. All mesh,
  // volume and contact checks below run on these Float32 coordinates.
  verts[c]=chart.world(x,y,top.z+.0005*(1-disk.riseReserve)).map(Math.fround);
 }
}
function triangulate(chart,ref,disk,ctx,opts){
 const {uv,ring,set}=disk,n=uv.length,tracks=[],verts=[],keys=[],children=[],parents=[];
 const start=Math.atan2(uv[0][1],uv[0][0]),turn=2*Math.PI;
 const angle=p=>(Math.atan2(p[1],p[0])-start+turn)%turn;
 const angles=uv.map(angle);angles[0]=0;
 const star=uv.every((p,i)=>orient(p,uv[(i+1)%n],[0,0])>1e-7)&&angles.every((a,i)=>!i||a>angles[i-1]);
 const addVertex=(q,key,p)=>{verts.push(p||chart.world(...q).map(Math.fround));keys.push(key);return verts.length-1;};
 function rimAt(t){
  let i=0;while(i+1<n&&angles[i+1]<t)i++;
  const a=uv[i],b=uv[(i+1)%n],dir=[Math.cos(t+start),Math.sin(t+start)],delta=sub(b,a);
  const den=dir[0]*delta[1]-dir[1]*delta[0];if(Math.abs(den)<1e-8)return null;
  const f=(a[0]*dir[1]-a[1]*dir[0])/den;return add(a,mul(delta,f));
 }
 // Interpolate an observed rim residual only in its transition collar; in
 // the central portion new vertices lie directly on the fitted healthy shape.
 function vertexAt(t,ratio){
  const at=rimAt(t);if(!at)return -1;
  const x=at[0]*ratio,y=at[1]*ratio,z=ref.at(x,y)+smooth((ratio-.38)/.62)*(at[2]-ref.at(at[0],at[1]));
  return addVertex([x,y,z],-1);
 }
 if(!star||disk.folded){
  const tiles=concaveMesh(chart,ref,disk,ctx,addVertex);if(!tiles)return null;children.push(...tiles);
 }else{
 const layers=Math.min(14,Math.max(2,Math.ceil(set.size/n)));
 tracks.push([{i:addVertex([0,0,ref.at(0,0)],-1),t:0}]);
 for(let l=1;l<layers;l++){
  const ratio=l/layers,count=Math.max(4,Math.round(n*ratio)),row=[];
  for(let k=0;k<count;k++){const t=k*turn/count,i=vertexAt(t,ratio);if(i<0)return null;row.push({i,t});}
  tracks.push(row);
 }
 tracks.push(ring.map((v,k)=>({i:addVertex(uv[k],v,ctx.point(v)),t:angles[k]})));
 for(let l=1;l<tracks.length;l++){
  const a=tracks[l-1],b=tracks[l];
  if(a.length===1){for(let j=0;j<b.length;j++)children.push([a[0].i,b[j].i,b[(j+1)%b.length].i]);continue;}
  let i=0,j=0;
  while(i<a.length||j<b.length){
   const av=a[i%a.length].i,bv=b[j%b.length].i;
   const aa=i+1===a.length?turn:a[(i+1)%a.length].t,bb=j+1===b.length?turn:b[(j+1)%b.length].t;
   if(j===b.length || i<a.length&&aa<=bb){children.push([av,bv,a[(i+1)%a.length].i]);i++;}
   else{children.push([av,bv,b[(j+1)%b.length].i]);j++;}
  }
 }
 }
 const local=v=>{const d=mul(sub(v,chart.o),1/chart.radius);return [dot(d,chart.u),dot(d,chart.v),dot(d,chart.n)];};
 if(disk.folded){
  // Relax interior tangent coordinates on a fixed straight-line embedding.
  // The fixed rim carries the observed residual. A screened discrete
  // harmonic extension avoids a spoke-like kink where rim heights differ.
  const xy=verts.map(local),neighbors=verts.map(()=>new Set()),incident=verts.map(()=>[]);
  for(const t of children)for(let k=0;k<3;k++){
   neighbors[t[k]].add(t[(k+1)%3]);neighbors[t[k]].add(t[(k+2)%3]);incident[t[k]].push(t);
  }
  for(let pass=0;pass<5;pass++)for(let i=0;i<xy.length;i++)if(keys[i]<0){
   const old=xy[i],nb=[...neighbors[i]],cx=nb.reduce((sum,j)=>sum+xy[j][0],0)/nb.length,cy=nb.reduce((sum,j)=>sum+xy[j][1],0)/nb.length;
   xy[i]=[.45*old[0]+.55*cx,.45*old[1]+.55*cy,old[2]];
   if(incident[i].some(t=>orient(...t.map(j=>xy[j]))<1e-8))xy[i]=old;
  }
  const weights=xy.map((p,i)=>[...neighbors[i]].map(j=>[j,1/Math.max(.00005,(xy[j][0]-p[0])**2+(xy[j][1]-p[1])**2)]));
  const residual=xy.map(p=>p[2]-ref.at(p[0],p[1])),slope=verts.map(()=>[0,0]),exterior=new Map();
  for(const f of disk.set)for(let k=0;k<3;k++){
   const h=ctx.g.neighbors[3*f+k];if(!disk.set.has(h))exterior.set(ctx.g.idx[3*f+k],h);
  }
  for(const t of children)for(let k=0;k<3;k++){
   const a=t[k],b=t[(k+1)%3],c=t[(k+2)%3],h=exterior.get(keys[a]);
   if(keys[a]<0||keys[b]<0||keys[c]>=0||h===undefined)continue;
   const n=fn(ctx.g,h),nz=dot(n,chart.n);if(nz<.38)continue;
   const [x,y]=xy[c],dx=x-xy[a][0],dy=y-xy[a][1];
   const expected=xy[a][2]-(dx*dot(n,chart.u)+dy*dot(n,chart.v))/nz-ref.at(x,y);
   if(Math.abs(expected)>Math.max(.08,4*ref.error))continue;
   const w=2/(dx*dx+dy*dy+.0001);slope[c][0]+=w*expected;slope[c][1]+=w;
  }
  for(let pass=0;pass<48;pass++)for(let i=0;i<xy.length;i++)if(keys[i]<0){
   let [sum,w]=slope[i];for(const [j,weight] of weights[i]){sum+=weight*residual[j];w+=weight;}
   residual[i]=sum/(w+50);
  }
  // Retain upward peaks of the physical input when two valid shoulder
  // fits interpolate slightly below an intact sample. Project a bounded
  // correction into the same local triangles, preserving all rim anchors.
  const lower=[],correction=new Float64Array(xy.length);
  for(const f of disk.set){
   const t=ids(ctx.g,f).map(chart.p2),center=mul(t.reduce(add,[0,0,0]),1/3);
   for(const p of [center,...t]){
    for(const face of children){
     if(--ctx.audit<0)return null;
     const [a,b,c]=face.map(i=>xy[i]),det=orient(a,b,c);
     if(det<=0)continue;
     const w0=orient(b,c,p)/det,w1=orient(c,a,p)/det,w2=1-w0-w1;
     if(Math.min(w0,w1,w2)<-1e-6)continue;
     const w=[w0,w1,w2],base=face.reduce((z,i,j)=>z+w[j]*(ref.at(xy[i][0],xy[i][1])+residual[i]),0);
     if(p[2]>base+.002)lower.push({face,w,d:p[2]-base-.002});
     break;
    }
   }
  }
  for(let pass=0;pass<8;pass++)for(const {face,w,d} of lower){
   const gap=d-face.reduce((s,i,k)=>s+w[k]*correction[i],0);
   if(gap<=0)continue;
   const n=face.reduce((s,i,k)=>s+(keys[i]<0?w[k]*w[k]:0),0);
   if(n<.02)continue;
   for(let k=0;k<3;k++)if(keys[face[k]]<0){
    const i=face[k];correction[i]=Math.min(2.5*ref.error,correction[i]+gap*w[k]/n);
   }
  }
  // Extend an accepted membrane without excavating its already fitted
  // surface. Compare overlapping triangles in their common physical chart.
  if(disk.prior){
   const prior=disk.prior.verts.map(local),faces=disk.prior.children.map(t=>t.map(i=>prior[i]));
   const constraints=[];
   function weights(t,p){
    const den=orient(...t);if(den<1e-10)return null;
    const a=orient(t[1],t[2],p)/den,b=orient(t[2],t[0],p)/den,c=1-a-b;
    return Math.min(a,b,c)>=-1e-6?[a,b,c]:null;
   }
   function retain(face,w,previous){
    const z=face.reduce((s,i,k)=>s+w[k]*(ref.at(xy[i][0],xy[i][1])+residual[i]),0);
    if(previous>z+.002)constraints.push({face,w,d:previous-z-.002});
   }
   for(const p of prior.concat(faces.map(t=>mul(t.reduce(add,[0,0,0]),1/3)))){
    for(const face of children){
     if(--ctx.audit<0)return null;
     const w=weights(face.map(i=>xy[i]),p);if(w){retain(face,w,p[2]);break;}
    }
   }
   for(const face of children)for(const w of [[1/3,1/3,1/3],[1,0,0],[0,1,0],[0,0,1]]){
    const p=face.reduce((s,i,k)=>add(s,mul(xy[i],w[k])),[0,0,0]);
    for(const old of faces){
     if(--ctx.audit<0)return null;
     const v=weights(old,p);if(v){retain(face,w,old.reduce((s,q,k)=>s+q[2]*v[k],0));break;}
    }
   }
   for(let pass=0;pass<14;pass++)for(const {face,w,d} of constraints){
    const gap=d-face.reduce((s,i,k)=>s+w[k]*correction[i],0);
    if(gap<=0)continue;
    const denominator=face.reduce((s,i,k)=>s+(keys[i]<0?w[k]*w[k]:0),0);
    if(denominator<.01)continue;
    for(let k=0;k<3;k++)if(keys[face[k]]<0){
     const id=face[k];correction[id]=Math.min(3*ref.error,correction[id]+gap*w[k]/denominator);
    }
   }
   if(constraints.some(({face,w,d})=>d-face.reduce((s,i,k)=>s+w[k]*correction[i],0)>.004))return null;
  }
  for(let i=0;i<xy.length;i++)residual[i]+=correction[i];
  for(let i=0;i<xy.length;i++)if(keys[i]<0){
   const [x,y]=xy[i];verts[i]=chart.world(x,y,ref.at(x,y)+residual[i]).map(Math.fround);
  }
 }
 const source=[...set].map(f=>({t:ids(ctx.g,f).map(chart.p2),f}));
 // A wider fit can extrapolate past the local curvature. Retain part of
 // the measured deficit at each new vertex, using the outermost original
 // layer. All subsequent tests must use the final Float32 positions.
 const tilted=disk.lipMargin&&disk.err>.09&&disk.depth>disk.r&&disk.ratio<3;
 if(disk.riseReserve||disk.lipMargin)for(let i=0;i<verts.length;i++)if(keys[i]<0){
  const [x,y,z]=local(verts[i]),old=at(source,x,y,true);
  if(!old)return null;
  if(z>old.z){
   // A tilted lip increases uncertainty in the shoulder estimate. Leave
   // a reserve there, tapering to zero at intact samples.
   const margin=Math.min(disk.lipMargin||0,(tilted?.75:.5)*(z-old.z));
   verts[i]=chart.world(x,y,z-margin-disk.riseReserve*(z-margin-old.z)).map(Math.fround);
  }
 }
 if(tilted)followLip(chart,disk,ctx,children,keys,verts,local,(x,y)=>at(source,x,y,true));
 const projected=verts.map(local),tris=children.map(c=>c.map(i=>projected[i]));
 if(new Set(verts.map(p=>p.join(','))).size!==verts.length)return null;
 for(const t of tris){
  const area=orient(...t),sides=t.reduce((s,p,k)=>s+len(sub(p,t[(k+1)%3]))**2,0);
  if(area<=1e-9||2*Math.sqrt(3)*area/sides<.018)return null;
 }
 function at(tris,x,y,returnFaces){
  let highest=-Infinity,parent=-1;
  for(let k=0;k<tris.length;k++){
   if(--ctx.audit<0)return null;
   const t=returnFaces?tris[k].t:tris[k],det=orient(...t);if(Math.abs(det)<1e-12)continue;
   const a=orient(t[1],t[2],[x,y])/det,b=orient(t[2],t[0],[x,y])/det,c=1-a-b;
   if(Math.min(a,b,c)<-2e-5)continue;
   const z=a*t[0][2]+b*t[1][2]+c*t[2][2];if(z>highest){highest=z;parent=returnFaces?tris[k].f:k;}
  }
  return parent<0?null:{z:highest,parent};
 }
 const center=t=>mul(add(add(t[0],t[1]),t[2]),1/3);
 let max=0,depth=0,deepest=0;
 const span=chart.radius,tol=(disk.folded?Math.max(.018,2*ref.error):.005)*span;
 for(const q of [...disk.vertices].filter(v=>!disk.rim.has(v)).map(chart.p2).concat(source.map(a=>center(a.t)))){
  const h=at(tris,q[0],q[1],false);
  if(!h){
   if(!disk.folded)return null;
   // A hidden fold may project outside its own rim. A concrete target
   // vertex bounds the full 3D distance; the final mesh audit tests faces.
   const bound=span*Math.min(...projected.map(p=>len(sub(p,q))));
   if(bound>opts.maxMove)return null;max=Math.max(max,bound);continue;
  }
  const dz=(h.z-q[2])*span;if(dz < -tol || dz>opts.maxMove)return null;
  max=Math.max(max,dz);const d=(ref.at(q[0],q[1])-q[2])*span;
  if(d>depth){depth=d;deepest=dz;}
 }
 // Sensitivity selects the minimum supported depth. For a second,
 // partial rise the full-height cap has already passed this test.
 const selectivity=1-Math.max(0,Math.min(1,Number.isFinite(opts.fillSensitivity)?opts.fillSensitivity:1));
 const minimum=span*Math.max(ref.error*(1.5+4*selectivity),.35*selectivity);
 if(!(max>minimum && deepest>depth*.55*(disk.heightFraction??1)))return null;
 for(const t of tris){const q=center(t),old=at(source,q[0],q[1],true);if(!old)return null;
  const dz=(q[2]-old.z)*span;if(dz < -tol || dz>opts.maxMove)return null;parents.push(old.parent);
 }
 // Also bound new vertices: a long child edge or an internal fold must not
 // let a new sample leave the old patch through a spatially unrelated face.
 for(let i=0;i<projected.length;i++)if(keys[i]<0){const q=projected[i],h=at(source,q[0],q[1],true);if(!h)return null;
  const dz=(q[2]-h.z)*span;if(dz < -tol || dz>opts.maxMove)return null;max=Math.max(max,dz);
 }
 return {set,verts,children,keys,parents,max,depth,deepest,chart};
}
function valid(g,patch,ctx){
 const {children,verts,keys,set}=patch,edges=new Map(),border=new Set();
 const code=(a,b)=>a+'/'+b;
 for(const f of set)for(let k=0;k<3;k++)if(!set.has(g.neighbors[3*f+k]))border.add(code(g.idx[3*f+k],g.idx[3*f+(k+1)%3]));
 for(const t of children)for(let k=0;k<3;k++){
  const a=t[k],b=t[(k+1)%3],h=code(Math.min(a,b),Math.max(a,b)),old=edges.get(h);
  if(!old)edges.set(h,[a,b]);else if(old.length===2&&old[0]===b&&old[1]===a)edges.set(h,[]);else return false;
 }
 for(const edge of edges.values())if(edge.length&&!border.delete(code(keys[edge[0]],keys[edge[1]])))return false;
 if(border.size)return false;
 const local={xyz:Float32Array.from(verts.flat()),idx:Uint32Array.from(children.flat()),bounds:[0,1,2].map(k=>Math.min(...verts.map(p=>p[k]))).concat([0,1,2].map(k=>Math.max(...verts.map(p=>p[k]))))};
 for(let i=0;i<children.length;i++){
  const t=children[i].map(v=>verts[v]),seam=children[i].map(v=>keys[v]),box=S.faceBox(local,i);let bad=false;
  const ok=S.queryGroup(g,box,f=>{
   if(!set.has(f)&&R.unexpectedContact(t,S.points(g,f),seam,ids(g,f))){bad=true;return false;}
  },ctx.contact);
  if(!ok||bad)return false;
  for(const prev of ctx.result){if(prev.local.bounds.slice(0,3).some((x,k)=>x>box[k+3]||prev.local.bounds[k+3]<box[k]))continue;
   if(!S.queryGroup(prev.local,box,f=>{
    const ti=prev.children[f];if(R.unexpectedContact(t,ti.map(v=>prev.verts[v]),seam,ti.map(v=>prev.keys[v]))){bad=true;return false;}
   },ctx.contact)||bad)return false;
  }
 }
 patch.local=local;return clearSweep(g,patch,ctx);
}
// A closed neighboring component may lie entirely between the old and new
// surface without intersecting the final cap. Trace the interior swept by
// the exposed source surface as a separate check from final contact tests.
function clearSweep(g,patch,ctx){
 const {chart,set,children,verts}=patch,spoke=chart.n,margin=Math.max(1e-7,chart.radius*1e-5);
 const normalTri=children.map(t=>t.map(i=>verts[i]));
 for(const f of set){
  const tri=S.points(g,f),p=mul(tri.reduce(add,[0,0,0]),1/3);
  let nearest=Infinity;
  for(const t of normalTri){
   if(--ctx.audit<0)return false;
   nearest=Math.min(nearest,S.rayTriangle(p,spoke,t));
  }
  if(!(nearest>margin && Number.isFinite(nearest)))continue;
  const end=add(p,mul(spoke,nearest)),bounds=p.map((v,k)=>Math.min(v,end[k])).concat(p.map((v,k)=>Math.max(v,end[k])));
  let contact=false;
  if(!S.queryGroup(g,bounds,h=>{
   if(set.has(h))return;
   const hit=S.rayTriangle(p,spoke,S.points(g,h));
   if(hit>margin&&hit<nearest-margin){contact=true;return false;}
  },ctx.contact)||contact)return false;
 }
 return true;
}
function persistentEdge(g,v,point,cache){
 function bends(v){
  if(cache.has(v))return cache.get(v);
  const edges=[];
  for(let j=g.offsets[v];j<g.offsets[v+1];j++){
   const f=g.inc[j],ii=ids(g,f),k=ii.indexOf(v),next=g.neighbors[3*f+k];if(next<0)continue;
   const n=fn(g,f),cos=dot(n,fn(g,next));if(cos>Math.cos(12*Math.PI/180))continue;
   const w=ii[(k+1)%3],opp=ids(g,next).find(x=>x!==v&&x!==w);if(opp===undefined)continue;
   const angle=Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI*Math.sign(dot(n,sub(point(opp),point(v))));
   edges.push({w,dir:unit(sub(point(w),point(v))),angle});
  }
  cache.set(v,edges);return edges;
 }
 const es=bends(v),same=(a,b)=>Math.abs(a.angle-b.angle)<Math.max(3,Math.abs(a.angle)*.20);
 const strip=a=>bends(a.w).some(b=>dot(a.dir,b.dir)>.90&&same(a,b));
 return es.some((a,i)=>es.slice(i+1).some(b=>dot(a.dir,b.dir)<-.90&&same(a,b)&&strip(a)&&strip(b)));
}
// A fully marked rough disk can contain a self-occluding wall even when no
// unmarked pocket was added by picking. A material share of its original
// oriented area must actually turn back under the supported shoulder.
function markedFold(g,disk,chart){
 let backward=0,area=0,count=0;
 for(const f of disk.set){
  area+=g.areas[f];if(dot(fn(g,f),chart.n)<-.2){backward+=g.areas[f];count++;}
 }
 return count>=4&&backward>area*.06;
}
function textured(g,chart,disk,ref,threshold=16){
 let dirs=[],count=0;
 for(const f of disk.set){const n=fn(g,f);
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h<=f||!disk.set.has(h))continue;
   const m=fn(g,h),cos=dot(n,m);if(cos>Math.cos(threshold*Math.PI/180))continue;
   const v=sub(n,m),dir=unit([dot(v,chart.u),dot(v,chart.v),0]);count++;
   if(!dirs.some(d=>Math.abs(dot(d,dir))>.98))dirs.push(dir);
  }
 }
 return count>=3&&dirs.some((a,i)=>dirs.slice(i+1).some(b=>Math.abs(dot(a,b))<.7));
}
// A directly confirmed folded pocket is already a discrete topological
// disk. Its hidden floor must be removed as a whole; clipping it by a ball
// can leave a second sheet crossing the replacement. Grow only into selected
// original faces, estimate the cap from exterior faces, and keep the seam.
function patchContinuity(g,patch,automatic=false){
 const {children,verts,keys,set}=patch,outside=new Map(),edges=new Map(),inner=[],seam=[];
 const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))))*180/Math.PI;
 for(const f of set)for(let k=0;k<3;k++){
  const h=g.neighbors[3*f+k];if(!set.has(h))outside.set(g.idx[3*f+k],{normal:fn(g,h),old:fn(g,f)});
 }
 for(const t of children){
  const [a,b,c]=t.map(i=>verts[i]),n=unit(cross(sub(b,a),sub(c,a)));
  for(let k=0;k<3;k++){
   const i=t[k],j=t[(k+1)%3],h=i<j?i+'/'+j:j+'/'+i;
   if(edges.has(h)){
    const bend=angle(n,edges.get(h).n);
    if(automatic&&bend>75)return Infinity;
    inner.push(bend);edges.delete(h);
   }
   else edges.set(h,{i,n});
  }
 }
 for(const {i,n} of edges.values()){
  const neighbor=outside.get(keys[i]);if(!neighbor)continue;
  const bend=angle(n,neighbor.normal);
  if(automatic){
   // Compare *this same edge* with its original face. One overturned seam
   // can hide beneath an excellent 95th percentile on a long boundary.
   const before=angle(neighbor.old,neighbor.normal);
   if(bend>60&&(before<=60||bend>before+1)||bend>40&&bend>before+30)return Infinity;
  }
  seam.push(bend);
 }
 if(!inner.length||!seam.length)return Infinity;
 if(automatic){
  const severe=inner.filter(a=>a>60);
  if(severe.length){
   // A narrow irregular rim can force one moderate bend in a new cap.
   // Require a substantial decrease in both the number and severity of
   // these interior folds compared with the *same* removed surface.
   let priorCount=0,priorMax=0;
   for(const f of set)for(let k=0;k<3;k++){
    const h=g.neighbors[3*f+k];if(h<=f||!set.has(h))continue;
    const before=angle(fn(g,f),fn(g,h));if(before>60)priorCount++;
    priorMax=Math.max(priorMax,before);
   }
   if(severe.length>Math.max(1,.02*inner.length)||4*severe.length>priorCount||Math.max(...severe)>priorMax-10)return Infinity;
  }
 }
 return .60*quantile(seam,.95)+.18*Math.max(...seam)+.30*quantile(inner,.95)+.12*Math.max(...inner);
}
function pocketPatch(g,pocket,ctx,opt){
 if(!pocket?.faces?.length||pocket.faces.length>1200||pocket.normal?.length!==3)return null;
 const mask=new Set(pocket.faces),view=unit(Array.from(pocket.normal));
 if(mask.size!==pocket.faces.length || [...mask].some(f=>!ctx.selected.has(f)||ctx.used.has(f)))return null;
 // Require an actual folded sheet. An ordinary smooth recess still has
 // consistently outward-facing triangles when viewed through its opening.
 let total=0,inward=0;
 for(const f of mask){total+=g.areas[f];if(dot(fn(g,f),view)<-.15)inward+=g.areas[f];}
 if(!(inward>.06*total))return null;
 const initial=boundaryDisk(g,mask);if(!initial)return null;
 const initialRim=new Set(initial.ring),floor=[...initial.vertices].filter(v=>!initialRim.has(v));
 // Preserve any fixed vertex and its complete fan when it would otherwise
 // vanish inside the cap. A surviving patch still needs a single closed rim.
 const blocked=new Set();
 function keepAnchors(region){
  const disk=boundaryDisk(g,region);if(!disk)return false;
  const border=new Set(disk.ring);
  for(const v of disk.vertices){
   if(border.has(v)||!(ctx.fixed.has(v)||ctx.locked.has(v)))continue;
   for(let j=g.offsets[v];j<g.offsets[v+1];j++){const f=g.inc[j];region.delete(f);blocked.add(f);}
  }
  return !!region.size&&!!boundaryDisk(g,region);
 }
 if(!keepAnchors(mask))return null;
 let best=null;
 for(let layer=0;layer<=5;layer++){
  const disk=boundaryDisk(g,mask);if(!disk)break;
  const rim=new Set(disk.ring),exterior=new Set();
  for(const f of mask)for(let k=0;k<3;k++){
   const other=g.neighbors[3*f+k];if(other<0)return null;if(!mask.has(other))exterior.add(other);
  }
  const collar=new Set(exterior);let frontier=[...exterior];
  for(let i=0;i<3;i++){
   const next=[];for(const f of frontier)for(let k=0;k<3;k++){
    const h=g.neighbors[3*f+k];if(h>=0&&!mask.has(h)&&!collar.has(h)&&dot(fn(g,f),fn(g,h))>.55){collar.add(h);next.push(h);}
   }frontier=next;
  }
  const collarNormal=unit([...collar].reduce((sum,f)=>dot(fn(g,f),view)>.3?add(sum,mul(fn(g,f),g.areas[f])):sum,[0,0,0]));
  for(const n of [collarNormal,view])if(dot(collarNormal,view)>.55){
   const rimXYZ=disk.ring.map(ctx.point),o=mul(rimXYZ.reduce(add,[0,0,0]),1/rimXYZ.length),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),v=cross(n,u);
   const radius=Math.max(...rimXYZ.map(p=>len(sub(p,o)))),p2=i=>{const d=mul(sub(ctx.point(i),o),1/radius);return [dot(d,u),dot(d,v),dot(d,n)];};
   const chart={o,n,u,v,radius,p2,world:(x,y,z)=>add(o,mul(add(add(mul(u,x),mul(v,y)),mul(n,z)),radius))};
   const uv=disk.ring.map(p2),outer=[];
   for(const f of collar){if(dot(fn(g,f),n)<.47)continue;
    const p=mul(ids(g,f).map(p2).reduce(add,[0,0,0]),1/3),a=Math.atan2(p[1],p[0]);
    const sector=Math.floor((a+Math.PI)*16/(2*Math.PI))%16;outer.push({p,f,sector});
   }
   const models=[],errors=[];
   for(let parity=0;parity<2;parity++){
    const train=outer.filter(s=>s.sector%2===parity),hold=outer.filter(s=>s.sector%2!==parity);
    if(train.length<12 || new Set(train.map(s=>s.sector)).size<6)break;
    const c=fitQuadratic(train.map(s=>s.p));if(!c||Math.hypot(c[1],c[2])>1.1)break;
    const err=[],coverage=new Set();
    for(const {p,f,sector} of hold){
     const [x,y,z]=p,d=Math.abs(dot(c,basis(x,y))-z),dx=c[1]+2*c[3]*x+c[4]*y,dy=c[2]+c[4]*x+2*c[5]*y;
     err.push(d);const expected=unit(sub(sub(n,mul(u,dx)),mul(v,dy)));
     if(d<.085&&dot(expected,fn(g,f))>.75)coverage.add(sector>>2);
    }
    if(coverage.size<4||quantile(err,.60)>.071)break;
    models.push(c);errors.push(quantile(err,.60));
   }
   if(models.length===2){
    const c=models[0].map((x,i)=>(x+models[1][i])*.5),error=Math.max(.006,...errors,Math.abs(models[0][0]-models[1][0]));
    const ref={c,models,error,at:(x,y)=>dot(c,basis(x,y))},set=new Set(mask),data={...disk,set,rim,uv,folded:true};
    const residual=floor.filter(v=>disk.vertices.has(v)&&!rim.has(v)).map(i=>{const q=p2(i);return ref.at(q[0],q[1])-q[2];});
    const independent=[...disk.vertices].map(i=>{const p=p2(i),r=basis(p[0],p[1]);return Math.abs(dot(models[0],r)-dot(models[1],r));});
    const source=[...set].map(f=>ctx.selected.get(f)),first=source[0];
    if(residual.length>=4 && quantile(residual,.8)>2*error && stableShoulders(outer,c,error) && quantile(independent,.9)<Math.max(.065,quantile(residual,.8)*.22) &&
      opt.current[first]!==0xffffffff && opt.original[first]!==0xffffffff &&source.every(i=>opt.current[i]===opt.current[first]&&opt.original[i]===opt.original[first])){
     const proposal=triangulate(chart,ref,data,ctx,opt);
     if(proposal && proposal.deepest>proposal.depth*.8){
      proposal.score=patchContinuity(g,proposal,ctx.automatic);
      if(Number.isFinite(proposal.score)&&(!best||proposal.score<best.score)&&valid(g,proposal,ctx)){proposal.reference=ref;best=proposal;}
     }
    }
   }
  }
  if(layer===5)break;
  // Grow only through eligible original faces. Frozen sites survive on
  // the seam, and any change to the disk topology stops further growth.
  const next=[...exterior].filter(f=>ctx.allowed.has(f)&&!ctx.used.has(f)&&!blocked.has(f));
  if(!next.length)break;
  const grown=new Set([...mask,...next]);
  if(keepAnchors(grown)){mask.clear();for(const f of grown)mask.add(f);}
  else{
   // An outer layer can touch itself at a single vertex or wrap over
   // another pocket. Accept only additions preserving the topological disk.
   for(const f of next){
    const tri=ids(g,f);
    if(tri.some(v=>(ctx.fixed.has(v)||ctx.locked.has(v))&&g.inc.subarray(g.offsets[v],g.offsets[v+1]).every(k=>k===f||mask.has(k))))continue;
    mask.add(f);if(!boundaryDisk(g,mask))mask.delete(f);
   }
  }
 }
 return best;
}
// A confirmed pocket can extend into the fixed selection boundary. Its
// complete cap may be ineligible while a supported disk on its marked flank
// is independently reconstructable. Never grow the source outside the ROI.
function pocketFlank(g,foot,ctx,opt,seeds){
 if(!foot?.faces?.length||foot.faces.length>1200||foot.normal?.length!==3)return null;
 const target=new Set(foot.faces),vertices=new Set(),proposals=[];
 if(target.size!==foot.faces.length||[...target].some(f=>!ctx.selected.has(f))||!boundaryDisk(g,target))return null;
 const ranking=(a,b)=>Math.abs(a.area-b.area)>1e-8*Math.max(a.area,b.area)?b.area-a.area:a.ref.error-b.ref.error;
 for(const f of target)for(const v of ids(g,f))vertices.add(v);
 const candidates=seeds.filter(s=>vertices.has(s.v)&&!ctx.locked.has(s.v)&&!ctx.fixed.has(s.v));
 if(!candidates.length)return null;
 const chosen=[];
 for(const s of candidates){
  if(chosen.every(k=>len(sub(ctx.point(k.v),ctx.point(s.v)))>.8*Math.min(k.pitch,s.pitch)))chosen.push(s);
  if(chosen.length>=24)break;
 }
 for(const s of chosen)for(const size of [5,7.5,3.8,9.5]){
  if(ctx.work<=0||ctx.probes<=0||ctx.audit<=0)return null;
  const chart=chartAt(g,s.v,s.pitch*size,ctx);if(!chart)continue;
  const ref=reference(g,chart,ctx);if(!ref)continue;
  const disk=sourceDisk(g,s.v,chart,ref,ctx);
  if(!disk||!textured(g,chart,disk,ref)||!markedFold(g,disk,chart))continue;
  const shared=[...disk.set].filter(f=>target.has(f)),area=shared.reduce((sum,f)=>sum+g.areas[f],0);
  if(shared.length<.50*target.size)continue;
  const colors=[...disk.set].map(f=>ctx.selected.get(f)),first=colors[0];
  if(opt.current[first]===0xffffffff||opt.original[first]===0xffffffff||colors.some(i=>opt.current[first]!==opt.current[i]||opt.original[first]!==opt.original[i]))continue;
  proposals.push({chart,ref,disk,area});proposals.sort(ranking);if(proposals.length>7)proposals.pop();
 }
 for(const {chart,ref,disk} of proposals){
  const patch=triangulate(chart,ref,{...disk,folded:true},ctx,opt);
  if(patch&&valid(g,patch,ctx))return patch;
 }
 return null;
}
// Within the connected neighborhood of an already supported crater, use
// actual face centers to corroborate shallower defects between sample rays.
// A single displaced grid point and the interpolated points of its incident
// fan are one observation. Require two other measured vertices in distinct
// directions on the same original star, below both independent shoulders.
function resolvedFloor(g,v,chart,models,h,noise){
 const center=chart.p2(v),directions=[],visited=new Set([v]);
 for(const f of g.inc.subarray(g.offsets[v],g.offsets[v+1]))for(const w of ids(g,f)){
  if(visited.has(w))continue;visited.add(w);
  const p=chart.p2(w),x=p[0]-center[0],y=p[1]-center[1],b=basis(p[0],p[1]);
  if(Math.hypot(x,y)<1e-5||Math.min(dot(models[0],b),dot(models[1],b))-p[2]<=Math.max(.7*noise,.16*h))continue;
  const dir=unit([x,y,0]);
  if(directions.some(d=>dot(d,dir)<.80))return true;
  directions.push(dir);
 }
 return false;
}
function closedNeighborhood(g,chart){
 return chart.faces.every(f=>g.neighbors[3*f]>=0&&g.neighbors[3*f+1]>=0&&g.neighbors[3*f+2]>=0);
}
function sectorLift(g,v,pitch,ctx,radiusInEdges,minimum,witness){
 const radius=pitch*radiusInEdges,chart=chartAt(g,v,radius,ctx);
 if(!chart||!closedNeighborhood(g,chart))return null;
 const fan=g.inc.subarray(g.offsets[v],g.offsets[v+1]);
 if(!fan.every(f=>dot(chart.n,fn(g,f))>.10))return null;
 const atCenter=chart.sample(0,0);if(!atCenter||Math.abs(atCenter[2])>2e-6)return null;
 const samples=[];
 for(const f of chart.faces){
  const n=fn(g,f),alignment=dot(n,chart.n);if(alignment<.45)continue;
  const p=mul(ids(g,f).map(chart.p2).reduce(add,[0,0,0]),1/3);
  const [x,y,z]=p,r=Math.hypot(x,y);if(r<.43||r>1.17||Math.abs(z)>.75)continue;
  const sector=Math.floor((Math.atan2(y,x)+Math.PI)*8/Math.PI)%16;
  samples.push({p,n,sector,f,w:Math.min(.10,g.areas[f]/(radius*radius))*alignment});
 }
 const models=[],errors=[];
 for(let parity=0;parity<2;parity++){
  const train=samples.filter(s=>s.sector%2===parity),hold=samples.filter(s=>s.sector%2!==parity);
  if(new Set(train.map(s=>s.sector)).size<6||train.length<10||hold.length<10)return null;
  const rows=train.map(s=>basis(s.p[0],s.p[1])),z=train.map(s=>s.p[2]);
  let weights=train.map(s=>s.w),c;
  for(let iter=0;iter<4;iter++){
   c=solve(rows,z,weights);if(!c)return null;
   const residual=z.map((h,i)=>h-dot(rows[i],c)),mad=Math.max(.006,quantile(residual.map(Math.abs),.5));
   weights=train.map((s,i)=>s.w*(residual[i]<-.5*mad?.55:1)/(1+(residual[i]/(2*mad))**2));
  }
  if(Math.hypot(c[1],c[2])>.85||Math.abs(c[3]+c[5])+Math.hypot(c[3]-c[5],c[4])>1.55)return null;
  const good=new Set(),err=[];
  for(const s of hold){
   const [x,y,z]=s.p,e=Math.abs(z-dot(c,basis(x,y)));err.push(e);
   const dx=c[1]+2*c[3]*x+c[4]*y,dy=c[2]+c[4]*x+2*c[5]*y;
   const n=unit(sub(sub(chart.n,mul(chart.u,dx)),mul(chart.v,dy)));
   if(e<.055&&dot(n,s.n)>.82)good.add(s.sector);
  }
  if(good.size<5||![0,4,8,12].every(q=>[0,1,2,3].some(j=>good.has(q+j))))return null;
  models.push(c);errors.push(quantile(err,.5));
 }
 const h=Math.min(models[0][0],models[1][0]),sigma=Math.max(.006,Math.abs(models[0][0]-models[1][0]),...errors);
 if(h<=2*sigma||h<=minimum||h>.4||h*radius>ctx.maxMove)return null;
 const c=models[0].map((x,i)=>(x+models[1][i])*.5);
 if(!resolvedFloor(g,v,chart,models,h,sigma)||!stableShoulders(samples,c,sigma)||conicalTip(chart))return null;
 if(witness)Object.assign(witness,{chart,samples,ref:{c,models,error:sigma,at:(x,y)=>dot(c,basis(x,y))},signal:h});
 const target=add(ctx.point(v),mul(chart.n,(h-sigma)*radius)).map(Math.fround);
 return len(sub(target,ctx.point(v)))<=ctx.maxMove?target:null;
}
// Preserve the original connectivity for supplementary shallower repairs.
// Guard the complete displacement field, including the actual retained seam.
function applyLifts(g,moves,ctx,opt,commit){
 if(!moves.size)return false;
 const guard=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
 if(!guard?.guardLift)return false;
 guard.guardLift(g,moves,{wallBlocked:0,reducedSteps:0,foldBlocked:0});
 if(!moves.size)return false;
 const active=new Set();for(const v of moves.keys())for(const f of g.inc.subarray(g.offsets[v],g.offsets[v+1]))active.add(f);
 let applied=false;
 for(const start of active){
  const parents=[start];active.delete(start);
  for(let j=0;j<parents.length;j++)for(const h of g.neighbors.subarray(3*parents[j],3*parents[j]+3))if(active.delete(h))parents.push(h);
  const set=new Set(parents),vertices=[...new Set(parents.flatMap(f=>ids(g,f)))],local=new Map(vertices.map((v,i)=>[v,i]));
  const verts=vertices.map(v=>moves.get(v)||ctx.point(v)),children=parents.map(f=>ids(g,f).map(v=>local.get(v)));
  const keys=vertices.map(v=>moves.has(v)?-1:v),delta=vertices.map((v,i)=>sub(verts[i],ctx.point(v)));
  const max=Math.max(...delta.map(len)),chart={n:unit(delta.reduce(add,[0,0,0])),radius:max};
  const patch={set,verts,children,keys,parents,max,depth:max,deepest:max,chart};
  if(max>0&&max<=opt.maxMove&&valid(g,patch,ctx)){commit(patch);applied=true;}
 }
 return applied;
}
function freeFan(g,v,ctx,opt){
 if(ctx.locked.has(v)||ctx.fixed.has(v))return false;
 const fan=g.inc.subarray(g.offsets[v],g.offsets[v+1]),first=ctx.selected.get(fan[0]);
 if(first===undefined||opt.current[first]===0xffffffff||opt.original[first]===0xffffffff)return false;
 const same=f=>opt.current[ctx.selected.get(f)]===opt.current[first]&&opt.original[ctx.selected.get(f)]===opt.original[first];
 return fan.every(f=>ctx.allowed.has(f)&&!ctx.used.has(f)&&same(f)&&g.neighbors.subarray(3*f,3*f+3).every(h=>
  !ctx.used.has(h)&&(!ctx.selected.has(h)||same(h))));
}
function centralLifts(g,chart,ref,disk,ctx,opt){
 const moves=new Map();
 for(const v of disk.vertices){
  if(disk.rim.has(v)||!freeFan(g,v,ctx,opt))continue;
  const p=chart.p2(v),b=basis(p[0],p[1]),a=dot(ref.models[0],b),c=dot(ref.models[1],b);
  const h=Math.min(a,c)-p[2];
  if(h<2*ref.error||Math.abs(a-c)>Math.max(ref.error*2,h*.45)||!resolvedFloor(g,v,chart,ref.models,h,ref.error))continue;
  const surface=chart.sample(p[0],p[1]);if(!surface||Math.abs(surface[2]-p[2])>2e-6)continue;
  const boundary=Math.min(...disk.uv.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));
  const rise=(h-ref.error)*chart.radius*smooth(boundary/.30),target=add(ctx.point(v),mul(chart.n,rise)).map(Math.fround);
  if(rise>0&&len(sub(target,ctx.point(v)))<=opt.maxMove)moves.set(v,target);
 }
 return moves;
}
function fillNearby(g,ctx,opt,boost,seen,commit){
 if(!ctx.used.size)return;
 const band=[...ctx.used],region=new Set(band),levels=Math.ceil(4+8*boost);
 let frontier=0;
 for(let layer=0;layer<levels&&frontier<band.length;layer++){
  const end=band.length;
  for(;frontier<end;frontier++){
   const f=band[frontier];
   for(const h of g.neighbors.subarray(3*f,3*f+3))if(ctx.allowed.has(h)&&!region.has(h)&&dot(fn(g,f),fn(g,h))>0){region.add(h);band.push(h);}
  }
 }
 const candidates=new Set(),moves=new Map();
 for(const f of band)if(!ctx.used.has(f))for(const v of ids(g,f))if(!seen.has(v)&&!ctx.fixed.has(v)&&!ctx.locked.has(v))candidates.add(v);
 const bounded={...ctx,maxMove:opt.maxMove,weightCenter:true,work:1200000,probes:3200000};
 for(const v of candidates){
  if(bounded.work<=0||bounded.probes<=0)break;
  const fan=g.inc.subarray(g.offsets[v],g.offsets[v+1]),neighbors=new Set();
  if(!freeFan(g,v,ctx,opt))continue;
  for(const f of fan)for(const w of ids(g,f))if(w!==v)neighbors.add(w);
  const pitch=quantile([...neighbors].map(w=>len(sub(ctx.point(w),ctx.point(v)))),.5);
  for(const size of [5,8,3.8,6.3,9.5]){
   const target=sectorLift(g,v,pitch,bounded,size,.05-.032*boost);
   if(target){moves.set(v,target);break;}
  }
 }
 applyLifts(g,moves,ctx,opt,commit);
}
// More sensitivity searches additional physical radii and independent
// angular samples. Each level keeps accepted lower-level patches in place.
function discover(g,seeds,ctx,opt,seen,commit,sizes,offset,roughness){
 for(const seed of seeds){
  if(ctx.work<0||ctx.probes<0||ctx.audit<0||ctx.contact.left<0||ctx.result.length>=128)break;
  if(seen.has(seed.v)||ctx.locked.has(seed.v))continue;
  for(const size of sizes){
   const chart=chartAt(g,seed.v,seed.pitch*size,ctx);if(!chart||roughness<16&&!closedNeighborhood(g,chart))continue;
   const ref=reference(g,chart,ctx,offset);if(!ref)continue;
   const disk=sourceDisk(g,seed.v,chart,ref,ctx);
   let patch=null;
   if(disk&&textured(g,chart,disk,ref,roughness)){
    if(roughness<16){
     if(!opt.skipSupplemental&&applyLifts(g,centralLifts(g,chart,ref,disk,ctx,opt),ctx,opt,commit))break;
     continue;
    }
    const sources=[...disk.set].map(f=>ctx.selected.get(f)),first=sources[0];
    if(opt.current[first]!==0xffffffff&&opt.original[first]!==0xffffffff&&sources.every(i=>opt.current[i]===opt.current[first]&&opt.original[i]===opt.original[first]))
     patch=triangulate(chart,ref,disk,ctx,opt);
   }
   if(!patch||!valid(g,patch,ctx))continue;
   commit(patch);break;
  }
 }
}
function context(g,faces,opt){
 if(!faces?.length||faces.length>100000||!g.neighbors||!(opt.maxMove>0&&Number.isFinite(opt.maxMove))||opt.strength===0)return null;
 if(opt.current?.length!==faces.length||opt.original?.length!==faces.length)return null;
 const weights=new Map(),point=v=>{if(!weights.has(v))weights.set(v,pts(g,v));return weights.get(v);};
 const selected=new Map(Array.from(faces,(f,i)=>[f,i]));if([...selected.keys()].some(f=>!Number.isInteger(f)||f<0||3*f>=g.idx.length))return null;
 const locked=new Set(opt.lockedVertices||[]),hits=new Map(),fixed=new Set(),allowed=new Set(),used=new Set(),result=[];
 for(const f of selected.keys())for(const v of ids(g,f))hits.set(v,(hits.get(v)||0)+1);
 for(const f of selected.keys()){
  const ii=ids(g,f);
  if(ii.some((v,k)=>g.neighbors[3*f+k]<0||hits.get(v)!==g.offsets[v+1]-g.offsets[v]))for(const v of ii)fixed.add(v);
  else allowed.add(f);
 }
 return {g,point,hits,locked,fixed,allowed,used,result,selected,work:1200000,probes:22000000,audit:5000000,contact:{left:5000000}};
}
function packPatches(used,result,max,depth){
 if(!result.length)return null;
 return {vertices:new Uint32Array(),positions:new Float32Array(),reason:'',shape:'Lokal rekonstruierte Rundung',
  stats:{moved:0,roundPatches:result.length,maxDisplacement:max,deepestDeficit:depth},
  patch:{replace:Uint32Array.from(used).sort(),parents:Uint32Array.from(result.flatMap(v=>v.parents)),positions:Float32Array.from(result.flatMap(p=>p.children.flatMap(t=>t.flatMap(i=>p.verts[i]))))}};
}
// Whole-model discovery supplies one connected disk and its collar at a time.
// A rejected disk must never trigger the manual brush's broader seed search.
function automaticContext(g,faces,opt,edgeCache){
 const ctx=context(g,faces,opt);if(!ctx)return null;
 ctx.automatic=true;
 const cache=edgeCache||new Map();
 for(const v of ctx.hits.keys()){
  if(!ctx.fixed.has(v)&&!ctx.locked.has(v)&&persistentEdge(g,v,ctx.point,cache))ctx.locked.add(v);
 }
 return ctx;
}
function checkedAutomaticPatch(g,faces,opt,ctx,patch){
 if(!patch)return null;
 // Preserve both color streams, including their discontinuities immediately
 // outside the prospective replacement boundary.
 for(const f of patch.set){
  const i=ctx.selected.get(f);
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(patch.set.has(h))continue;
   const j=ctx.selected.get(h);
   if(j===undefined||opt.current[i]!==opt.current[j]||opt.original[i]!==opt.original[j])return null;
  }
 }
 const result=packPatches(patch.set,[patch],patch.max,patch.depth);
 try{R.validateReplacement(g,faces,result,opt);}
 catch(error){if(error.geometryValidation)error.pocketValidation=true;throw error;}
 return result;
}
function pocketBaseline(g,faces,opt){
 const pocket=opt.pockets?.[0];
 if(opt.pockets?.length!==1||!pocket?.faces?.length||!pocket.normal?.every(Number.isFinite))return null;
 const ctx=automaticContext(g,faces,opt);if(!ctx)return null;
 const patch=pocketPatch(g,pocket,ctx,opt);
 if(!patch&&(ctx.audit<=0||ctx.contact.left<=0)){
  throw Object.assign(Error('Prüflimit für eine lokale Kratertasche erreicht.'),{pocketValidation:true});
 }
 if(!patch||!pocket.faces.every(f=>patch.set.has(f)))return null;
 const fit=checkedAutomaticPatch(g,faces,opt,ctx,patch);
 return fit?{fit,patch}:null;
}
function rebuildPockets(g,faces,opt={}){
 return pocketBaseline(g,faces,opt)?.fit||null;
}
function expandGroove(g,baseline,ctx,opt){
 const {reference:ref,chart}=baseline,mask=new Set(baseline.set),candidate=[];
 const source=ctx.selected.get(mask.values().next().value);
 const homogeneous=f=>{const i=ctx.selected.get(f);return i!==undefined&&opt.current[i]===opt.current[source]&&opt.original[i]===opt.original[source];};
 const deficit=v=>{
  const [x,y,z]=chart.p2(v),b=basis(x,y);
  return Math.min(...ref.models.map(c=>dot(c,b)))-z;
 };
 const eligible=f=>ctx.allowed.has(f)&&homogeneous(f)&&
  ids(g,f).every(v=>!ctx.locked.has(v)&&!ctx.fixed.has(v)&&Math.hypot(...chart.p2(v).slice(0,2))<1.3);
 const seen=new Set();
 // Track the cut across only the depressed arcs of the existing seam.
 // A healthy arc is allowed to stay fixed. Do not cross a sharp reverse
 // wall on the unconfirmed flank or replace a disconnected geometric part.
 const strength=Math.max(0,Math.min(1,opt.toolStrengths?.reconstruct??1));
 for(let pass=0;pass<Math.ceil(4*strength);pass++){
  const disk=boundaryDisk(g,mask);if(!disk)break;
  const add=new Set();
  for(const v of disk.ring){
   const q=chart.p2(v);if(Math.hypot(q[0],q[1])>=.95||deficit(v)<=2*ref.error)continue;
   for(let j=g.offsets[v];j<g.offsets[v+1];j++){
    const f=g.inc[j];if(!mask.has(f)&&eligible(f)&&dot(fn(g,f),chart.n)>-.10)add.add(f);
   }
  }
  if(!add.size)break;
  for(const f of add)mask.add(f);
  const extended=boundaryDisk(g,mask);
  if(!extended||mask.size>baseline.set.size+100)break;
  const collar=new Set(mask);
  for(const f of mask)for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(!mask.has(h)&&eligible(h))collar.add(h);
  }
  for(const set of [new Set(mask),collar]){
   if(seen.has(set.size)||ctx.audit<=0||ctx.contact.left<=0)continue;seen.add(set.size);
   const disk=boundaryDisk(g,set);if(!disk)continue;
   const rim=new Set(disk.ring),newVertices=new Set();
   for(const f of set)if(!baseline.set.has(f))for(const v of ids(g,f))if(!rim.has(v)&&deficit(v)>2*ref.error)newVertices.add(v);
   if(newVertices.size<2)continue;
   const patch=triangulate(chart,ref,{...disk,set,rim,uv:disk.ring.map(chart.p2),folded:true,prior:baseline},ctx,opt);
   if(!patch||patch.deepest<baseline.deepest-ref.error*chart.radius)continue;
   const score=patchContinuity(g,patch,true);
   if(score>baseline.score||!Number.isFinite(score))continue;
   candidate.push({patch,score});
  }
 }
 candidate.sort((a,b)=>a.score-b.score);
 for(const {patch} of candidate)if(valid(g,patch,ctx))return patch;
 return null;
}
function rebuildPocketAndGroove(g,faces,opt={}){
 const pocket=opt.pockets?.[0],base=pocket?.baseRegion||faces;
 if(!base?.length||!faces?.length)return null;
 const lookup=new Map(Array.from(faces,(f,i)=>[f,i]));
 if(!base.every(f=>lookup.has(f)))return null;
 const original=base===faces?opt:{...opt,current:base.map(f=>opt.current[lookup.get(f)]),original:base.map(f=>opt.original[lookup.get(f)])};
 const baseline=pocketBaseline(g,base,original);if(!baseline)return null;
 const ctx=automaticContext(g,faces,opt);if(!ctx)return baseline.fit;
 const patch=expandGroove(g,baseline.patch,ctx,opt);if(!patch)return baseline.fit;
 let result;
 try{result=checkedAutomaticPatch(g,faces,opt,ctx,patch);}
 catch(error){if(!error.pocketValidation)throw error;}
 if(!result)return baseline.fit;
 if(opt.deep&&opt.grooveRange){
  const groove=root.SurfaceGroove214||(typeof require==='function'&&require('./surface-groove-v214.js'));
  result.grooveWidth=groove.width(g,patch,baseline.patch.reference,baseline.patch.set);
 }
 result.stats.groovePatches=1;result.baselineFit=baseline.fit;return result;
}
function rebuild(g,faces,opt={}){
 const ctx=context(g,faces,opt);if(!ctx)return null;
 const {hits,point,fixed,locked,used,result}=ctx;
 const boost=Number.isFinite(opt.fillSensitivity)?Math.max(0,Math.min(1,opt.fillSensitivity-1)):0;
 const finer=Number.isFinite(opt.fillSensitivity)?Math.max(0,Math.min(1,opt.fillSensitivity-2)):0;
 const cache=new Map(),seeds=[],extraSeeds=[];
 for(const v of hits.keys()){
  if(fixed.has(v)||locked.has(v))continue;
  if(persistentEdge(g,v,point,cache)){locked.add(v);continue;}
  const nei=new Set();let sum=[0,0,0];
  for(let j=g.offsets[v];j<g.offsets[v+1];j++){
   const f=g.inc[j];sum=add(sum,mul(fn(g,f),g.areas[f]));for(const w of ids(g,f))if(w!==v)nei.add(w);
  }
  const n=unit(sum),ds=[...nei].map(w=>sub(point(w),point(v))),slope=ds.reduce((a,d)=>a+dot(n,unit(d)),0)/ds.length;
  if(slope>.018)seeds.push({v,slope,pitch:quantile(ds.map(len),.5)});
  else if(boost>0&&slope>.018-.009*boost-.003*finer)extraSeeds.push({v,slope,pitch:quantile(ds.map(len),.5)});
 }
 seeds.sort((a,b)=>b.slope-a.slope||a.v-b.v);
 const seen=new Set();let max=0,depth=0;
 function commit(patch){
  result.push(patch);max=Math.max(max,patch.max);depth=Math.max(depth,patch.depth);
  for(const f of patch.set){used.add(f);for(const v of ids(g,f))seen.add(v);}
 }
 const pending=[];for(const pocket of (opt.pockets||[]).slice(0,32)){
  if(ctx.audit<=0||ctx.contact.left<=0)break;
  const proposal=pocketPatch(g,pocket,ctx,opt);if(proposal)commit(proposal);else pending.push(pocket);
 }
 for(const pocket of pending){
  const patch=pocketFlank(g,pocket,ctx,opt,seeds);if(patch)commit(patch);
 }
 discover(g,seeds,ctx,opt,seen,commit,[5,3.8,7.5,2.7],.21,16);
 const baselineRoundPatches=result.length;
 if(boost>0){
  extraSeeds.sort((a,b)=>b.slope-a.slope||a.v-b.v);
  const passes=[
   {sizes:[4.4,6.1],offset:.68,threshold:15},
   {sizes:[3.25,8.8],offset:.46,threshold:14},
   {sizes:[2.3,5.55],offset:.92,threshold:13},
   {sizes:[6.75,10.5],offset:.12,threshold:12}
  ];
  for(let stage=0;stage<2;stage++){
   const level=Math.min(boost,(stage+1)*.5);
   const candidates=seeds.concat(extraSeeds.filter(s=>s.slope>.018-.009*level));
   for(const pass of passes.slice(stage*2,Math.ceil(level*4))){
    const bounded={...ctx,work:360000,probes:7000000,audit:1200000,contact:{left:1600000}};
    discover(g,candidates,bounded,opt,seen,commit,pass.sizes,pass.offset,pass.threshold);
   }
   if(!opt.skipSupplemental)fillNearby(g,ctx,opt,level,seen,commit);
   if(level===boost)break;
  }
 }
 if(finer>0){
  // Additional shoulder radii come after every 200% pass. Keep the same
  // multi-point, held-out sector and displacement checks for new candidates.
  const candidates=seeds.concat(extraSeeds);
  const sizes=finer<=.5?[3.05,7.9]:[3.05,7.9,5.15,9.8];
  const bounded={...ctx,work:360000,probes:7000000,audit:1200000,contact:{left:1600000}};
  discover(g,candidates,bounded,opt,seen,commit,sizes,.32,12);
 }
 const packed=packPatches(used,result,max,depth);
 if(packed&&boost)packed.stats.baselineRoundPatches=baselineRoundPatches;
 return packed;
}
// Only the independently fitted flank chart needs these reconstruction primitives.
const flankGeometry={fitQuadratic,automaticContext,sectorLift,boundaryDisk,triangulate,valid,checkedAutomaticPatch,patchContinuity};
const api={rebuild,rebuildPockets,rebuildPocketAndGroove,flankGeometry};root.SurfaceRound214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
