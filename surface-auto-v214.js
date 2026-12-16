/* Group-wide discovery with only local, reversible deformations. */
(function(root){
'use strict';
const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const Tools=root.SurfaceTools214||(typeof require==='function'&&require('./surface-tools-v214.js'));
const axes=12, tileEdge=16, pointLimit=12000;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(x=>x/d);};
const quant=(a,t)=>a.slice().sort((x,y)=>x-y)[Math.floor(t*(a.length-1))];
const point=(g,v)=>[g.xyz[3*v],g.xyz[3*v+1],g.xyz[3*v+2]];
const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const np=(g,f,n)=>g.normals[3*f]*n[0]+g.normals[3*f+1]*n[1]+g.normals[3*f+2]*n[2];
const sameSide=(g,f,h)=>g.normals[3*f]*g.normals[3*h]+g.normals[3*f+1]*g.normals[3*h+1]+g.normals[3*f+2]*g.normals[3*h+2];
function settings(options){
 const sensitivity=options?.fillSensitivity??1,maxMove=options?.maxMove??1;
 if(!Number.isFinite(sensitivity)||sensitivity<0||sensitivity>3||!Number.isFinite(maxMove)||maxMove<=0)throw Error('Ungültige Parameter der Modellreparatur.');
 return {sensitivity,maxMove};
}
// Each fan is visited at its original resolution. Area-weighted normals
// distinguish convex details from local inward curvature without a color cue.
function screen(g,sensitivity,progress,collector){
 const score=new Float32Array(g.vertices),pitch=new Float32Array(g.vertices),p=g.xyz;
 const threshold=.085*Math.exp(-.96*sensitivity)+.0045;
 for(let v=0;v<g.vertices;v++){
  if((v&16383)===0)progress(.28*v/g.vertices,'Alle Originalflächen auf lokale Vertiefungen prüfen');
  const from=g.offsets[v],end=g.offsets[v+1],degree=end-from;
  if(degree<4||degree>36)continue;
  const x=p[3*v],y=p[3*v+1],z=p[3*v+2];
  let nx=0,ny=0,nz=0,dx=0,dy=0,dz=0,perimeter=0,short=Infinity,long=0;
  let closed=true;
  for(let j=from;j<end;j++){
   const f=g.inc[j],k=3*f,s=g.idx[k]===v?0:g.idx[k+1]===v?1:2;
   if(g.neighbors[k+s]<0||!g.areas[f]){closed=false;break;}
   const b=3*g.idx[k+(s+1)%3],ex=p[b]-x,ey=p[b+1]-y,ez=p[b+2]-z,l=Math.sqrt(ex*ex+ey*ey+ez*ez);
   short=Math.min(short,l);long=Math.max(long,l);perimeter+=l;
   dx+=ex;dy+=ey;dz+=ez;
   const a=g.areas[f];nx+=a*g.normals[k];ny+=a*g.normals[k+1];nz+=a*g.normals[k+2];
  }
  if(!closed||short<.055*long||!perimeter)continue;
  const s=(dx*nx+dy*ny+dz*nz)/(perimeter*Math.sqrt(nx*nx+ny*ny+nz*nz));
  if(collector)collector.consider(v,s,perimeter/degree);
  if(s>threshold){score[v]=s;pitch[v]=perimeter/degree;}
 }
 // Round-robin spatial buckets prevent a high-detail object or early face
 // numbering from consuming the entire independent-fit allowance.
 const bins=new Map(),extent=[0,1,2].map(k=>g.bounds[k+3]-g.bounds[k]||1);
 let candidates=0;
 for(let v=0;v<score.length;v++)if(score[v]){
  let dominant=true;
  for(let j=g.offsets[v];dominant&&j<g.offsets[v+1];j++)for(let k=0;k<3;k++){
   const w=g.idx[3*g.inc[j]+k];if(score[w]>score[v]||score[w]===score[v]&&w<v){dominant=false;break;}
  }
  if(!dominant)continue;
  let tile=0;for(let k=0;k<3;k++)tile=tile*tileEdge+Math.max(0,Math.min(tileEdge-1,Math.floor(tileEdge*(p[3*v+k]-g.bounds[k])/extent[k])));
  if(!bins.has(tile))bins.set(tile,[]);bins.get(tile).push(v);candidates++;
 }
 const rows=[...bins].sort((a,b)=>a[0]-b[0]).map(b=>b[1].sort((a,b)=>score[b]-score[a]||a-b));
 const order=new Uint32Array(candidates);let offset=0,active=rows;
 for(let n=0;active.length;n++){
  const more=[];for(const row of active){order[offset++]=row[n];if(n+1<row.length)more.push(row);}active=more;
 }
 return {order,pitch,candidates};
}
const row=(x,y)=>[1,x,y,x*x,x*y,y*y];
const val=(c,x,y)=>c[0]+c[1]*x+c[2]*y+c[3]*x*x+c[4]*x*y+c[5]*y*y;
function solve(samples){
 const m=new Float64Array(42);
 for(const s of samples){
  const [x,y,z]=s.p,b=row(x,y),w=s.weight??1;
  for(let i=0;i<6;i++){for(let j=0;j<6;j++)m[i*7+j]+=w*b[i]*b[j];m[i*7+6]+=w*b[i]*z;}
 }
 for(let i=0;i<6;i++){
  let h=i;for(let j=i+1;j<6;j++)if(Math.abs(m[j*7+i])>Math.abs(m[h*7+i]))h=j;
  if(Math.abs(m[7*h+i])<1e-5*samples.length)return null;
  if(h!==i)for(let k=i;k<=6;k++){const a=m[7*i+k];m[7*i+k]=m[7*h+k];m[7*h+k]=a;}
  const d=m[7*i+i];for(let k=i;k<=6;k++)m[7*i+k]/=d;
  for(let j=0;j<6;j++)if(j!==i){const w=m[7*j+i];for(let k=i;k<=6;k++)m[7*j+k]-=w*m[7*i+k];}
 }
 return [m[6],m[13],m[20],m[27],m[34],m[41]];
}
// A pinched vertex can have multiple closed fans despite every ordinary
// edge having exactly two incident faces. Never cross or displace its fans.
function singleFan(g,v){
 const start=g.inc[g.offsets[v]],degree=g.offsets[v+1]-g.offsets[v];
 let f=start;
 for(let step=1;step<=degree;step++){
  const i=3*f,s=g.idx[i]===v?0:g.idx[i+1]===v?1:2;
  f=g.neighbors[i+s];
  if(f<0)return false;
  if(f===start)return step===degree;
 }
 return false;
}
// A uniformly sloped radial fan at a pole is the tessellation of a cone.
// This also protects very coarse countersinks whose only intermediate ring
// lies entirely inside the first shoulder sample.
function conicalPole(g,id){
 const start=g.offsets[id],end=g.offsets[id+1];
 if(end-start<8)return false;
 const normal=[0,0,0],origin=point(g,id),slopes=[],radii=[];
 for(let j=start;j<end;j++){
  const f=g.inc[j];for(let k=0;k<3;k++)normal[k]+=g.normals[3*f+k]*g.areas[f];
 }
 const n=unit(normal);
 for(let j=start;j<end;j++){
  const f=g.inc[j],i=3*f,s=g.idx[i]===id?0:g.idx[i+1]===id?1:2;
  const d=point(g,g.idx[i+(s+1)%3]).map((x,k)=>x-origin[k]),z=dot(d,n),r=Math.sqrt(Math.max(0,dot(d,d)-z*z));
  if(!r||z<=0)return false;slopes.push(z/r);radii.push(r);
 }
 const slope=quant(slopes,.5);
 return slope>.07&&quant(slopes,.9)-quant(slopes,.1)<.16*slope+.02&&quant(radii,.9)<1.45*quant(radii,.1);
}
// Verify that the observed floor, not just its collar, supports a disk.
// A bore leaves missing rays. A continuing groove stays depressed at both
// ends of an axis; depression on a single flank is allowed.
function floorProfile(g,faces,origin,n,u,v,radius,models,h,sigma){
 const tris=[];
 for(const {f} of faces){
  if(np(g,f,n)<.38)continue;
  const p=[];
  for(let k=0;k<3;k++){
   const d=point(g,g.idx[3*f+k]).map((x,j)=>(x-origin[j])/radius);
   p.push([dot(d,u),dot(d,v),dot(d,n)]);
  }
  const [a,b,c]=p,x=b[0]-a[0],y=b[1]-a[1],xx=c[0]-a[0],yy=c[1]-a[1],det=x*yy-y*xx;
  if(det>1e-10)tris.push({a,b,c,x,y,xx,yy,det});
 }
 function depth(x,y){
  let z;
  for(const t of tris){
   const dx=x-t.a[0],dy=y-t.a[1],b=(dx*t.yy-dy*t.xx)/t.det,c=(t.x*dy-t.y*dx)/t.det;
   if(b>=-1e-6&&c>=-1e-6&&b+c<=1.000001){
    const sample=t.a[2]+b*(t.b[2]-t.a[2])+c*(t.c[2]-t.a[2]);
    if(z!==undefined&&Math.abs(z-sample)>.012)return null;
    z=sample;
   }
  }
  return z===undefined?null:Math.min(...models.map(c=>val(c,x,y)))-z;
 }
 const continuing=[];
 for(let j=0;j<20;j++){
  const a=2*Math.PI*j/20,x=Math.cos(a),y=Math.sin(a);
  const mid=depth(.43*x,.43*y),far=depth(.68*x,.68*y);
  if(mid===null||far===null)return false;
  continuing.push(mid>Math.max(.45*h,1.15*sigma)&&far>Math.max(.28*h,1.15*sigma));
 }
 return !continuing.some((on,j)=>on&&[-1,0,1].some(k=>continuing[(j+10+k)%20]));
}
function inspect(g,seed,radius,opt,mark,stamp){
 const origin=point(g,seed),queue=[],neighbors=g.neighbors,idx=g.idx,xyz=g.xyz,faces=[];
 for(let j=g.offsets[seed];j<g.offsets[seed+1];j++){const f=g.inc[j];queue.push(f);mark[f]=stamp;}
 const normal=[0,0,0],limit=radius*radius*1.50;
 for(let j=0;j<queue.length;j++){
  if(queue.length>550)return;
  const f=queue[j],a=3*idx[3*f],b=3*idx[3*f+1],c=3*idx[3*f+2];
  const x=(xyz[a]+xyz[b]+xyz[c])/3-origin[0],y=(xyz[a+1]+xyz[b+1]+xyz[c+1])/3-origin[1],z=(xyz[a+2]+xyz[b+2]+xyz[c+2])/3-origin[2];
  const ds=x*x+y*y+z*z;if(ds>limit)continue;
  faces.push({f,x,y,z});
  for(let k=0;k<3;k++)normal[k]+=g.normals[3*f+k]*g.areas[f];
  for(let k=0;k<3;k++){
   const h=neighbors[3*f+k];if(h<0)return; // The surrounding chart must not end on an opening.
   if(mark[h]===stamp)continue;mark[h]=stamp;
   if(sameSide(g,f,h)>.62)queue.push(h);
  }
 }
 if(faces.length<28)return;
 const n=unit(normal),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),v=cross(n,u);
 for(let j=g.offsets[seed];j<g.offsets[seed+1];j++)if(np(g,g.inc[j],n)<.42)return;
 const rings=[Array(axes),Array(axes)],inner=new Set();
 for(const s of faces){
  const {f,x,y,z}=s,d=[x/radius,y/radius,z/radius],p=[dot(d,u),dot(d,v),dot(d,n)],r=Math.hypot(p[0],p[1]),alignment=np(g,f,n);
  if(r<.70&&alignment>.32)for(let k=0;k<3;k++)inner.add(idx[3*f+k]);
  if(r<.51||r>1.17||alignment<.56||Math.abs(p[2])>.78)continue;
  const layer=r<.85?0:1,angle=(Math.atan2(p[1],p[0])+Math.PI)*axes/(2*Math.PI),sector=Math.min(axes-1,Math.floor(angle));
  const dist=(r-(layer?.99:.67))**2+.10*(angle-sector-.5)**2;
  const old=rings[layer][sector];if(!old||dist<old.dist)rings[layer][sector]={f,p,dist,sector};
 }
 const samples=rings.flat().filter(Boolean);
 const models=[],errors=[];
 for(let parity=0;parity<2;parity++){
  const train=samples.filter(s=>(s.sector&1)===parity),hold=samples.filter(s=>(s.sector&1)!==parity);
  if(train.length<10||new Set(train.map(s=>s.sector)).size<6)return;
  const c=solve(train);if(!c||Math.hypot(c[1],c[2])>.8||Math.abs(c[3]+c[5])+Math.hypot(c[3]-c[5],c[4])>1.55)return;
  const err=[],good=new Set();
  for(const {p:[x,y,z],f,sector} of hold){
   const e=Math.abs(val(c,x,y)-z),dx=c[1]+2*c[3]*x+c[4]*y,dy=c[2]+c[4]*x+2*c[5]*y;
   const cos=(np(g,f,n)-dx*np(g,f,u)-dy*np(g,f,v))/Math.sqrt(1+dx*dx+dy*dy);
   err.push(e);if(e<.045&&cos>.88)good.add(Math.floor(sector/3));
  }
  if(good.size!==4)return;models.push(c);errors.push(quant(err,.65));
 }
 const h=Math.min(models[0][0],models[1][0]),sigma=Math.max(.004,Math.abs(models[0][0]-models[1][0]),...errors);
 const min=.065*Math.exp(-.64*opt.sensitivity)+.008;
 if(h<min||h<2.8*sigma||h>.48||h*radius>opt.maxMove)return;
 // A contiguous quadrant may be affected in both alternating fits.
 for(let quadrant=0;quadrant<4;quadrant++){
  const c=solve(samples.filter(s=>Math.floor(s.sector/3)!==quadrant));
  if(!c||Math.abs(c[0]-h)>Math.max(.022,1.5*sigma))return;
 }
 const points=[],directions=[],radial=[];
 for(const id of inner){
  const d=point(g,id).map((w,k)=>(w-origin[k])/radius),x=dot(d,u),y=dot(d,v),z=dot(d,n),r=Math.hypot(x,y);
  if(r>.67)continue;
  const l=Math.min(val(models[0],x,y),val(models[1],x,y))-z;
  if(r>.18&&r<.65)radial.push({r,z,l});
  if(l<Math.max(1.25*sigma,.10*h))continue;
  points.push({id,l,r});if(id!==seed&&r>.08)directions.push([x/r,y/r]);
 }
 if(points.length<4||!directions.some(a=>directions.some(b=>a[0]*b[0]+a[1]*b[1]<-.1)))return;
 // Protect a machined cone: radial generators extrapolate linearly to the
 // tip. A flat-bottomed manufactured pocket lacks resolved sloping floor
 // samples on both sides, or a full, smoothly connected outer collar.
 const slopes=radial.filter(p=>p.r>.20).map(p=>p.z/p.r);
 if(slopes.length>=7&&quant(slopes,.15)>.07&&quant(slopes,.85)-quant(slopes,.15)<.17*quant(slopes,.5)+.028)return;
 if(points.some(p=>conicalPole(g,p.id))||!floorProfile(g,faces,origin,n,u,v,radius,models,h,sigma))return;
 return {points,n,h,sigma,radius};
}
// A wide collar can sit on the opposite side of a gentle shoulder. When
// stationary points also resolve a closer local surface, use its lower
// estimate as an upper bound. These independent fits can only reduce a step.
function localCeiling(g,v,target,proposed){
 const origin=point(g,v),normal=[0,0,0];
 for(let j=g.offsets[v];j<g.offsets[v+1];j++){
  const f=g.inc[j];for(let k=0;k<3;k++)normal[k]+=g.normals[3*f+k]*g.areas[f];
 }
 const n=unit(normal),u=unit(cross(Math.abs(n[0])<.7?[1,0,0]:[0,1,0],n)),w=cross(n,u);
 const delta=target.map((x,k)=>x-origin[k]),rise=dot(delta,n);
 if(rise<=0)return null;
 const visited=new Set([v]),bands=[];let frontier=[v];
 for(let depth=1;depth<=4;depth++){
  const next=[];
  for(const a of frontier)for(let j=g.offsets[a];j<g.offsets[a+1];j++){
   const f=g.inc[j];if(np(g,f,n)<.50)continue;
   for(let k=0;k<3;k++){const b=g.idx[3*f+k];if(visited.has(b))continue;
    visited.add(b);if(visited.size>240)return target;
    if(singleFan(g,b))next.push(b);
   }
  }
  bands.push(next.filter(b=>!proposed.has(b)));frontier=next;
 }
 const ceilings=[];
 for(const start of [1,2]){
  const support=bands[start].concat(bands[start+1]);
  if(support.length<16)continue;
  const samples=support.map(b=>{
   const d=point(g,b).map((x,k)=>x-origin[k]),x=dot(d,u),y=dot(d,w);
   return {p:[x,y,dot(d,n)],r:Math.hypot(x,y),sector:Math.min(7,Math.floor((Math.atan2(y,x)+Math.PI)*4/Math.PI))};
  });
  const radius=quant(samples.map(s=>s.r),.65);
  if(!radius||new Set(samples.map(s=>s.sector)).size<8)continue;
  for(const s of samples)s.p=s.p.map(x=>x/radius);
  const estimates=[],noise=[];
  for(const parity of [0,1]){
   const train=samples.filter(s=>s.sector%2===parity),hold=samples.filter(s=>s.sector%2!==parity);
   if(train.length<7)break;
   let c;for(let pass=0;pass<3;pass++){
    c=solve(train);if(!c)break;
    const residual=train.map(({p:[x,y,z]})=>Math.abs(val(c,x,y)-z)),mad=quant(residual,.5);
    train.forEach((s,j)=>{s.weight=Math.min(1,Math.max(.001,2*mad)/Math.max(1e-10,residual[j]));});
   }
   if(!c||Math.hypot(c[1],c[2])>.9)break;
   const err=quant(hold.map(({p:[x,y,z]})=>Math.abs(val(c,x,y)-z)),.65);
   if(err>.027)break;
   estimates.push(c[0]*radius);noise.push(err*radius);
  }
  if(estimates.length===2&&Math.abs(estimates[0]-estimates[1])<.03*radius)
   ceilings.push(Math.min(...estimates)-Math.min(...noise));
 }
 if(!ceilings.length)return target;
 const cap=Math.min(...ceilings);
 if(cap<=0)return null;
 return rise<=cap?target:origin.map((x,k)=>Math.fround(x+delta[k]*(cap/rise)));
}
function affected(g,moves){
 const faces=new Set();for(const v of moves.keys())for(let j=g.offsets[v];j<g.offsets[v+1];j++)faces.add(g.inc[j]);
 return Uint32Array.from(faces).sort();
}
function scanPoints(g,options,progress,collector){
 const opt=settings(options),{order,pitch,candidates}=screen(g,opt.sensitivity,progress,collector),moves=new Map(),mark=new Uint32Array(g.faces);
 let stamp=0,examined=0,sites=0,skippedRegions=0;const filled=new Set();
 const scales=opt.sensitivity>2?[4.4,6.3,3.2,8.3,5.25]:[4.4,6.3,3.2];
 for(const seed of order){
  if(examined%Math.max(64,Math.ceil(order.length/140))===0)progress(.28+.71*examined/Math.max(1,order.length),'Kandidaten mit unabhängigen Schulterflächen prüfen');
  examined++;
  if(filled.has(seed)||!singleFan(g,seed))continue;
  for(const s of scales){
   const patch=inspect(g,seed,s*pitch[seed],opt,mark,++stamp);
   if(!patch)continue;
   const {points,n,h,sigma,radius}=patch;
   if(moves.size+points.length>pointLimit){skippedRegions++;break;}
   for(const p of points){
    const from=g.offsets[p.id],end=g.offsets[p.id+1];
    let safe=true;for(let j=from;j<end;j++){
     const f=g.inc[j];if(np(g,f,n)<.38||g.neighbors[3*f]<0||g.neighbors[3*f+1]<0||g.neighbors[3*f+2]<0){safe=false;break;}
    }
    if(!safe||moves.has(p.id)||!singleFan(g,p.id))continue;
    const source=point(g,p.id),d=Math.min(h*1.2,p.l-sigma)*radius*smooth((.74-p.r)/.30);
    if(!(d>0&&d<=opt.maxMove))continue;
    const target=source.map((x,k)=>Math.fround(x+d*n[k]));
    if(Math.hypot(...target.map((x,k)=>x-source[k]))>opt.maxMove)continue;
    moves.set(p.id,target);filled.add(p.id);
   }
   sites++;break;
  }
 }
 const proposed=new Set(moves.keys());let ceilingLimited=0;
 for(const [v,target] of moves){
  const next=localCeiling(g,v,target,proposed);
  if(next!==target){ceilingLimited++;if(next)moves.set(v,next);else moves.delete(v);}
 }
 const faces=affected(g,moves);
 const stats={totalFaces:g.faces,scannedFaces:g.faces,candidateVertices:candidates,examinedVertices:examined,remainingCandidates:candidates-examined,
  limited:skippedRegions>0,skippedRegions,ceilingLimited,proposedVertices:moves.size,detectedRegions:sites};
 progress(1,'Punktkorrekturen geprüft');
 return {faces,moves,stats,options:opt,order:options.deep&&options.solid&&options.contour&&(options.toolStrengths?.reconstruct??1)>0?order:undefined};
}
function scan(g,options,progress=()=>{}){
 const start=performance.now(),strengths=Tools.profile(options),opt=settings(options);
 const collector=strengths.fill?Tools.collector(g,options):null;
 const result=strengths.fill?scanPoints(g,options,(p,stage)=>progress(.55*p,stage),collector):
  {moves:new Map(),options:opt,stats:{totalFaces:g.faces,scannedFaces:g.faces,limited:false}};
 result.strengths=strengths;
 if(strengths.fill>0&&strengths.fill<1){
  for(const [v,goal] of result.moves){
   const origin=point(g,v),q=origin.map((x,k)=>Math.fround(x+strengths.fill*(goal[k]-x)));
   if(q.every((x,k)=>x===origin[k]))result.moves.delete(v);else result.moves.set(v,q);
  }
 }
 if(strengths.smooth||strengths.remove){
  const report=(p,stage)=>progress(.55+.15*p,stage);
  const detected=collector?collector.finish(report):Tools.features(g,options,report);
  result.tools=new Map();
  for(const [v,q] of detected.moves)if(!result.moves.has(v)){
   result.moves.set(v,q);result.tools.set(v,detected.tools.get(v));
  }
  result.stats.featureSearch=detected.stats;
  result.stats.limited||=!!detected.stats.limited;
 }
 let found={pockets:[],stats:{limited:false}},groove;
 if(strengths.reconstruct){
  const finder=root.SurfacePockets214||(typeof require==='function'&&require('./surface-pockets-v214.js'));
  groove=root.SurfaceGroove214||(typeof require==='function'&&require('./surface-groove-v214.js'));
  found=finder.find(g,options,(p,stage)=>progress(.70+.18*p,stage));
 }
 // Reserve the original pocket evidence before spending the remaining budget
 // on wider collars. A new search may not evict an otherwise eligible R8 disk.
 const pockets=[];let sourceCount=0,limitedCollars=0;
 for(const p of found.pockets){
  if(pockets.length>=256||sourceCount+p.region.length>120000)break;
  pockets.push(p);sourceCount+=p.region.length;
 }
 for(const p of pockets){
  const region=groove.region(g,p);
  if(!region?.length||region.length<=p.region.length)continue;
  const extra=region.length-p.region.length;
  if(sourceCount+extra>120000){limitedCollars++;continue;}
  sourceCount+=extra;p.baseRegion=p.region;p.region=region;
 }
 const faces=new Set(affected(g,result.moves));
 for(const pocket of pockets)for(const f of pocket.region)faces.add(f);
 // The second flank may stand across a crease on the same connected sheet.
 // Its color evidence is separate from the stationary collar used by R9.
 const flank=pockets.length&&(root.SurfaceFlank214||(typeof require==='function'&&require('./surface-flank-v214.js')));
 let flankCount=0;
 for(const pocket of pockets){
  const region=flank.region(g,pocket);
  if(!region?.length)continue;
  if(flankCount+region.length>450000){limitedCollars++;continue;}
  flankCount+=region.length;pocket.flankRegion=region;
  for(const f of region)faces.add(f);
 }
 if(strengths.reconstruct){
  const field=root.SurfaceField214||(typeof require==='function'&&require('./surface-field-v214.js'));
  const search=field.find(g,{...options,fieldPockets:pockets},(p,stage)=>progress(.88+.12*p,stage));
  result.fieldSites=[];
  let stored=0;
  for(const site of search.sites){
   if(stored+site.region.length>180000){limitedCollars++;continue;}
   result.fieldSites.push(site);stored+=site.region.length;
   for(const f of site.region)faces.add(f);
  }
  result.contourSites=[];
  let contourStored=0;
  // The standard UI retains the R11 field pass. Only the additional
  // five-section search belongs to the R12 development path.
  for(const site of options.deep===false?[]:[...(search.contourSites||[]),...result.fieldSites]){
   if(result.contourSites.length>=96||contourStored+site.region.length>40000){limitedCollars++;continue;}
   result.contourSites.push(site);contourStored+=site.region.length;
   for(const f of site.region)faces.add(f);
  }
  result.stats.fieldSearch=search.stats;
  result.stats.limited||=search.stats.limited;
 }
 if(options.deep){
  const depth=root.SurfaceDepth214||(typeof require==='function'&&require('./surface-depth-v214.js'));
  const seeds=(result.fieldSites||[]).map(s=>g.inc[g.offsets[s.vertex]]);
  result.stats.searchMs=performance.now()-start;
  result.depth=depth.prepare(g,seeds,null,(p,stage)=>progress(p,stage));
  for(const f of result.depth.faces)faces.add(f);
  result.stats.limited||=result.depth.stats.limited;
  result.stats.depth=result.depth.stats;
  if(strengths.reconstruct){
   const forms=root.SurfaceReconstruct214||(typeof require==='function'&&require('./surface-reconstruct-v214.js'));
   result.forms=forms.prepare(g,options,progress);
   result.stats.depth.formSearchMs=result.forms.stats.formSearchMs;
   result.stats.limited||=result.forms.stats.limited;
   for(const f of result.forms.faces)faces.add(f);
  }
 }
 result.faces=Uint32Array.from(faces).sort();
 if(result.forms){
  const envelope=root.SurfaceEnvelope214||(typeof require==='function'&&require('./surface-envelope-v214.js'));
  result.envelope=envelope.prepare(g,result.faces,options,(p,s)=>progress(.94*p,s));
  const closure=root.SurfaceClosure214||(typeof require==='function'&&require('./surface-closure-v214.js'));
  result.closure=closure.prepare(g,options,(p,s)=>progress(.94+.055*p,s));
  for(const f of result.closure.faces)faces.add(f);
  result.stats.limited||=result.closure.stats.limited;
  for(const f of result.envelope.faces)faces.add(f);
  if(options.fillHeight>0&&strengths.fill>0){
   progress(.999,'Eingedrückte Flanken und Gegenwände prüfen');
   const {sites,faces:collars,limited}=closure.rimSites(g,opt.sensitivity);
   result.stats.limited||=limited;
   const additional=[...collars].filter(f=>!faces.has(f));
   result.closure.rims={sites,limited,additional};
   for(const f of additional)faces.add(f);
  }
  result.faces=Uint32Array.from(faces).sort();
  result.stats.limited||=result.envelope.limited;
 }
 if(result.depth&&options.solid&&options.contour&&strengths.reconstruct>0){
  const solid=root.SurfaceSolid214||(typeof require==='function'&&require('./surface-solid-v214.js'));
  result.solid=solid.prepare(g,result.depth.tracks,options,(_,s)=>progress(.999,s));
  const joint=root.SurfaceJoint214||(typeof require==='function'&&require('./surface-joint-v214.js'));
  if(joint.collect(g,result.solid.plans,result.solid.faces))result.solid.limited=true;
  // Additional colour evidence is kept out of all older passes by
  // solid.reserve, including when there was no suitable solid profile.
  const free=root.SurfaceFreeform214||(typeof require==='function'&&require('./surface-freeform-v214.js'));
  result.freeform=free.prepare(g,options,(_,s)=>progress(.999,s));
  for(const f of result.freeform.faces)result.solid.faces.add(f);
  result.solid.limited||=result.freeform.stats.limited;
  if(result.order){
   const fair=root.SurfaceFair214||(typeof require==='function'&&require('./surface-fair-v214.js'));
   result.fair=fair.prepare(g,result.order,options,(_,s)=>progress(.999,s));
   for(const f of result.fair.faces)result.solid.faces.add(f);
   result.solid.limited||=result.fair.limited;
   delete result.order;
  }
  result.solid.extra=[...result.solid.faces].filter(f=>!faces.has(f));
  result.stats.limited||=result.solid.limited;
  for(const f of result.solid.extra)faces.add(f);
  result.faces=Uint32Array.from(faces).sort();
 }
 result.stats.limited||=limitedCollars>0;
 result.pockets=pockets;
 result.stats.pocketSearch=found.stats;
 result.stats.pocketFitCandidates=pockets.length;
 result.stats.pocketFitSkipped=found.pockets.length-pockets.length;
 result.stats.limited||=!!found.stats.limited||result.stats.pocketFitSkipped>0;
 progress(1,'Oberfläche und Kratertaschen untersucht');
 return result;
}
function overlaps(a,b){
 return a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2];
}
// Cover all source and destination triangles and the volume between them.
// Disjoint boxes let separately validated patches share a transaction.
function pocketBounds(g,patch){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 function include(xyz,i){
  for(let k=0;k<3;k++){
   b[k]=Math.min(b[k],xyz[i+k]);b[k+3]=Math.max(b[k+3],xyz[i+k]);
  }
 }
 for(const f of patch.replace)for(let k=0;k<3;k++)include(g.xyz,3*g.idx[3*f+k]);
 for(let i=0;i<patch.positions.length;i+=3)include(patch.positions,i);
 return b;
}
function pocketOptions(g,pocket,faces,options,pos,locked,maxMove){
 const localLocks=new Set(),current=new Uint32Array(faces.length),original=new Uint32Array(faces.length);
 for(let i=0;i<faces.length;i++){
  const f=faces[i],j=pos.get(f);
  if(j===undefined)throw Error('Farbbeleg der Kratertasche fehlt.');
  current[i]=options.current[j];original[i]=options.original[j];
  for(let k=0;k<3;k++){const v=g.idx[3*f+k];if(locked.has(v))localLocks.add(v);}
 }
 return {...options,maxMove,strength:1,current,original,lockedVertices:Uint32Array.from(localLocks),pockets:[pocket]};
}
// A diagonal gap on a curved surface can disappear in a world-axis box.
// A strict separating plane through the complete old AND new vertex clouds
// also separates both convex swept volumes, including any hidden folds.
const separatingAxes=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,-1,0],[1,0,1],[1,0,-1],
 [0,1,1],[0,1,-1],[1,1,1],[1,1,-1],[1,-1,1],[-1,1,1]];
