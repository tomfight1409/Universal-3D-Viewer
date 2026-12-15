/* Seek short, separating mouths on folded pits. All distances are along
 * original edges. A spatially close second strut cannot enter that flood. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const R=(root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'))).flankGeometry;
const E=root.SurfaceEnvelope214||(typeof require==='function'&&require('./surface-envelope-v214.js'));
const {dot,cross,unit,norm,point,tri,quant,add}=S;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(3*f,3*f+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);

function mouth(g,set,outer){
 const disk=R.boundaryDisk(g,set);
 if(!disk)return;
 const {ring,vertices}=disk;
 if(ring.length<3||ring.length>14)return;
 const o=ring.reduce((s,v)=>add(s,point(g,v),1/ring.length),[0,0,0]);
 const p=ring.map(v=>sub(point(g,v),o)),a=p.reduce((s,q,i)=>add(s,cross(q,p[(i+1)%p.length])),[0,0,0]);
 const N=unit(a),r=Math.sqrt(norm(a)/(2*Math.PI));if(!(r>0))return;
 const err=Math.sqrt(p.reduce((s,v)=>s+dot(v,N)**2,0)/p.length)/r;
 if(outer){
  // The tighter rim can become asymmetric. Its new vertices have
  // already been checked against the original mouth plane below.
  if(dot(N,outer.N)<.92||err>.2||p.some(v=>norm(v)>2.35*r||Math.abs(dot(v,N))>.35*r))return;
 }else if(err>.12||p.some(v=>norm(v)>1.95*r||Math.abs(dot(v,N))>.13*r))return;
 const rim=new Set(ring),heights=[];
 for(const v of vertices){
  if(g.offsets[v+1]-g.offsets[v]>24)return;
  if(rim.has(v))continue;
  const delta=sub(point(g,v),o),h=-dot(delta,N);
  if(h<-.08*r||h>4*r||norm(add(delta,N,h))>2.25*r)return;
  heights.push(h/r);
 }
 const depth=Math.max(...heights)*r;
 if(!(depth>.7*r)||heights.length<3||quant(heights,.65)<.35)return;
 let reversed=0,rough=0,area=0;
 const outside=new Set(),lip=[];
 for(const f of set){
  const n=normal(g,f);
  if(dot(n,N)<-.06)reversed++;
  area+=g.areas[f];
  for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(h<0)return;
   if(set.has(h)){
    if(h>f&&dot(n,normal(g,h))<.62)rough++;
   }else{
    outside.add(h);lip.push(dot(N,normal(g,h)));
   }
  }
 }
 if(reversed<2||rough<4||lip.length!==ring.length||outside.size<3)return;
 const avg=lip.reduce((s,t)=>s+t,0)/lip.length;
 if(avg<.77||Math.min(...lip)<.42)return;
 const ratio=area/(Math.PI*r*r);
 if(ratio<1.6||ratio>18)return;
 // A uniform offset or a single machined flat floor is not enough
 // evidence of damage, even when the neck itself is concave.
 if(quant(heights,.9)-quant(heights,.1)<.27)return;
 const d={ring,vertices,N,o,r,depth,set,outside,rim};
 if(Basin.planarFloor(g,d)){
  let bottom=0;
  for(const f of set)if(dot(normal(g,f),N)>.94&&
   tri(g,f).every(v=>-dot(sub(point(g,v),o),N)>depth-.075*r))bottom+=g.areas[f];
  if(bottom>.21*Math.PI*r*r)return;
 }
 return {...d,score:avg-.7*err+.06*Math.min(3,depth/r)+.015*Math.min(7,ratio)};
}

// Dijkstra frontiers on a small disc. The stamp arrays avoid a per-seed
// allocation over the full model. Incomplete floods never become patches.
function prepare(g,opt,progress=()=>{}){
 const start=performance.now(),{xyz,idx,areas,normals,neighbors,offsets,inc}=g;
 const stats={seeds:0,tried:0,limited:false},found=[],keys=new Set();
 const heightSites=opt.fillHeight>0?[]:null;
 const isolated=[],split=new Map(),seen=new Set(),entry=new Uint32Array(96);
 let heightLimited=false,splitLimited=false,repeat=false,stamp=0,retries=0;
 // Keep point contacts out of the ordinary search. Only a second pass
 // may follow the incoming sheet without crossing to the other fan.
 if(heightSites)for(let v=0;v<g.vertices;v++){
  const cycles=Foot.splitFans(g,v);
  if(cycles){
   if(split.size>=16000){
    // Never use a partial fan index, or consume the regular height budget.
    split.clear();splitLimited=true;break;
   }
   split.set(v,cycles);
  }
 }
 const marker=new Int32Array(g.vertices),dist=new Float64Array(g.vertices);
 const visited=new Uint32Array(g.faces),front=new Uint32Array(96),patch=new Uint32Array(140);
 const threshold=.43-.105*(3-(opt.fillSensitivity??1));
 function length(v,w){
  const a=3*v,b=3*w;
  return Math.sqrt((xyz[a]-xyz[b])**2+(xyz[a+1]-xyz[b+1])**2+(xyz[a+2]-xyz[b+2])**2);
 }
 function flood(v,separate){
  stamp++;
  let m=1,count=0,area=0,x=0,y=0,z=0,branched=false;
  front[0]=v;dist[v]=0;marker[v]=stamp;
  for(let i=1;i<=48&&m;i++){
   let k=0;
   for(let j=1;j<m;j++)if(dist[front[j]]<dist[front[k]])k=j;
   const a=front[k],via=entry[k];front[k]=front[--m];entry[k]=entry[m];marker[a]=-stamp;
   if(offsets[a+1]-offsets[a]>24)return;
   const branches=split.size&&split.get(a);
   let cycle;
   if(branches){
    if(!separate)repeat=true;
    else{
     cycle=branches.find(q=>q.includes(via));
     if(!cycle)return;
     branched=true;
    }
   }
   for(let j=cycle?0:offsets[a];j<(cycle?cycle.length:offsets[a+1]);j++){
    const f=cycle?cycle[j]:inc[j],h=3*f;
    if(visited[f]!==stamp){
     if(count===patch.length||!areas[f])return;
     visited[f]=stamp;patch[count++]=f;
     area+=areas[f];x+=areas[f]*normals[h];y+=areas[f]*normals[h+1];z+=areas[f]*normals[h+2];
    }
    const w=idx[h]===a?idx[h+1]:idx[h+1]===a?idx[h+2]:idx[h];
    if(marker[w]===-stamp)continue;
    const cost=dist[a]+length(a,w);
    if(marker[w]!==stamp){
     if(m===front.length)return;
     marker[w]=stamp;entry[m]=f;front[m++]=w;dist[w]=cost;
    }else if(cost<dist[w]){
     dist[w]=cost;
     // Keep the entry face paired with the shortest path. A front
     // that actually enters both cycles fails the full disk test.
     if(separate&&split.has(w))entry[front.indexOf(w)]=f;
    }
   }
   if(separate&&(!branched||i<8||m<5||area*area<9*(x*x+y*y+z*z)))continue;
   if(i<3||m>14||m<3||count!==2*i+m-2||area*area<2.56*(x*x+y*y+z*z))continue;
   let boundary=0,perimeter=0;
   for(let j=0;j<count;j++){
    const h=3*patch[j];
    for(let b=0;b<3;b++)if(visited[neighbors[h+b]]!==stamp){
     boundary++;perimeter+=length(idx[h+b],idx[h+(b+1)%3]);
    }
   }
   if(boundary!==m||perimeter*perimeter>21*Math.sqrt(x*x+y*y+z*z))continue;
   const ids=patch.slice(0,count).sort();
   // Only skip redundant searches. Never use a fingerprint for geometry,
   // parent IDs or authorization. A collision can only omit a proposal.
   let lo=2166136261,hi=0;
   for(const f of ids){lo=Math.imul(lo^f,16777619);hi=Math.imul(hi+f,65599);}
   const key=(lo>>>0)*2097152+(hi&2097151);
   if(separate){
    if(seen.has(key))continue;
    if(seen.size>=20000||isolated.length>=1000){splitLimited=true;return;}
    seen.add(key);
    // At most a few folded triangles can remain between the geodesic
    // front and the true rim. Stop at outward-facing material.
    const N=unit([x,y,z]),set=new Set(ids);
    for(const f of set){
     for(const h of neighbors.subarray(3*f,3*f+3)){
      if(h>=0&&!set.has(h)&&dot(normal(g,h),N)<.22)set.add(h);
     }
     if(set.size>count+6)break;
    }
    if(set.size<=count+6&&E.heightCandidate(g,set))isolated.push(Uint32Array.from(set).sort());
    continue;
   }
   if(keys.has(key))continue;
   if(keys.size>=160000||found.length>=4000){stats.limited=true;return;}
   keys.add(key);stats.tried++;
   const d=mouth(g,new Set(ids));
   if(d&&d.depth<=opt.maxMove)found.push({ids,score:d.score});
   // Keep alternative rims for a separate, shoulder-based fit. Never
   // change the first search's ranking, face set, or color evidence.
   if(heightSites&&!heightLimited&&E.heightCandidate(g,ids)){
    if(heightSites.length>=4000)heightLimited=true;
    else heightSites.push(ids);
   }
  }
 }
 // Test vertices at abrupt bends, independently of camera and color.
 for(let v=0;v<g.vertices;v++){
  if((v&65535)===0)progress(v/g.vertices,'Engstellen tiefer Krater verfolgen');
  if(stats.limited||stats.seeds>=320000){stats.limited=true;break;}
  if(offsets[v+1]-offsets[v]>24)continue;
  for(let j=offsets[v];j<offsets[v+1];j++){
   const h=3*inc[j],k=idx[h]===v?0:idx[h+1]===v?1:2,b=3*neighbors[h+k];
   if(b>=0&&normals[h]*normals[b]+normals[h+1]*normals[b+1]+normals[h+2]*normals[b+2]<threshold){
    stats.seeds++;repeat=false;flood(v,false);
    if(repeat&&!splitLimited&&!split.has(v)){
     if(retries++<40000)flood(v,true);
     else splitLimited=true;
    }
    break;
   }
  }
 }
 const extra=new Set(),sites=[];
 for(const {ids} of found.sort((a,b)=>b.score-a.score)){
  if(extra.size>=100000){stats.limited=true;break;}
  sites.push(ids);
  for(const f of ids)for(const v of tri(g,f))for(const h of fan(g,v))extra.add(h);
 }
 stats.searchMs=performance.now()-start;
 return {stats,sites,faces:Uint32Array.from(extra),heightSites,heightLimited:heightLimited||splitLimited,isolated};
}
// A neighboring triangle may already have been replaced. Resolve the
// *current* mate of every rim edge by its two fixed Float32 endpoints.
function shoulders(g,d,state){
 const {ring,N}=d,{previous,altered,b}=state;
 const keys=new Map(ring.map((v,i)=>[point(g,v).join(','),i]));
 const sides=new Map(),addSide=(i,j,n)=>{
  if(i===undefined||j===undefined||i!==(j+1)%ring.length)return;
  sides.set(j,sides.has(j)?null:n);
 };
 for(const h of d.outside)if(!altered.has(h)){
  const t=tri(g,h);
  for(let k=0;k<3;k++)addSide(keys.get(point(g,t[k]).join(',')),keys.get(point(g,t[(k+1)%3]).join(',')),normal(g,h));
 }
 if(previous&&!Spatial.queryGroup(previous,Basin.bounds(ring.map(v=>point(g,v))),f=>{
  const t=Spatial.points(previous,f),ids=t.map(p=>keys.get(p.join(',')));
  for(let k=0;k<3;k++)addSide(ids[k],ids[(k+1)%3],unit(cross(sub(t[1],t[0]),sub(t[2],t[0]))));
 },b.rays))return;
 if(sides.size!==ring.length||[...sides.values()].some(n=>!n||dot(n,N)<.42))return;
 return new Map(ring.map((v,i)=>[v,sides.get(i)]));
}
function reference(g,d,chart,sides){
 const {ring,N}=d,levels=[];
 // Linear extrapolation from each edge gives an upper estimate on a
 // convex quadratic. Half the slope recovers the central sagitta.
 for(let i=0;i<ring.length;i++){
  const n=sides.get(ring[i]),[x,y,z]=chart.uv[i];
  levels.push(z+.5*(x*dot(n,chart.u)+y*dot(n,chart.v))/dot(n,N));
 }
 const center=quant(levels);
 if(Math.abs(center)>.14||quant(levels,.75)-quant(levels,.25)>.24)return;
 // The shoulders establish the orientation. Avoid projecting a bulge
 // out of a narrow neck, and keep sag within half the fit tolerance.
 const error=.025,h=Math.min(0,Math.max(-error/2,center));
 return {at:(x,y)=>h*Math.max(0,1-4.41*(x*x+y*y)),error};
}
// A compact, deeply folded pocket can be fitted from the actual rim
// tangents even when a wider quadratic would include a second opening.
function isolatedReference(g,d,chart,support){
 if(d.ring.length>14||d.depth<1.4*d.r||d.ratio<3||d.ratio>12||
    d.align<.8||d.worst<.35||d.err>.2||d.steep<6)return;
 const sides=new Map();
 for(const f of d.set)for(let i=0;i<3;i++){
  const h=g.neighbors[3*f+i];
  if(!d.set.has(h)){sides.set(g.idx[3*f+i],normal(g,h));support.add(h);}
 }
 if(sides.size===d.ring.length)return reference(g,d,chart,sides);
}
function continuous(g,d,patch,sides){
 if(!Number.isFinite(R.patchContinuity(g,patch,true)))return false;
 const {verts,keys,children}=patch,{o}=d;
 const volume=p=>dot(sub(p[0],o),cross(sub(p[1],o),sub(p[2],o)));
 let net=0;
 for(const f of d.set)net-=volume(Spatial.points(g,f));
 for(const t of children){
  const p=t.map(i=>verts[i]),n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));
  net+=volume(p);
  for(let k=0;k<3;k++){
   const a=keys[t[k]],b=keys[t[(k+1)%3]];
   if(a<0||b<0)continue;
   const i=d.ring.indexOf(a);
   if(i<0||!sides.has(a))return false;
   if(d.ring[(i+1)%d.ring.length]===b&&dot(sides.get(a),n)<.5)return false;
  }
 }
 return net>0;
}
// A geodesic front can run just beyond the actual opening. Keep flat
// lips in the original mesh, including any triangles that already form
// the edge of a neighboring channel. Revalidate the entire smaller disk.
function tighten(g,d){
 const {o,N,r,set}=d;
 // Keep the three or four anchors of a minimal mouth together.
 if(d.ring.length<=4)return d;
 const keep=new Set(set);
 for(const f of set){
  if(dot(N,normal(g,f))<.94||!g.neighbors.subarray(3*f,3*f+3).some(h=>!set.has(h)))continue;
  if(tri(g,f).every(v=>Math.abs(dot(N,sub(point(g,v),o)))<=.1*r))keep.delete(f);
 }
 return keep.size===set.size?d:mouth(g,keep,d);
}
function close(g,ids,state){
 const {pos,opt,prior,stationary,locked,previous,boxes,columns,b,reject}=state;
 if(ids.some(f=>prior.has(f)||stationary.has(f)))return reject('protected');
 const outer=mouth(g,new Set(ids)),d=outer&&tighten(g,outer);if(!d)return reject('shape');
 const {vertices,set,N}=d,around=new Set();
 for(const v of vertices){
  if(locked.has(v))return reject('color');
  for(const f of fan(g,v))around.add(f);
 }
 if([...around].some(f=>!pos.has(f)))return reject('scope');
 const fs=Uint32Array.from(around).sort(),local={maxMove:opt.maxMove*opt.deepStrength,fillSensitivity:opt.fillSensitivity,
  current:fs.map(f=>opt.current[pos.get(f)]),original:fs.map(f=>opt.original[pos.get(f)])};
 if(d.depth>local.maxMove)return reject('depth');
 if(local.current.some(c=>c!==local.current[0]||c>0xffffff)||
    local.original.some(c=>c!==local.original[0]||c>0xffffff))return reject('color');
 const ctx=R.automaticContext(g,fs,local,state.edgeCache);
 if(!ctx||[...vertices].some(v=>ctx.locked.has(v)))return reject('edge');
 const chart=E.frame(g,d);if(!chart)return reject('rim');
 const sides=shoulders(g,d,state);
 if(!sides)return reject('seam');
 const ref=reference(g,d,chart,sides);if(!ref)return reject('fit');
 const support=new Set(),budget={rays:b.rays,walk:62000};
 if(!Foot.verifyBackedDisk(g,[...set],fs,N,budget,support)||[...support].some(f=>prior.has(f))){
  if(budget.walk<=0)b.limited=true;
  return reject('wall');
 }
 const patch=R.triangulate(chart,ref,{...d,uv:chart.uv,folded:true,riseReserve:1-opt.deepStrength},ctx,local);
 if(!patch||patch.children.length>4*set.size||!(patch.max<=local.maxMove))return reject('mesh');
 if(!continuous(g,d,patch,sides))return reject('angle');
 const box=Basin.bounds([...patch.verts,...Array.from(vertices,v=>point(g,v))]);
 if(boxes.some(q=>Basin.overlaps(q,box))||columns.some(q=>Basin.overlaps(q,box)))return reject('reserved');
 const column=E.clearance(g,d,patch,previous,new Set(),b);
 if(!column||boxes.some(q=>Basin.overlaps(q,column)))return reject('clearance');
 if(!Basin.clearVolume(g,d,patch,previous,b,box))return reject('volume');
 if(!R.valid(g,patch,ctx))return reject('contact');
 let fit;
 try{fit=R.checkedAutomaticPatch(g,fs,local,ctx,patch);}
 catch(error){
  if(!error.geometryValidation)throw error;
  if(/Prüflimit/.test(error.message))b.limited=true;
  return reject('invalid');
 }
 if(!fit||fit.vertices.length)return reject('invalid');
 return {fit,box,column,around,support,ring:d.ring};
}
// Slider values are integer hundredths. Compare the unrounded 3D span of
// the *final* rim, after tightening. A missing range preserves R15.
function matchesRange(g,ring,range){
 if(!range)return true;
 let span=0;
 for(let i=0;i<ring.length;i++)for(let j=0;j<i;j++){
  span=Math.max(span,norm(sub(point(g,ring[i]),point(g,ring[j]))));
 }
 const mm=span*range.mmPerUnit;
 return mm>=range.min/100&&mm<=range.max/100;
}
function closeMouths(g,plan,opt,pos,locked,base,stationary,columns,progress,reserved){
 const start=performance.now(),report=base.stats.depth;
 const range=opt.craterRange;
 if(range!=null&&(!Number.isInteger(range.min)||!Number.isInteger(range.max)||range.min<0||
    range.max>100||range.min>range.max||!Number.isFinite(range.mmPerUnit)||range.mmPerUnit<=0))
  throw Error('Ungültiger Größenbereich oder fehlende Maßeinheit für tiefe Krater.');
 const stats=report.closure={...plan.stats,accepted:0,checked:0,source:0,children:0,filtered:0,reasons:{}};
 if(stats.limited)report.limited=base.stats.limited=true;
 if(!(opt.deepStrength>0&&opt.deepStrength<=1)||!plan.sites.length)return base;
 const parents=base.fit.patch?.parents.length||0;
 if(base.faces.length+parents>200000){
  base.stats.limited=report.limited=stats.limited=true;return base;
 }
 const prior=new Set(base.faces),boxes=[],extra=[],acceptedBoxes=[];
 let reservedChildren=0;
 const reject=k=>{stats.reasons[k]=(stats.reasons[k]||0)+1;};
 const b={rays:{left:32000000},pairs:5000000};
 const state={pos,opt,prior,altered:new Set(base.faces),stationary,locked,previous:Basin.previousGeometry(g,base),
  boxes,columns,b,reject,edgeCache:new Map()};
 for(const ids of plan.sites){
  if(b.rays.left<=0||b.pairs<=0||boxes.length>=192){b.limited=true;break;}
  if(!(stats.checked%32))progress(stats.checked/plan.sites.length,'Kraterböden und Durchgänge prüfen');
  stats.checked++;
  const item=close(g,ids,state);
  if(!item)continue;
  const {fit,box,column,around,support}=item;
  if(parents+reservedChildren+fit.patch.parents.length>160000){b.limited=true;break;}
  // Keep the search order, exclusions and budgets independent of the
  // range. Skipping a crater must not promote a competing rim of that pit.
  for(const f of around)prior.add(f);
  if(reserved)for(const f of around)reserved.add(f);
  for(const f of support)stationary.add(f);
  boxes.push(box);columns.push(column);reservedChildren+=fit.patch.parents.length;
  if(!matchesRange(g,item.ring,range)){stats.filtered++;continue;}
  acceptedBoxes.push(box);extra.push(fit.patch);
  stats.accepted++;stats.source+=fit.patch.replace.length;stats.children+=fit.patch.parents.length;
  report.maxShift=Math.max(report.maxShift,fit.stats.maxDisplacement);
 }
 stats.ms=performance.now()-start;
 stats.limited||=!!b.limited||b.rays.left<=0||b.pairs<=0;
 report.limited||=stats.limited;base.stats.limited||=report.limited;
 return Basin.combine(base,extra,acceptedBoxes,report);
}
// A folded sidewall may border a passage. Keep its exact opening and
// connectivity: redistribute only a recessed centre inside a fixed fan.
// Two changes of crease sign distinguish a wrinkled lip from a plain fold.
function wrinkled(g,v,threshold){
 const {idx,neighbors,normals:n,offsets,inc}=g;
 let positive=0,negative=0;
 for(let j=offsets[v];j<offsets[v+1];j++){
  const i=3*inc[j],k=idx[i]===v?0:idx[i+1]===v?1:2,h=3*neighbors[i+k];
  if(h<0)return false;
  const cos=n[i]*n[h]+n[i+1]*n[h+1]+n[i+2]*n[h+2];
  if(cos<.55)return false;
  if(cos>threshold)continue;
  const p=3*idx[i+(k+2)%3],q=3*v,x=g.xyz;
  if(n[h]*(x[p]-x[q])+n[h+1]*(x[p+1]-x[q+1])+n[h+2]*(x[p+2]-x[q+2])>0)positive++;
  else negative++;
 }
 return positive>=2&&negative>=2;
}
// A counterwall must belong to this same local fold. A close parallel
// part, an ambiguous first hit or a long path around an opening won't do.
function counterwall(g,ids,p,N,L,budget){
 let limit=2*L,hit=-1;
 const box=Basin.bounds([p,add(p,N,limit)]);
 if(!Spatial.queryGroup(g,box,f=>{
  if(ids.has(f))return;
  const t=Spatial.rayTriangle(p,N,Spatial.points(g,f));
  if(t<limit){hit=f;limit=t;}
 },budget)||hit<0||limit<.65*L||dot(normal(g,hit),N)>-.75)return;
 const path=new Map(Array.from(ids,f=>[f,-1]));
 let front=[...ids];
 for(let depth=0;depth<8&&front.length;depth++){
  const next=[];
  for(const f of front)for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];
   if(h<0||path.has(h)||!tri(g,h).every(w=>norm(sub(point(g,w),p))<=4*L))continue;
   if(!g.neighbors.subarray(3*h,3*h+3).includes(f))continue;
   path.set(h,f);next.push(h);
   if(h===hit){
    const support=[];
    for(let i=hit;i>=0;i=path.get(i))support.push(i);
    return {limit,support};
   }
   if(path.size>256)return;
  }
  front=next;
 }
}
function rimSites(g,sensitivity){
 const faces=new Set(),sites=[],rays={left:4000000};
 const threshold=Math.cos((22-4*sensitivity)*Math.PI/180);
 let limited=false,examined=0;
 for(let v=0;v<g.vertices;v++){
  const n=g.offsets[v+1]-g.offsets[v];
  if(n<4||n>9||!wrinkled(g,v,threshold))continue;
  if(++examined>180000||rays.left<=0||sites.length>=1400||faces.size>=50000){limited=true;break;}
  const ids=new Set(fan(g,v)),d=R.boundaryDisk(g,ids);
  if(!d||d.ring.length!==n||d.vertices.size!==n+1||d.ring.includes(v))continue;
  const p=point(g,v),u=d.ring.map(w=>sub(point(g,w),p)),L=quant(u.map(norm));
  if(!(L>0)||u.some(a=>norm(a)<.4*L||norm(a)>2*L))continue;
  const N=unit([...ids].reduce((a,f)=>add(a,normal(g,f),g.areas[f]),[0,0,0]));
  const mean=u.reduce((a,q)=>add(a,q,1/n),[0,0,0]),rise=dot(mean,N);
  // A convex combination of the fixed neighbours is also a cap on lift.
  // Only add material, including on the steep side of a saddle.
  if(!(rise>.035*L&&rise<=.25*L&&norm(mean)<=.45*L)||
     [...ids].some(f=>dot(normal(g,f),N)<.8||dot(normal(g,f),mean)<.005*L))continue;
  const collar=new Set();
  for(const w of d.vertices){
   if(g.offsets[w+1]-g.offsets[w]>32){collar.clear();break;}
   for(const f of fan(g,w))collar.add(f);
  }
  if([...collar].filter(f=>dot(normal(g,f),N)<.35).length<3)continue;
  const wall=counterwall(g,ids,p,N,L,rays);
  if(!wall||norm(mean)>.2*wall.limit)continue;
  for(const f of wall.support)collar.add(f);
  for(const f of collar)faces.add(f);
  sites.push({v,ids:[...ids],ring:d.ring,collar:[...collar],mean,N});
 }
 return {sites,faces,limited:limited||rays.left<=0};
}
// A local fold may be inside an enclosed cavity. Require two neighbouring
// oblique directions out of the entire group, both before and after lift.
// The frame follows the fan, independent of the current camera and RGB.
function exposedLip(g,previous,ids,p,q,N,ring,rays){
 const skip=new Set(ids),V=unit(cross(N,sub(point(g,ring[0]),p))),U=cross(V,N);
 let last=false,first=false;
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,d=unit(add(add(N,U,1.5*Math.cos(a)),V,1.5*Math.sin(a)));
  const free=ids.every(f=>dot(normal(g,f),d)>.05)&&
   Spatial.clearRay(g,p,d,skip,rays)&&Spatial.clearRay(g,q,d,skip,rays)&&
   (!previous||Spatial.clearRay(previous,p,d,null,rays)&&Spatial.clearRay(previous,q,d,null,rays));
  if(rays.left<=0)return false;
  if(free&&last)return true;
  if(!i)first=free;
  last=free;
 }
 return first&&last;
}
function applyRims(g,plan,opt,pos,locked,base,stationary,columns,reserved){
 const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
 const report=base.stats.depth,stats=report.rims={candidates:plan.sites.length,accepted:0,filtered:0,limited:plan.limited};
 const strength=opt.fillHeight*opt.deepStrength*(opt.toolStrengths?.fill??1);
 if(!(strength>0&&strength<=1)||!plan.sites.length)return base;
 if(base.faces.length+(base.fit.patch?.parents.length||0)>200000){
  base.stats.limited=report.limited=stats.limited=true;return base;
 }
 const previous=Basin.previousGeometry(g,base),prior=new Set(base.faces),boxes=[],moves=new Map();
 const rays={left:12000000},sharedBudget={left:6000000,angles:2000000};
 let max=0;
 for(const {v,ids,ring,collar,mean,N} of plan.sites){
  if(rays.left<=0||sharedBudget.left<=0||sharedBudget.angles<=0){stats.limited=true;break;}
  if(locked.has(v)||ring.some(w=>locked.has(w))||ids.some(f=>stationary.has(f)))continue;
  const i=pos.get(ids[0]);
  if(i===undefined||opt.current[i]>0xffffff||opt.original[i]>0xffffff||collar.some(f=>{
   const j=pos.get(f);
   return j===undefined||prior.has(f)||reserved.has(f)||opt.current[j]!==opt.current[i]||opt.original[j]!==opt.original[i];
  }))continue;
  // Keep a small reserve for Float32 rounding. Check the signed limit
  // again on the actual coordinates returned by the safety pass.
  const p=point(g,v),target=add(p,mean,.99*Math.min(1,opt.maxMove/norm(mean))).map(Math.fround);
  if(norm(sub(target,p))>opt.maxMove)continue;
  const support=new Set(),budget={rays,walk:62000};
  if(!Foot.verifyBackedDisk(g,ids,collar,N,budget,support)||[...support].some(f=>prior.has(f)||reserved.has(f))){
   if(budget.walk<=0)stats.limited=true;
   continue;
  }
  const trial=new Map([[v,target]]);
  const guard=()=>Fit.guardLift(g,trial,{wallBlocked:0,reducedSteps:0,foldBlocked:0},{strictWall:true,sharedBudget});
  try{
   guard();
   // Scale the approved step, not the raw proposal. Recheck the actual
   // intermediate mesh as crease angles need not vary monotonically.
   if(strength<1&&trial.has(v)){
    const full=sub(trial.get(v),p);
    trial.set(v,add(p,full,strength).map(Math.fround));
    guard();
    if(trial.has(v)&&dot(sub(trial.get(v),p),N)>dot(full,N))continue;
   }
  }catch(e){
   if(/Prüfbudget/.test(e.message)){stats.limited=true;break;}
   if(/Kein stabiler überlappungsfreier Vorschlag/.test(e.message))continue;
   throw e;
  }
  if(!trial.has(v))continue;
  const q=trial.get(v),step=sub(q,p),dist=norm(step);
  if(!(dist<=opt.maxMove&&dot(step,N)<=strength*dot(mean,N))||
     ids.some(f=>!(dot(normal(g,f),step)>0)))continue;
  // The strict guard sees the original mesh. Keep its entire clearance
  // volume separate from any replacement geometry and earlier sweeps.
  const box=Basin.bounds([p,add(p,step,4.001),...ring.map(w=>point(g,w))]);
  if(columns.some(a=>Basin.overlaps(a,box))||boxes.some(a=>Basin.overlaps(a,box)))continue;
  let free=true;
  if(previous&&(!Spatial.queryGroup(previous,box,()=>{free=false;return false;},rays)||!free))continue;
  if(!exposedLip(g,previous,ids,p,q,N,ring,rays))continue;
  boxes.push(box);
  for(const f of collar)reserved.add(f);
  for(const f of support)stationary.add(f);
  if(!matchesRange(g,ring,opt.craterRange)){stats.filtered++;continue;}
  moves.set(v,q);max=Math.max(max,dist);
 }
 if(stats.limited||rays.left<=0)base.stats.limited=report.limited=stats.limited=true;
 if(!moves.size)return base;
 const {fit}=base,vertices=new Uint32Array(fit.vertices.length+moves.size),positions=new Float32Array(3*vertices.length);
 vertices.set(fit.vertices);positions.set(fit.positions);
 const changed=new Set(base.faces);let i=fit.vertices.length;
 for(const [v,q] of moves){
  vertices[i]=v;positions.set(q,3*i++);
  for(const f of fan(g,v))changed.add(f);
 }
 stats.accepted=moves.size;
 report.maxShift=Math.max(report.maxShift,max);
 const updated={...base.stats,acceptedVertices:vertices.length,filled:(base.stats.filled||0)+moves.size,
  maxDisplacement:Math.max(base.stats.maxDisplacement,max)};
 return {...base,faces:Uint32Array.from(changed).sort(),stats:updated,fit:{...fit,vertices,positions,stats:updated,reason:''}};
}

function apply(g,plan,opt,pos,locked,base,stationary,columns=[],progress=()=>{},additional){
 const height=opt.fillHeight??0;
 if(!Number.isFinite(height)||height<0||height>1)throw Error('Ungültige Füllhöhe.');
 if(!height)return closeMouths(g,plan,opt,pos,locked,base,stationary,columns,progress);
 if(!plan.heightSites)throw Error('Füllhöhe geändert. Bitte erneut untersuchen.');
 const reserved=new Set();
 const closed=closeMouths(g,plan,opt,pos,locked,base,stationary,columns,(p,s)=>progress(.4*p,s),reserved);
 const filled=E.apply(g,{sites:plan.heightSites,limited:plan.heightLimited,searchMs:0},opt,pos,locked,closed,
  stationary,(p,s)=>progress(.4+.5*p,s),columns,null,{reserved,matchesRange,isolated:plan.isolated,isolatedReference});
 if(!plan.rims)return filled;
 progress(.9,'Eingedrückte Flanken und Durchgänge absichern');
 const all={get:f=>pos.get(f)??additional?.get(f)};
 return applyRims(g,plan.rims,opt,all,locked,filled,stationary,columns,reserved);
}
const api={prepare,apply,rimSites};
root.SurfaceClosure214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
