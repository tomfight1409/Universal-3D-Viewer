/* Independent one-sided basin reconstruction on the original mesh. */
(function(root){
'use strict';
const Round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const {automaticContext,sectorLift,boundaryDisk,valid,checkedAutomaticPatch,patchContinuity}=Round.flankGeometry;
const ids=(g,f)=>g.idx.subarray(3*f,3*f+3);
const normal=(g,f)=>g.normals.subarray(3*f,3*f+3);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const value=(c,x,y)=>c[0]+c[1]*x+c[2]*y+c[3]*x*x+c[4]*x*y+c[5]*y*y;
const qtile=(a,t)=>a.slice().sort((x,y)=>x-y)[Math.floor(t*(a.length-1))];
function neighborhood(g,vertex,layers){
 const faces=Array.from(g.inc.subarray(g.offsets[vertex],g.offsets[vertex+1])),seen=new Set(faces);
 let offset=0;
 for(let ring=0;ring<layers;ring++){
  const end=faces.length;
  for(;offset<end;offset++)for(const f of g.neighbors.subarray(3*faces[offset],3*faces[offset]+3)){
   if(f>=0&&!seen.has(f)){seen.add(f);faces.push(f);}
  }
  if(faces.length>550)return null;
 }
 return Uint32Array.from(faces).sort();
}
// Extrapolate the triangles opposite the center fan back to the center.
// A regular crease or cone continues into the fan. A localized basin can
// deviate below several independent neighbors with an irregular floor.
function screen(g,progress){
 const list=[],p=g.xyz,n=g.normals,lengths=new Float64Array(12);
 for(let v=0;v<g.vertices;v++){
  if((v&131071)===0)progress(.21*v/g.vertices,'Lokale Muldenböden im gesamten Netz suchen');
  const start=g.offsets[v],end=g.offsets[v+1],degree=end-start;
  if(degree<4||degree>12)continue;
  const x=p[3*v],y=p[3*v+1],z=p[3*v+2];let nx=0,ny=0,nz=0;
  for(let i=start;i<end;i++){const f=g.inc[i],k=3*f;nx+=g.areas[f]*n[k];ny+=g.areas[f]*n[k+1];nz+=g.areas[f]*n[k+2];}
  const nl=Math.sqrt(nx*nx+ny*ny+nz*nz);if(!nl)continue;nx/=nl;ny/=nl;nz/=nl;
  let sum=0,good=0,slope=0,square=0,aligned=0,closed=true;
  for(let i=start;i<end;i++){
   const j=3*g.inc[i],k=g.idx[j]===v?0:g.idx[j+1]===v?1:2;
   if(n[j]*nx+n[j+1]*ny+n[j+2]*nz<.05){closed=false;break;}
   const b=3*g.idx[j+(k+1)%3],dx=p[b]-x,dy=p[b+1]-y,dz=p[b+2]-z,length=Math.sqrt(dx*dx+dy*dy+dz*dz);
   const other=g.neighbors[j+(k+1)%3];if(!length||other<0||g.neighbors[j+k]<0){closed=false;break;}
   lengths[i-start]=length;const s=(dx*nx+dy*ny+dz*nz)/length;slope+=s;square+=s*s;
   const h=3*other,a=nx*n[h]+ny*n[h+1]+nz*n[h+2];if(a<.35)continue;
   const depth=(dx*n[h]+dy*n[h+1]+dz*n[h+2])/(a*length);
   if(depth>.045){good++;sum+=Math.min(.6,depth);}aligned++;
  }
  if(!closed||aligned<Math.max(3,degree*.55)||!good)continue;
  slope/=degree;
  const variation=square/degree-slope*slope;
  if(slope<-.045||variation<.001||slope<.08&&variation<.012)continue;
  const pitch=lengths.subarray(0,degree).sort()[degree>>1];
  list.push({vertex:v,pitch,score:(sum/degree)*(.10+Math.max(0,slope)+Math.sqrt(variation))});
 }
 return list;
}
// Directions are measured in the tangent frame of the original closed fan.
// Opposed shoulder samples estimate the center elevation from their heights
// and tangents. For a quadratic surface this cancels the curvature term.
function pairedShoulders(g,site,stamp,mark){
 const seed=site.vertex,origin=3*seed,p=g.xyz,n=g.normals,fan=g.inc.subarray(g.offsets[seed],g.offsets[seed+1]);
 let nx=0,ny=0,nz=0;for(const f of fan){nx+=n[3*f]*g.areas[f];ny+=n[3*f+1]*g.areas[f];nz+=n[3*f+2]*g.areas[f];}
 const l=Math.hypot(nx,ny,nz);if(!l)return 0;nx/=l;ny/=l;nz/=l;
 let ux,uy,uz;
 if(Math.abs(nx)<.8){const d=Math.hypot(ny,nz);ux=0;uy=-nz/d;uz=ny/d;}
 else{const d=Math.hypot(nx,nz);ux=nz/d;uy=0;uz=-nx/d;}
 const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux,pitch=site.pitch;
 const slots=24,cost=new Float32Array(slots).fill(Infinity),z=new Float32Array(slots),r=new Float32Array(slots);
 const queue=Array.from(fan);for(const f of queue)mark[f]=stamp;
 for(let j=0;j<queue.length;j++){
  if(queue.length>500)return 0;
  const f=queue[j],k=3*f,a=3*g.idx[k],b=3*g.idx[k+1],c=3*g.idx[k+2];
  const dx=((p[a]+p[b]+p[c])/3-p[origin])/pitch,dy=((p[a+1]+p[b+1]+p[c+1])/3-p[origin+1])/pitch,dz=((p[a+2]+p[b+2]+p[c+2])/3-p[origin+2])/pitch;
  if(dx*dx+dy*dy+dz*dz>35)continue;
  const align=nx*n[k]+ny*n[k+1]+nz*n[k+2];if(align<.12)continue;
  for(let i=0;i<3;i++){const h=g.neighbors[k+i];if(h<0||mark[h]===stamp)continue;mark[h]=stamp;queue.push(h);}
  if(align<.55)continue;
  const x=dx*ux+dy*uy+dz*uz,y=dx*vx+dy*vy+dz*vz,height=dx*nx+dy*ny+dz*nz,rr=Math.hypot(x,y);
  if(rr<1.6||rr>5.7||Math.abs(height)>2.7)continue;
  const sector=(Math.atan2(y,x)+Math.PI)*6/Math.PI,s=Math.min(11,Math.floor(sector)),ring=rr>3.5?1:0,id=12*ring+s;
  const dist=(rr-(ring?4.6:2.65))**2+.80*(sector-s-.5)**2;
  if(dist>=cost[id])continue;
  // nFace·(center -> shoulder) determines its tangent-plane intercept.
  const tangent=(dx*n[k]+dy*n[k+1]+dz*n[k+2])/align;
  cost[id]=dist;z[id]=(height+tangent)*.5;r[id]=rr;
 }
 let h=[];
 for(let ring=0;ring<2;ring++){
  const pairs=[];
  for(let a=0;a<6;a++){
   const i=12*ring+a,j=i+6;if(!r[i]||!r[j])continue;
   pairs.push((z[i]*r[j]+z[j]*r[i])/(r[i]+r[j]));
  }
  if(pairs.length<4)return 0;
  const near=qtile(pairs,.20),median=qtile(pairs,.5);
  if(near<-.15||median<.08)return 0;
  h.push(median);
 }
 return Math.min(...h)/(1+Math.abs(h[0]-h[1]));
}
function spatialOrder(g,list){
 const bins=new Map(),extent=[0,1,2].map(k=>g.bounds[k+3]-g.bounds[k]||1);
 for(const s of list){
  let cell=0;for(let k=0;k<3;k++)cell=cell*24+Math.max(0,Math.min(23,Math.floor(24*(g.xyz[3*s.vertex+k]-g.bounds[k])/extent[k])));
  if(!bins.has(cell))bins.set(cell,[]);bins.get(cell).push(s);
 }
 let rows=[...bins.values()];
 for(const row of rows)row.sort((a,b)=>b.rank-a.rank||a.vertex-b.vertex);
 // Cover separate areas before spending the next tier on denser surfaces.
 const order=[];for(let k=0;rows.length;k++){
  const live=[];for(const row of rows){order.push(row[k]);if(k+1<row.length)live.push(row);}rows=live;
 }
 return order;
}
// In a cluster the fan normal at the lowest vertex can point at a wall.
// Test nearby centers on the same rough sheet too. Only the search is
// extended. Every center must earn its own independent surface evidence.
function candidateOrder(g,raw,ranked,pockets){
 const rough=new Uint8Array(g.vertices),near=new Uint8Array(g.vertices);
 for(const p of pockets||[])for(const f of p.flankRegion||p.region||[]){
  for(const v of ids(g,f))rough[v]=1;
 }
 const primary=[],wide=[],offset=[];
 for(const s of ranked){
  if(!rough[s.vertex]){wide.push(s);continue;}
  primary.push(s);
  for(const f of neighborhood(g,s.vertex,2)||[])for(const v of ids(g,f))near[v]=1;
 }
 for(const s of raw)if(!s.rank&&rough[s.vertex]&&near[s.vertex]){
  s.rank=s.score;offset.push(s);
 }
 const lanes=[primary,offset,wide].map(a=>spatialOrder(g,a)),order=[];
 for(let i=0;i<Math.max(...lanes.map(a=>a.length));i++){
  for(const lane of lanes)if(i<lane.length)order.push(lane[i]);
 }
 return {order,known:new Set(primary.map(s=>s.vertex))};
}
function find(g,options={},progress=()=>{}){
 const raw=screen(g,progress),mark=new Uint32Array(g.faces),ranked=[];
 for(let i=0;i<raw.length;i++){
  if(!(i%2048))progress(.21+.36*i/raw.length,'Gegenüberliegende Schultern an zwei Radien prüfen');
  const s=raw[i],h=pairedShoulders(g,s,i+1,mark);
  if(h>0){s.rank=h*Math.sqrt(s.score);ranked.push(s);}
 }
 const {order,known}=candidateOrder(g,raw,ranked,options.fieldPockets),sites=[],contourSites=[];
 const limit=Math.min(order.length,14000),minSignal=.025+.018*(3-(options.fillSensitivity??1));
 let faces=0,steps=0,limited=limit<order.length;
 for(;steps<limit;steps++){
  if(!(steps%64))progress(.57+.41*steps/Math.max(1,limit),'Unabhängige Flächenanpassungen über dem Muldenboden bestätigen');
  const site=order[steps];
  const cache=new Map(),point=v=>{
   if(!cache.has(v))cache.set(v,Array.from(g.xyz.subarray(3*v,3*v+3)));return cache.get(v);
  };
  const ctx={point,locked:new Set(),work:11000,probes:130000,maxMove:options.maxMove??1};
  const radii=[],sensitivity=options.fillSensitivity??1;
  let promising=false,region=null;
  for(const k of [4,6.3,5.1]){
   const w={};if(!sectorLift(g,site.vertex,site.pitch,ctx,k,minSignal,w))continue;
   radii.push(k);if(promising)continue;
   if(!region){
    region=neighborhood(g,site.vertex,8);if(!region?.length)break;
    ctx.allowed=new Set(region);ctx.selected=new Map(Array.from(region,(f,i)=>[f,i]));ctx.fixed=new Set();
   }
   const colors=new Uint32Array(region.length),trial={current:colors,original:colors,fillSensitivity:sensitivity,maxMove:ctx.maxMove};
   // Discard areas where the unchanged original triangulation cannot carry
   // even a small jointly raised floor. Full locks and final spatial tests
   // are re-evaluated with real colors and all earlier plans in rebuild().
   for(const rings of [3,4,2,5])if(patchAt(g,site,trial,ctx,w,rings,1)||patchAt(g,site,trial,ctx,w,rings,.65)){promising=true;break;}
  }
  if(!radii.length||!region)continue;
  if(!promising&&!known.has(site.vertex)){
   if(contourSites.length<96)contourSites.push({...site,region,radii});else limited=true;
   continue;
  }
  if(faces+region.length>175000){limited=true;break;}
  sites.push({...site,region,radii:known.has(site.vertex)?undefined:radii});faces+=region.length;
  // A second nearby witness may have a different collar. Do not blanket
  // exclude neighboring sites merely because the first one passed a fit.
 }
 progress(1,'Mulden mit gestützten Schultern erfasst');
 return {sites,contourSites,stats:{scannedFaces:g.faces,qualified:raw.length,examined:raw.length,shoulders:ranked.length,fineExamined:steps,sites:sites.length,regionFaces:faces,limited}};
}
// A clean elliptical dish is a plausible design even when it has a backed
// floor and a flat lip. Test observed deficit against smooth coaxial level
// contours, allowing an off-center seed, varying aspect ratio and tilt.
function regularDish(g,evidence){
 const {chart,ref}=evidence,points=new Map();
 for(const f of chart.faces){
  if(dot(normal(g,f),chart.n)<.3)continue;
  for(const v of ids(g,f)){
   if(points.has(v))continue;
   const [x,y,z]=chart.p2(v);if(Math.hypot(x,y)>1.17)continue;
   points.set(v,[x,y,ref.at(x,y)-z]);
  }
 }
 if(!points.size)return true;
 const seed=[...points].reduce((best,item)=>Math.hypot(item[1][0],item[1][1])<Math.hypot(best[1][0],best[1][1])?item:best);
 const initial=Math.max(.012,.13*seed[1][2]);
 const cluster=new Set([seed[0]]),queue=[seed[0]],all=new Set(queue);
 for(let i=0;i<queue.length;i++){
  const v=queue[i];
  for(let j=g.offsets[v];j<g.offsets[v+1];j++)for(const w of ids(g,g.inc[j])){
   const p=points.get(w);if(!p)continue;
   all.add(w);
   if(p[2]>initial&&!cluster.has(w)){cluster.add(w);queue.push(w);}
  }
 }
 const observed=[...all].map(v=>points.get(v)),peak=Math.max(...observed.map(p=>p[2]));
 if(!(peak>.02))return true;
 const floor=[...cluster].map(v=>points.get(v)).filter(p=>p[2]>.10*peak);
 if(floor.length<12)return true;
 // A continuing recessed channel can still have healthy points in every
 // angular sector (on its two lips). Follow the depressed floor itself.
 const exits=floor.filter(p=>Math.hypot(p[0],p[1])>.72&&p[2]>.24*peak)
  .map(p=>{const r=Math.hypot(p[0],p[1]);return [p[0]/r,p[1]/r];});
 if(exits.some((a,i)=>exits.slice(i+1).some(b=>a[0]*b[0]+a[1]*b[1]<-.76)))return true;
 // The slopes of the two faces of a V groove vary predominantly in one
 // direction, including near a part end where one end of the groove is
 // no longer visible in the chart. Discard these developable profiles.
 let uu=0,uv=0,vv=0;
 for(const f of chart.faces){
  const face=ids(g,f);let x=0,y=0,d=0;
  let front=true;for(const v of face){
   const q=points.get(v);if(!q){front=false;break;}x+=q[0]/3;y+=q[1]/3;d+=q[2]/3;
  }
  if(!front||d<.10*peak||!face.some(v=>cluster.has(v)))continue;
  const n=normal(g,f),dn=dot(n,chart.n);if(dn<.42)continue;
  const c=ref.c,du=-dot(n,chart.u)/dn-c[1]-2*c[3]*x-c[4]*y,dv=-dot(n,chart.v)/dn-c[2]-c[4]*x-2*c[5]*y;
  const weight=g.areas[f]*dn;uu+=weight*du*du;uv+=weight*du*dv;vv+=weight*dv*dv;
 }
 const trace=uu+vv;
 if(!trace||(trace-Math.hypot(uu-vv,2*uv))/(2*trace)<.13)return true;
 for(const power of [2,1,1.5,3]){
  const coeff=Round.flankGeometry.fitQuadratic(floor.map(([x,y,d])=>[x,y,(d/peak)**(1/power)]));
  if(!coeff)continue;
  const [a,b,c,xx,xy,yy]=coeff,det=4*xx*yy-xy*xy;
  if(xx>=0||yy>=0||det<=.025)continue;
  const cx=(xy*c-2*yy*b)/det,cy=(xy*b-2*xx*c)/det;
  if(Math.hypot(cx,cy)>1.15)continue;
  const errors=[];
  for(const [x,y,d] of observed){
   const pred=peak*Math.max(0,value(coeff,x,y))**power;
   if(d>.12*peak||pred>.12*peak)errors.push(Math.abs(pred-d)/peak);
  }
  if(errors.length>=12&&qtile(errors,.5)<.065&&qtile(errors,.9)<.17)return true;
 }
 // Straight generators meet at an often unsampled cone tip. The squared
 // distance below that tip is quadratic for elliptical countersinks.
 for(const apex of [1.05,1.30,1.60]){
  const c=Round.flankGeometry.fitQuadratic(floor.map(([x,y,d])=>[x,y,(apex-d/peak)**2]));
  if(!c||c[3]<=0||c[5]<=0||4*c[3]*c[5]-c[4]*c[4]<=.025)continue;
  const errors=[];
  for(const [x,y,d] of observed){
   const pred=peak*Math.max(0,apex-Math.sqrt(Math.max(0,value(c,x,y))));
   if(d>.12*peak||pred>.12*peak)errors.push(Math.abs(pred-d)/peak);
  }
  if(errors.length>=12&&qtile(errors,.5)<.065&&qtile(errors,.9)<.17)return true;
 }
 return false;
}
// R12: connected cross sections in a common tangent chart. The two
// independently fitted R11 reference models remain an upper bound.
// Separate shoulder pairs and the longitudinal end caps must be intact.
// No extrapolation across an unobserved slice, opening or protected face.
function contourProfile(g,w,ctx,unavailable){
 const {chart,ref}=w,knots=[-.60,-.30,0,.30,.60],tol=Math.min(.055,Math.max(.018,1.5*ref.error));
 const read=(x,y)=>{
  const p=chart.sample(x,y);if(!p||unavailable?.has(p[3]))return null;
  const [a,b,z,f]=p,m=ref.c,e=z-value(m,a,b);
  if(Math.abs(e)>tol)return null;
  const dx=m[1]+2*m[3]*a+m[4]*b,dy=m[2]+m[4]*a+2*m[5]*b;
  const n=normal(g,f),alignment=(dot(n,chart.n)-dot(n,chart.u)*dx-dot(n,chart.v)*dy)/Math.hypot(1,dx,dy);
  if(alignment<.85)return null;
  return {e,f};
 };
 for(const angle of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){
  const c=Math.cos(angle),s=Math.sin(angle),at=(a,b)=>[c*a-s*b,s*a+c*b],xy=(x,y)=>[c*x+s*y,-s*x+c*y];
  const support=new Set(),left=new Set(),right=new Set(),rows=[];
  let good=true;
  for(const a of knots){
   const sides=[];
   for(const side of [-1,1]){
    const p=read(...at(a,side*.72)),q=read(...at(a,side*.96));
    if(!p||!q||p.f===q.f||Math.abs(p.e-q.e)>tol){good=false;break;}
    support.add(p.f);support.add(q.f);(side<0?left:right).add(p.f);(side<0?left:right).add(q.f);
    sides.push(Math.min(p.e,q.e));
   }
   if(!good)break;
   if(rows.length&&sides.some((v,i)=>Math.abs(v-rows[rows.length-1][i])>tol)){good=false;break;}
   rows.push(sides);
  }
  if(!good||left.size<5||right.size<5||[...left].some(f=>right.has(f)))continue;
  // A bounded trench has healthy transverse end sections. A continuing
  // groove or a lateral exit must never be treated as a closed basin.
  const ends=[];
  for(const a of [-.94,.94]){
   const end=new Set();
   for(const b of [-.32,0,.32]){
    const p=read(...at(a,b));if(!p){good=false;break;}end.add(p.f);support.add(p.f);
   }
   if(end.size<2)good=false;ends.push(end);
  }
  if(!good||[...ends[0]].some(f=>ends[1].has(f)))continue;
  const target=(x,y)=>{
   const [a,b]=xy(x,y);
   if(Math.abs(a)>.60||Math.abs(b)>.68)return null;
   const t=Math.max(0,Math.min(3.999999999,(a+.60)/.30)),j=Math.floor(t),u=t-j,v=(b/.72+1)*.5;
   const residual=(1-u)*((1-v)*rows[j][0]+v*rows[j][1])+u*((1-v)*rows[j+1][0]+v*rows[j+1][1]);
   const cap=Math.min(...ref.models.map(m=>value(m,x,y)));
   // Only lift toward the lower of the independent reference and the
   // interpolated cross-section. Positive residuals never raise that cap.
   return Math.min(cap,value(ref.c,x,y)+Math.min(0,residual));
  };
  return {target,support,axis:angle,sections:rows.length};
 }
 return null;
}
function patchAt(g,site,opt,ctx,w,ringCount,factor,contour=null){
 const {chart,ref,signal,samples}=w,radius=chart.radius;
 const fan=g.inc.subarray(g.offsets[site.vertex],g.offsets[site.vertex+1]);
 const first=ctx.selected.get(fan[0]),current=opt.current[first],original=opt.original[first];
 if(current===0xffffffff||original===0xffffffff)return null;
 function eligible(f){
  const i=ctx.selected.get(f);
  return f>=0&&i!==undefined&&ctx.allowed.has(f)&&!opt.protectedFaces?.has(f)&&!opt.unavailableSupportFaces?.has(f)&&!contour?.support.has(f)&&
   opt.current[i]===current&&opt.original[i]===original&&dot(normal(g,f),chart.n)>.13&&ids(g,f).every(v=>{
    const p=chart.p2(v);return Math.hypot(p[0],p[1])<.93;
   });
 }
 if(!fan.every(eligible))return null;
 const set=new Set(fan);let fringe=[...fan];
 for(let k=0;k<ringCount;k++){
  const next=[];for(const f of fringe)for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(!set.has(h)&&eligible(h)){set.add(h);next.push(h);}
  }fringe=next;
 }
 const source=[...set];
 const disk=boundaryDisk(g,set);if(!disk)return null;
 const rim=new Set(disk.ring),vertices=[...disk.vertices],local=new Map(vertices.map((v,i)=>[v,i])),moving=[];
 const dirs=new Set(),rough=[];
 const depths=vertices.map(v=>{
  const [x,y,z]=chart.p2(v),height=contour?contour.target(x,y):Math.min(...ref.models.map(c=>value(c,x,y))),d=height===null?0:height-z;
  if(Math.hypot(x,y)>.93)return NaN;
  if(!rim.has(v)&&d>1.3*ref.error){
   const sector=Math.floor((Math.atan2(y,x)+Math.PI)*4/Math.PI)%8;
   if(v!==site.vertex)dirs.add(sector);
  }
  return d;
 });
 if(depths.some(d=>!Number.isFinite(d))||dirs.size<3)return null;
 // At least three sides of the actual floor must show a change of slope.
 // The hollow must recover to the stationary surface around its center.
 for(const f of source)for(const h of g.neighbors.subarray(3*f,3*f+3)){
  if(h>f&&set.has(h))rough.push(dot(normal(g,f),normal(g,h)));
 }
 if(rough.filter(x=>x<.956).length<3)return null;
 const anchors=new Map();
 for(const s of samples){
  if(set.has(s.f)||opt.unavailableSupportFaces?.has(s.f))continue;
  const [x,y,z]=s.p,c=ref.models[1-s.sector%2],e=Math.abs(value(c,x,y)-z);
  if(e>.053)continue;
  const dx=c[1]+2*c[3]*x+c[4]*y,dy=c[2]+c[4]*x+2*c[5]*y;
  const align=(dot(s.n,chart.n)-dot(s.n,chart.u)*dx-dot(s.n,chart.v)*dy)/Math.hypot(1,dx,dy);
  if(align<.85)continue;
  const old=anchors.get(s.sector);if(!old||e<old.e)anchors.set(s.sector,{f:s.f,e});
 }
 if(anchors.size<12)return null;
 for(let i=0;i<8;i++)if(!anchors.has(i)&&!anchors.has(i+8))return null;
 const delta=vertices.map((v,i)=>{
  if(rim.has(v)||ctx.fixed.has(v)||ctx.locked.has(v))return 0;
  const p=chart.p2(v),du=depths[i]-ref.error;
  const width=Math.min(...disk.ring.map(r=>{const q=chart.p2(r);return Math.hypot(p[0]-q[0],p[1]-q[1]);}));
  const blend=Math.min(1,width/.31),distance=factor*radius*Math.max(0,du)*blend*blend*(3-2*blend);
  if(distance>0)moving.push(v);return distance;
 });
 if(moving.length<3||Math.max(...delta)>opt.maxMove||delta[local.get(site.vertex)]<Math.max(1.05*ref.error,.15*signal)*radius)return null;
 const verts=vertices.map((v,i)=>ctx.point(v).map((x,k)=>Math.fround(x+chart.n[k]*delta[i])));
 const keys=vertices.map((v,i)=>delta[i]>0?-1:v),children=source.map(f=>Array.from(ids(g,f),v=>local.get(v)));
 const max=Math.max(...vertices.map((v,i)=>Math.hypot(...verts[i].map((x,k)=>x-ctx.point(v)[k]))));if(max>opt.maxMove)return null;
 const patch={chart,set,verts,children,keys,parents:source,max,depth:signal*radius,deepest:delta[local.get(site.vertex)]};
 const score=patchContinuity(g,patch,true);if(!Number.isFinite(score))return null;
 return {patch,score,anchors:[...new Set([...Array.from(anchors.values(),s=>s.f),...(contour?.support||[])])]};
}
function rebuild(g,site,opt){
 // Limit total work per object as well as work on any individual floor.
 // Keep the remaining allowances across successes and early rejections.
 const total=opt.fieldBudget||{};
 total.sites??=1600;total.candidates??=6000;total.walk??=24000000;
 total.rays??=180000000;total.contact??=96000000;
 if(total.sites--<=0||total.candidates<=0||total.walk<=0||total.rays<=0||total.contact<=0){
  total.limited=total.exhausted=true;return null;
 }
 const fan=g.inc.subarray(g.offsets[site.vertex],g.offsets[site.vertex+1]);
 if(fan.some(f=>opt.protectedFaces?.has(f)||opt.unavailableSupportFaces?.has(f)))return null;
 const edgeCache=total.edgeCache??=new Map();if(edgeCache.size>60000)edgeCache.clear();
 const ctx=automaticContext(g,site.region,opt,edgeCache);if(!ctx)return null;
 ctx.maxMove=opt.maxMove;
 const best=[];
 for(const scale of site.radii||[4,6.3,5.1]){
  const w={};if(!sectorLift(g,site.vertex,site.pitch,ctx,scale,.025+.018*(3-(opt.fillSensitivity??1)),w))continue;
  if(regularDish(g,w))return null;
  for(const r of [2,3,4,5])for(const fraction of [1,.65]){
   const candidate=patchAt(g,site,opt,ctx,w,r,fraction);
   if(candidate){candidate.merit=candidate.patch.deepest/(1+candidate.score/100);best.push(candidate);}
  }
 }
 best.sort((a,b)=>b.merit-a.merit||a.score-b.score);
 const walk=Math.min(total.walk,180000),rays=Math.min(total.rays,3000000),contact=Math.min(total.contact,ctx.contact.left);
 const budget={walk,rays:{left:rays}};ctx.contact.left=contact;
 try{
  for(const {patch,anchors} of best){
   if(budget.walk<=0||budget.rays.left<=0||ctx.contact.left<=0||ctx.audit<=0)break;
   if(total.candidates<=0){total.limited=total.exhausted=true;break;}
   total.candidates--;
   const witnesses=new Set(anchors);
   if(!Foot.verifyBackedDisk(g,[...patch.set],site.region,patch.chart.n,budget,witnesses))continue;
   if(opt.unavailableSupportFaces&&[...witnesses].some(f=>opt.unavailableSupportFaces.has(f))||!valid(g,patch,ctx))continue;
   try{
    const fit=checkedAutomaticPatch(g,site.region,opt,ctx,patch);if(!fit)continue;
    fit.supportFaces=Uint32Array.from(witnesses).sort();fit.stats.fieldPatches=1;return fit;
   }catch(e){if(!e.pocketValidation)throw e;if(/limit|budget/i.test(e.message))total.limited=true;}
  }
 }finally{
  total.walk-=walk-budget.walk;total.rays-=rays-budget.rays.left;total.contact-=contact-ctx.contact.left;
  if(budget.walk<=0||budget.rays.left<=0||ctx.contact.left<=0||ctx.audit<=0||ctx.work<=0||ctx.probes<=0)total.limited=true;
 }
 return null;
}
// A separate bounded second pass, after R11 has reserved its accepted
// sources and witnesses. Every accepted contour is still a connected disk
// with its original triangulation, exact seam and original face parents.
function rebuildContour(g,site,opt){
 const total=opt.contourBudget||{};
 const counts=total.reasons??={};const reject=k=>{counts[k]=(counts[k]||0)+1;};
 total.sites??=96;total.charts??=192;total.candidates??=192;
 total.walk??=2400000;total.rays??=18000000;total.contact??=9600000;
 total.fitWork??=600000;total.fitProbes??=12000000;
 const stop=()=>total.sites<=0||total.charts<=0||total.candidates<=0||total.walk<=0||total.rays<=0||total.contact<=0||total.fitWork<=0||total.fitProbes<=0;
 if(stop()){total.limited=total.exhausted=true;reject('budget');return null;}total.sites--;reject('sites');
 const fan=g.inc.subarray(g.offsets[site.vertex],g.offsets[site.vertex+1]);
 if(!fan.length||fan.some(f=>opt.protectedFaces?.has(f)||opt.unavailableSupportFaces?.has(f))){reject('reservedFan');return null;}
 const edgeCache=total.edgeCache??=new Map();if(edgeCache.size>60000)edgeCache.clear();
 const ctx=automaticContext(g,site.region,opt,edgeCache);if(!ctx){reject('context');return null;}
 ctx.maxMove=opt.maxMove;
 const walk=Math.min(total.walk,180000),rays=Math.min(total.rays,3000000),contact=Math.min(total.contact,ctx.contact.left);
 const budget={walk,rays:{left:rays}};ctx.contact.left=contact;
 const fitWork=Math.min(total.fitWork,20000),fitProbes=Math.min(total.fitProbes,220000);
 ctx.work=fitWork;ctx.probes=fitProbes;
 try{
  for(const scale of [6.3,8,5.1]){
   if(total.charts<=0||ctx.work<=0||ctx.probes<=0)break;
   total.charts--;reject('charts');const w={};
   if(!sectorLift(g,site.vertex,site.pitch,ctx,scale,.025+.018*(3-(opt.fillSensitivity??1)),w)){reject('reference');continue;}
   if(regularDish(g,w)){reject('regularOrChannel');return null;}
   const contour=contourProfile(g,w,ctx,opt.unavailableSupportFaces);
   if(!contour){reject('crossSections');continue;}
   const candidates=[];
   for(const rings of [6,5,4,3])for(const fraction of [1,.65]){
    const candidate=patchAt(g,site,opt,ctx,w,rings,fraction,contour);
    if(candidate)candidates.push(candidate);else reject('diskOrColorOrSeam');
   }
   // More supported source area first; then lower seam error.
   candidates.sort((a,b)=>b.patch.set.size-a.patch.set.size||a.score-b.score);
   for(const {patch,anchors} of candidates){
    if(total.candidates<=0||budget.walk<=0||budget.rays.left<=0||ctx.contact.left<=0||ctx.audit<=0)break;
    total.candidates--;reject('candidates');
    const witnesses=new Set(anchors);
    if(!Foot.verifyBackedDisk(g,[...patch.set],site.region,patch.chart.n,budget,witnesses)){reject('rearWall');continue;}
    if(opt.unavailableSupportFaces&&[...witnesses].some(f=>opt.unavailableSupportFaces.has(f))){reject('supportConflict');continue;}
    if(!valid(g,patch,ctx)){reject('contactOrSweep');continue;}
    try{
     const fit=checkedAutomaticPatch(g,site.region,opt,ctx,patch);if(!fit){reject('finalColorOrSeam');continue;}
     fit.supportFaces=Uint32Array.from(witnesses).sort();fit.stats.fieldPatches=1;fit.stats.contourSections=contour.sections;reject('validated');return fit;
    }catch(e){if(!e.pocketValidation)throw e;reject('finalValidation');if(/limit|budget/i.test(e.message))total.limited=true;}
   }
  }
 }finally{
  total.walk-=walk-budget.walk;total.rays-=rays-budget.rays.left;total.contact-=contact-ctx.contact.left;
  total.fitWork-=fitWork-ctx.work;total.fitProbes-=fitProbes-ctx.probes;
  if(stop()||budget.walk<=0||budget.rays.left<=0||ctx.contact.left<=0||ctx.audit<=0||ctx.work<=0||ctx.probes<=0)total.limited=true;
 }
 return null;
}
const api={find,rebuild,rebuildContour,contourProfile};root.SurfaceField214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