function sweptEnvelope(g,patch){
 const sourceVertices=new Set(),sourceFaces=new Set(patch.replace);
 const intervals=separatingAxes.map(()=>[Infinity,-Infinity]),original=separatingAxes.map(()=>[Infinity,-Infinity]);
 for(const f of patch.replace)for(let k=0;k<3;k++)sourceVertices.add(g.idx[3*f+k]);
 function everyPoint(test){
  for(const v of sourceVertices)if(!test(g.xyz,3*v,v))return false;
  for(let i=0;i<patch.positions.length;i+=3)if(!test(patch.positions,i,-1))return false;
  return true;
 }
 everyPoint((xyz,i,id)=>{
  for(let k=0;k<separatingAxes.length;k++){
   const d=separatingAxes[k],v=xyz[i]*d[0]+xyz[i+1]*d[1]+xyz[i+2]*d[2],interval=intervals[k];
   interval[0]=Math.min(interval[0],v);interval[1]=Math.max(interval[1],v);
   if(id>=0){original[k][0]=Math.min(original[k][0],v);original[k][1]=Math.max(original[k][1],v);}
  }
  return true;
 });
 return {sourceVertices,sourceFaces,intervals,original,everyPoint};
}
function independentSweeps(g,a,b,clearance){
 let common;
 function fixedCorner(){
  let shared=-1;
  for(const v of a.sourceVertices)if(b.sourceVertices.has(v)){
   if(shared>=0)return -1;
   shared=v;
  }
  if(shared<0)return -1;
  const fan=g.inc.subarray(g.offsets[shared],g.offsets[shared+1]);
  return [a,b].every(e=>fan.some(f=>!e.sourceFaces.has(f)))?shared:-1;
 }
 function onSide(e,axis,side,v){
  let kept=false;
  const ok=e.everyPoint((p,i,id)=>{
   const x=p[i]-g.xyz[3*v],y=p[i+1]-g.xyz[3*v+1],z=p[i+2]-g.xyz[3*v+2];
   if(x===0&&y===0&&z===0){if(id===-1)kept=true;return id===v||id===-1;}
   const u=axis[0]*x,w=axis[1]*y,t=axis[2]*z;
   return side*(u+w+t)>8*Number.EPSILON*(Math.abs(u)+Math.abs(w)+Math.abs(t));
  });
  return ok&&kept;
 }
 for(let k=0;k<separatingAxes.length;k++){
  const [lo,hi]=a.intervals[k],[min,max]=b.intervals[k];
  const eps=8*Number.EPSILON*Math.max(1,Math.abs(lo),Math.abs(hi),Math.abs(min),Math.abs(max));
  // Closely opposing caps must either preserve their original separation
  // on a common axis or leave clearance for at least the smaller cap's rise.
  if(min-hi>eps||lo-max>eps){
   const forward=min>hi, gap=forward?min-hi:lo-max;
   const oldGap=forward?b.original[k][0]-a.original[k][1]:a.original[k][0]-b.original[k][1];
   if(gap+eps>=oldGap||gap>clearance*Math.hypot(...separatingAxes[k])+eps)return true;
  }
  if(Math.abs(min-hi)>eps&&Math.abs(lo-max)>eps)continue;
  // A shared original seam vertex may stay pinned. Every other original
  // and final corner must be strictly on its own side of the same plane.
  common??=fixedCorner();if(common<0)continue;
  const side=Math.abs(min-hi)<=eps?-1:1,axis=separatingAxes[k];
  if(onSide(a,axis,side,common)&&onSide(b,axis,-side,common))return true;
 }
 return false;
}
function repairPockets(g,scan,options,pos,locked,progress){
 const boxes=[],patches=[],shifts=[],upgrades=[],chosen=new Map();
 const range=options.deep&&options.grooveRange,sections=new Map();
 const groove=range&&(root.SurfaceGroove214||(typeof require==='function'&&require('./surface-groove-v214.js')));
 if(range)groove.accepts(range,null);
 function track(key,index,fit,kind){
  if(!range)return;
  if(!sections.has(key))sections.set(key,[]);
  sections.get(key).push({index,width:fit.grooveWidth,kind});
 }
 let sourceCount=0,childCount=0,maxDisplacement=0,rejected=0,limited=0,grooves=0,opposite=0;
 const pending=scan.pockets||[],maxMove=(options.maxMove??1)*(scan.strengths?.reconstruct??1);
 const round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
 for(const [index,pocket] of pending.entries()){
  progress(.65*index/pending.length,'Kratertasche '+(index+1)+' von '+pending.length+' an ihrer Umgebung prüfen');
  const faces=pocket.region;
  let fit;
  try{
   const rebuild=pocket.baseRegion?round.rebuildPocketAndGroove:round.rebuildPockets;
   fit=rebuild(g,faces,pocketOptions(g,pocket,faces,options,pos,locked,maxMove));
  }catch(e){
   if(!e.pocketValidation)throw e;
   if(/Prüflimit|Prüfbudget/.test(e.message))limited++;
  }
  if(!fit){rejected++;continue;}
  const baseline=fit.baselineFit||fit,patch=baseline.patch,b=pocketBounds(g,patch);
  if(boxes.some(prior=>overlaps(prior,b))){rejected++;continue;}
  if(childCount+patch.parents.length>160000){limited++;rejected++;continue;}
  chosen.set(pocket,patches.length);
  if(fit.baselineFit)upgrades.push({index:patches.length,fit,pocket});
  boxes.push(b);patches.push(patch);shifts.push(baseline.stats.maxDisplacement);sourceCount+=patch.replace.length;childCount+=patch.parents.length;
  maxDisplacement=Math.max(maxDisplacement,baseline.stats.maxDisplacement);
 }
 // Reserve every accepted base disk before extending any of their seams.
 for(const {index,fit,pocket} of upgrades){
  const next=fit.patch,previous=patches[index],b=pocketBounds(g,next);
  if(boxes.some((box,j)=>j!==index&&overlaps(box,b)))continue;
  const children=childCount+next.parents.length-previous.parents.length;
  if(children>160000){limited++;continue;}
  childCount=children;sourceCount+=next.replace.length-previous.replace.length;
  boxes[index]=b;patches[index]=next;shifts[index]=fit.stats.maxDisplacement;grooves+=fit.stats.groovePatches;
  track(pocket,index,fit,'extended');
  maxDisplacement=Math.max(maxDisplacement,fit.stats.maxDisplacement);
 }
 let pocketCount=patches.length;
 const envelopes=new Map(),flankBudget={};
 const replaced=new Set(),supports=new Set();
 for(const p of patches)for(const f of p.replace)replaced.add(f);
 function reserve(fit){
  const p=fit.patch,b=pocketBounds(g,p);
  if(p.replace.some(f=>replaced.has(f))||(fit.supportFaces||[]).some(f=>replaced.has(f))||p.replace.some(f=>supports.has(f)))return false;
  if(childCount+p.parents.length>160000){limited++;return false;}
  let envelope;
  const conflict=boxes.some((box,j)=>{
   const clearance=Math.min(shifts[j],fit.stats.maxDisplacement);
   for(let axis=0;axis<3;axis++)if(box[axis]-b[axis+3]>clearance||b[axis]-box[axis+3]>clearance)return false;
   if(!envelope)envelope=sweptEnvelope(g,p);
   if(!envelopes.has(j))envelopes.set(j,sweptEnvelope(g,patches[j]));
   return !independentSweeps(g,envelopes.get(j),envelope,clearance);
  });
  if(conflict)return false;
  if(envelope)envelopes.set(patches.length,envelope);
  for(const f of p.replace)replaced.add(f);
  for(const f of fit.supportFaces||[])supports.add(f);
  shifts.push(fit.stats.maxDisplacement);patches.push(p);boxes.push(b);sourceCount+=p.replace.length;childCount+=p.parents.length;
  maxDisplacement=Math.max(maxDisplacement,fit.stats.maxDisplacement);
  return true;
 }
 const extra=pending.filter(p=>p.flankRegion?.length);
 for(const [i,pocket] of extra.entries()){
  progress(.65+.22*i/extra.length,'Zweite Rinnenflanke '+(i+1)+' von '+extra.length+' prüfen');
  const flank=root.SurfaceFlank214||(typeof require==='function'&&require('./surface-flank-v214.js'));
  const opts=pocketOptions(g,pocket,pocket.flankRegion,options,pos,locked,maxMove);
  opts.flankBudget=flankBudget;opts.unavailableSupportFaces=replaced;
  const primary=patches[chosen.get(pocket)];
  let fit;
  try{fit=flank.rebuildOppositeFlank(g,pocket.flankRegion,opts,primary?{patch:primary}:null);}
  catch(e){if(!e.pocketValidation)throw e;limited++;continue;}
  if(!fit)continue;
  if(reserve(fit)){opposite++;track(pocket,patches.length-1,fit,'opposite');}
 }
 // A later search must not undo existing point repairs by taking over
 // their wall-probe or triangle neighborhood incidentally. This conservative
 // reservation also covers proposals that may be rejected by the final guard.
 const pointBoxes=[],reservedPoints=new Set();
 if(scan.fieldSites?.length||scan.contourSites?.length||extra.length){
  for(const [v,q] of scan.moves){
   const box=pointEnvelope(g,scan.moves,v,q);
   if(!boxes.some(b=>overlaps(box,b))){pointBoxes.push(box);reservedPoints.add(v);}
  }
 }
 const clearsPointRepairs=fit=>{
  for(const f of fit.supportFaces||[])for(let k=0;k<3;k++)if(reservedPoints.has(g.idx[3*f+k]))return false;
  const box=pocketBounds(g,fit.patch);
  return !pointBoxes.some(b=>overlaps(box,b));
 };
 // Geometrically independent fields run after the previously accepted caps.
 // Their floor, shoulder and wall witnesses belong to the same original mesh.
 let fieldCount=0;
 const sites=scan.fieldSites||[],fieldBudget={};
 for(const [i,site] of sites.entries()){
  if(fieldBudget.exhausted)break;
  progress(.87+.07*i/sites.length,'Weitere Vertiefungen mit ihrer Umgebung vergleichen');
  const field=root.SurfaceField214||(typeof require==='function'&&require('./surface-field-v214.js'));
  const opts=pocketOptions(g,site,site.region,options,pos,locked,maxMove);
  opts.fieldBudget=fieldBudget;opts.unavailableSupportFaces=replaced;opts.protectedFaces=supports;
  let fit;
  try{fit=field.rebuild(g,site,opts);}
  catch(e){if(!e.pocketValidation)throw e;limited++;continue;}
  if(fit&&clearsPointRepairs(fit)&&reserve(fit))fieldCount++;
 }
 let wideCount=0;
 for(const [i,pocket] of extra.entries()){
  if(flankBudget.additionalCharts>=16000){limited++;break;}
  progress(.94+.06*i/extra.length,'Breitere Schultern an verbliebenen Vertiefungen prüfen');
  const flank=root.SurfaceFlank214||(typeof require==='function'&&require('./surface-flank-v214.js'));
  const opts=pocketOptions(g,pocket,pocket.flankRegion,options,pos,locked,maxMove);
  opts.flankBudget=flankBudget;opts.unavailableSupportFaces=replaced;opts.protectedFaces=supports;
  for(const fit of flank.additionalFits(g,pocket.flankRegion,opts)){
   if(clearsPointRepairs(fit)&&reserve(fit)){wideCount++;track(fit,patches.length-1,fit,'wide');}
  }
 }
 let contourCount=0;const contourBudget={reasons:{}};
 const contourReasons=contourBudget.reasons;
 const noteContour=k=>{contourReasons[k]=(contourReasons[k]||0)+1;};
 for(const [i,site] of (scan.contourSites||[]).entries()){
  if(contourBudget.exhausted)break;
  const fan=g.inc.subarray(g.offsets[site.vertex],g.offsets[site.vertex+1]);
  if(!fan.length||fan.some(f=>replaced.has(f)||supports.has(f))){noteContour('reservedFan');continue;}
  progress(1,'Zusammenhängende Konturen an weiteren Querschnitten prüfen');
  const field=root.SurfaceField214||(typeof require==='function'&&require('./surface-field-v214.js'));
  const opts=pocketOptions(g,site,site.region,options,pos,locked,maxMove);
  opts.contourBudget=contourBudget;opts.unavailableSupportFaces=replaced;opts.protectedFaces=supports;
  let fit;try{fit=field.rebuildContour(g,site,opts);}catch(e){if(!e.pocketValidation)throw e;limited++;continue;}
  if(fit){if(!clearsPointRepairs(fit))noteContour('pointConflict');else if(!reserve(fit))noteContour('patchConflict');else{contourCount++;noteContour('accepted');}}
 }
 if(contourBudget.limited)limited++;
 if(fieldBudget.limited)limited++;
 if(flankBudget.limited)limited++;
 // Keep even excluded disks in the complete collision and reservation plan.
 // Removing them here can activate unrelated moves in subsequent stages.
 const withheld=new Set();
 let grooveFiltered=0;
 for(const parts of sections.values()){
  const width=parts.every(p=>p.width>0)?Math.max(...parts.map(p=>p.width)):null;
  if(groove.accepts(range,width))continue;
  grooveFiltered++;
  for(const {index,kind} of parts){
   const patch=patches[index];
   for(const f of patch.replace)withheld.add(f);
   shifts[index]=0;
   if(kind==='extended'){grooves--;pocketCount--;}
   else if(kind==='opposite')opposite--;
   else wideCount--;
  }
 }
 if(grooveFiltered)maxDisplacement=shifts.reduce((a,b)=>Math.max(a,b),0);
 let patch;
 if(patches.length){
  patch={replace:new Uint32Array(sourceCount),parents:new Uint32Array(childCount),positions:new Float32Array(childCount*9)};
  let src=0,dst=0;
  for(const p of patches){
   patch.replace.set(p.replace,src);src+=p.replace.length;
   patch.parents.set(p.parents,dst);patch.positions.set(p.positions,9*dst);dst+=p.parents.length;
  }
  patch.replace.sort();
 }
 return {patch,boxes,maxDisplacement,rejected,limited,grooves:grooves+opposite,opposite,pocketCount,fieldCount,wideCount,contourCount,contourReasons,supports,withheld,grooveFiltered,grooveSections:sections.size};
}
function pointEnvelope(g,moves,v,q){
  const p=point(g,v),end=p.map((x,k)=>x+4.01*(q[k]-x));
  const box=p.map((x,k)=>Math.min(x,end[k])).concat(p.map((x,k)=>Math.max(x,end[k])));
  function include(f){for(let j=0;j<3;j++){const v=3*g.idx[3*f+j];for(let k=0;k<3;k++){
   const x=g.xyz[v+k],y=moves.get(v/3)?.[k]??x;box[k]=Math.min(box[k],x,y);box[k+3]=Math.max(box[k+3],x,y);
  }}}
  for(let j=g.offsets[v];j<g.offsets[v+1];j++){const f=g.inc[j];include(f);for(let k=0;k<3;k++){const h=g.neighbors[3*f+k];if(h>=0)include(h);}}
  return box;
}
// Two deformations may be checked separately only when their original
// incident faces, neighboring angle tests, final triangles and directional
// wall probes cannot interact. Union conservative swept boxes first.
function independentRegions(g,moves,pocketBoxes){
 const vertices=[],root=new Int32Array(moves.size),boxes=[];
 function find(i){while(root[i]!==i){root[i]=root[root[i]];i=root[i];}return i;}
 for(const [v,q] of moves){
  const box=pointEnvelope(g,moves,v,q);
  // The wall probes and the neighboring triangles used to verify this move
  // must still see the same surface after the pocket replacement.
  if(pocketBoxes.some(b=>overlaps(box,b)))continue;
  root[vertices.length]=vertices.length;vertices.push(v);boxes.push(box);
 }
 const order=vertices.map((_,i)=>i).sort((a,b)=>boxes[a][0]-boxes[b][0]);
 let active=[];
 for(const i of order){
  const b=boxes[i];active=active.filter(j=>boxes[j][3]>=b[0]);
  for(const j of active){const a=boxes[j];if(a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2])root[find(j)]=find(i);}
  active.push(i);
 }
 const groups=new Map();
 for(let i=0;i<vertices.length;i++){const k=find(i);if(!groups.has(k))groups.set(k,new Map());groups.get(k).set(vertices[i],moves.get(vertices[i]));}
 return [...groups.values()];
}
function repair(g,scan,options,progress=()=>{}){
 const start=performance.now(),opt=settings(options),strengths=Tools.profile(options),faces=scan.faces;
 if(!!options.deep!==!!scan.depth)throw Error('Reparaturmodus hat sich geändert.');
 if((scan.strengths&&Object.keys(strengths).some(k=>strengths[k]!==scan.strengths[k]))||opt.maxMove!==scan.options.maxMove||opt.sensitivity!==scan.options.sensitivity||
   !(options.current instanceof Uint32Array)||!(options.original instanceof Uint32Array)||options.current.length!==faces.length||options.original.length!==faces.length)
  throw Error('Geometriesuche und Farbbelege gehören nicht zur gleichen Berechnung.');
 const pos=new Map(Array.from(faces,(f,i)=>[f,i])),locked=new Set(options.lockedVertices||[]),moves=new Map();
 const solid=scan.solid&&(root.SurfaceSolid214||(typeof require==='function'&&require('./surface-solid-v214.js')));
 const initialOptions=options;
 const plans=solid?solid.reserve(g,scan.solid,options,pos,locked):[];
 if(plans.length)options={...options,lockedVertices:Uint32Array.from(locked)};
 // Keep indices into both colour streams intact, but never expand the
 // admissible region of an earlier detector with extra lip evidence.
 const additional=new Map();
 for(const f of scan.closure?.rims?.additional||[]){
  additional.set(f,pos.get(f));pos.delete(f);
 }
 for(const [v,goal] of scan.moves){
  if(locked.has(v))continue;
  const fan=g.inc.subarray(g.offsets[v],g.offsets[v+1]),n=pos.get(fan[0]),current=options.current[n],original=options.original[n];
  if(n===undefined||current===0xffffffff||original===0xffffffff)continue;
  if(fan.every(f=>{const i=pos.get(f);return options.current[i]===current&&options.original[i]===original;}))moves.set(v,goal);
 }
 const protectedCount=scan.moves.size-moves.size,guard={wallBlocked:0,reducedSteps:0,foldBlocked:0};
 const caps=repairPockets(g,scan,options,pos,locked,(p,stage)=>progress(.35*p,stage));
 const beforeSupport=moves.size;
 for(const f of caps.supports)for(let k=0;k<3;k++)moves.delete(g.idx[3*f+k]);
 const regionsToCheck=independentRegions(g,moves,caps.boxes.concat(scan.protectedBoxes||[]));
 const pocketProtectedVertices=beforeSupport-regionsToCheck.reduce((n,r)=>n+r.size,0);
 moves.clear();let rejectedRegions=0,guardLimited=0;
 for(let i=0;i<regionsToCheck.length;i++){
  if(i%8===0)progress(.35+.65*i/regionsToCheck.length,'Wandabstände, Kanten und Überschneidungen lokaler Regionen prüfen');
  const region=regionsToCheck[i],r={wallBlocked:0,reducedSteps:0,foldBlocked:0};
  const strictWall=scan.tools&&Array.from(region.keys()).some(v=>scan.tools.has(v))?scan.tools:false;
  try{Fit.guardLift(g,region,r,{localVertices:new Set(region.keys()),strictWall});}
  catch(e){
   if(/Prüfbudget/.test(e.message))guardLimited++;
   else if(!/Kein stabiler überlappungsfreier Vorschlag/.test(e.message))throw e;
   region.clear();
  }
  if(!region.size)rejectedRegions++;
  for(const k of ['wallBlocked','foldBlocked','reducedSteps'])guard[k]+=r[k];
  for(const [v,p] of region)moves.set(v,p);
 }
 progress(1,'Regionen abschließend geprüft');
 let max=0;const vertices=[],positions=[];
 for(const [v,p] of moves){
  const d=Math.hypot(...p.map((x,k)=>x-g.xyz[3*v+k]));
  if(d>opt.maxMove)throw Error('Verschiebungsgrenze überschritten.');
  vertices.push(v);positions.push(...p);max=Math.max(max,d);
 }
 const active=new Set(vertices);let regions=0;
 for(const v of active){regions++;active.delete(v);const q=[v];for(let j=0;j<q.length;j++)for(let k=g.offsets[q[j]];k<g.offsets[q[j]+1];k++){
  const f=g.inc[k];for(let l=0;l<3;l++){const n=g.idx[3*f+l];if(active.delete(n))q.push(n);}
 }}
 const featureVertices=vertices.filter(v=>scan.tools?.has(v));
 const smoothed=featureVertices.filter(v=>scan.tools.get(v)==='smooth').length;
 const stats={...scan.stats,smoothed,removed:featureVertices.length-smoothed,filled:vertices.length-featureVertices.length,limited:scan.stats.limited||guardLimited>0||caps.limited>0,guardLimited,rejectedRegions,
  acceptedVertices:vertices.length,roundPatches:regions,pocketPatches:caps.pocketCount,groovePatches:caps.grooves,oppositeFlanks:caps.opposite,fieldPatches:caps.fieldCount+caps.wideCount+caps.contourCount,shoulderFields:caps.fieldCount,wideFlanks:caps.wideCount,contourPatches:caps.contourCount,contourReasons:caps.contourReasons,rejectedPockets:caps.rejected,
  grooveFiltered:caps.grooveFiltered,grooveSections:caps.grooveSections,
  pocketValidationLimited:caps.limited,pocketProtectedVertices,colorBlocked:protectedCount,maxDisplacement:Math.max(max,caps.maxDisplacement),...guard};
 let changed=affected(g,moves);
 if(caps.patch){
  const all=new Uint32Array(changed.length+caps.patch.replace.length);
  all.set(changed);all.set(caps.patch.replace,changed.length);changed=all.sort();
 }
 const result={faces:changed,stats,fit:{shape:'Automatisch geprüfte Vertiefungen',reason:vertices.length||caps.patch?'':'Keine sicher belegte Füllung.',
  vertices:Uint32Array.from(vertices),positions:Float32Array.from(positions),featureVertices:Uint32Array.from(featureVertices),patch:caps.patch,pocketBounds:Float32Array.from(caps.boxes.flat()),stats}};
 if(!scan.depth)return result;
 stats.standardMs=performance.now()-start;
 const depth=root.SurfaceDepth214||(typeof require==='function'&&require('./surface-depth-v214.js'));
 // In later passes the entire accepted tube is off limits. For its own
 // finishing pass only the actual support faces and edits are immutable.
 const reserved=strengths.reconstruct>0?new Set(caps.supports):null;
 const anchors=options.contour&&reserved?new Set(caps.supports):null;
 const contacts=new Map();
 const stationary=anchors?{
  has:f=>reserved.has(f)||anchors.has(f),
  add(f){contacts.delete(f);anchors.add(f);},
  separate(f,owner){
   if(!this.has(f))contacts.set(f,owner);
   else contacts.delete(f);
   anchors.add(f);
  },
  contact:f=>!reserved.has(f)&&contacts.get(f)
 }:reserved;
 const finishFreeform=base=>{
  if(!scan.freeform)return base;
  const free=root.SurfaceFreeform214||(typeof require==='function'&&require('./surface-freeform-v214.js'));
  progress(.999,'Freiformflächen und Durchgänge am fertigen Netz prüfen');
  const walls=new Set();
  const result=free.apply(g,scan.freeform,base,faces,options,stationary,plans,initialOptions.lockedVertices,walls);
  if(!scan.fair)return result;
  progress(.999,'Kleine Dellen an die Außenkontur anpassen');
  const fair=root.SurfaceFair214||(typeof require==='function'&&require('./surface-fair-v214.js'));
  const fixed={has:f=>walls.has(f)||stationary?.has(f)};
  const finished=fair.apply(g,scan.fair,result,faces,options,fixed,plans,walls);
  if(!plans.length)return finished;
  progress(.999,'Tiefe Taschen und freie Durchgänge am Anschluss prüfen');
  const throat=root.SurfaceThroat214||(typeof require==='function'&&require('./surface-throat-v214.js'));
  return throat.apply(g,plans,finished,faces,options,fixed);
 };
 const finish=out=>{
  const base=caps.withheld.size?root.SurfaceGroove214.withoutDisks(out,caps.withheld):out;
  if(!plans.length)return finishFreeform(base);
  const joined=solid.combine(g,base,plans);
  if(joined.fit.stats.depth?.solid?.length===plans.length){
   const joint=root.SurfaceJoint214||(typeof require==='function'&&require('./surface-joint-v214.js'));
   progress(.999,'Rundung an breiten Anschlüssen prüfen');
   return finishFreeform(joint.apply(g,plans,joined,faces,options,stationary));
  }
  // A later operation approached a reserved sleeve. Recompute once without
  // any reservation rather than leaving a gap in the previous repairs.
  return repair(g,{...scan,solid:{...scan.solid,plans:[]}},initialOptions,progress);
 };
 const refined=depth.apply(g,scan.depth,{...options,anchors,current:scan.depth.faces.map(f=>options.current[pos.get(f)]),
  original:scan.depth.faces.map(f=>options.original[pos.get(f)])},result,caps.supports,
  stationary?(p,s)=>progress(.8*p,s):progress,reserved);
 if(!stationary)return finish(refined);
 const basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
 const params={...options,fillSensitivity:opt.sensitivity,deepStrength:options.deepStrength*strengths.reconstruct};
 const retry=scan.forms?[]:undefined;
 const filled=basin.apply(g,scan,params,pos,locked,refined,stationary,(p,s)=>progress(.8+.15*p,s),retry);
 if(!scan.forms)return finish(filled);
 const forms=root.SurfaceReconstruct214||(typeof require==='function'&&require('./surface-reconstruct-v214.js'));
 const shaped=forms.apply(g,{...scan.forms,retry},params,pos,locked,filled,stationary,(p,s)=>progress(.95+.025*p,s));
 if(!scan.envelope)return finish(shaped);
 const envelope=root.SurfaceEnvelope214||(typeof require==='function'&&require('./surface-envelope-v214.js'));
 const columns=[];
 const outlined=envelope.apply(g,scan.envelope,params,pos,locked,shaped,stationary,(p,s)=>progress(.975+.0125*p,s),columns,caps.withheld);
 if(!scan.closure)return finish(outlined);
 const closure=root.SurfaceClosure214||(typeof require==='function'&&require('./surface-closure-v214.js'));
 const closed=closure.apply(g,scan.closure,params,pos,locked,outlined,stationary,columns,(p,s)=>progress(.9875+(anchors ? .005 : .0125)*p,s),additional);
 if(!anchors)return finish(closed);
 const fixed={has:f=>anchors.has(f),add:stationary.add};
 const tube=depth.polish(g,scan.depth,params,closed,locked,fixed,pos,null,(p,s)=>progress(.993+.004*p,s));
 for(const {local} of scan.depth.tracks)for(const f of local)reserved.add(f);
 const flat=new Set();
 for(const a of scan.depth.arcs)for(const f of a.ids)if(pos.has(f))flat.add(f);
 for(const site of scan.fieldSites||[])for(const f of site.region)if(pos.has(f))flat.add(f);
 return finish(depth.polish(g,scan.depth,params,tube,locked,stationary,pos,flat,(_,s)=>progress(.998,s)));
}
// Extra manual tools share the full-model movement, color and wall checks.
 // Preserve a previously validated cap; its source and target enclose the
 // swept volume even when folded faces have no individual destination.
function markedFeatures(g,faces,options,base,progress){
 const detected=Tools.features(g,{...options,faces},progress);
 if(!detected.moves.size)return base;
 const moves=new Map(detected.moves),baseVertices=new Set(base.vertices);
 if(baseVertices.size){
  // A validated primary move takes priority over an optional feature in the
  // same swept neighborhood. Preserve the exact published primary positions.
  const combined=new Map(moves);
  base.vertices.forEach((v,i)=>combined.set(v,base.positions.subarray(3*i,3*i+3)));
  for(const region of independentRegions(g,combined,[])){
   if(Array.from(region.keys()).some(v=>baseVertices.has(v)))for(const v of region.keys())moves.delete(v);
  }
 }
 if(!moves.size)return base;
 const protectedBoxes=base.patch?[pocketBounds(g,base.patch)]:[];
 const scan={options:settings(options),faces,moves,tools:detected.tools,protectedBoxes,stats:{limited:!!detected.stats.limited}};
 const checked=repair(g,scan,options,progress).fit;
 if(!checked.vertices.length)return base;
 const vertices=new Uint32Array(base.vertices.length+checked.vertices.length),positions=new Float32Array(vertices.length*3);
 vertices.set(base.vertices);vertices.set(checked.vertices,base.vertices.length);
 positions.set(base.positions);positions.set(checked.positions,base.positions.length);
 return {...base,vertices,positions,featureVertices:checked.featureVertices,
  pocketBounds:protectedBoxes.length?Float32Array.from(protectedBoxes.flat()):base.pocketBounds,
  stats:{...base.stats,smoothed:checked.stats.smoothed,removed:checked.stats.removed,moved:vertices.length,
   maxDisplacement:Math.max(base.stats.maxDisplacement||0,checked.stats.maxDisplacement)}};
}
const api={scan,repair,markedFeatures};root.SurfaceAuto214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
