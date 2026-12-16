/* Surface reconstruction from a fixed rim. No assumed cross-section,
   view direction, material, model axes or pre-existing tube required. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Mesh=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const Round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
const {point,tri,add,dot,cross,unit,norm,quant}=S;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const area=t=>cross(sub(t[1],t[0]),sub(t[2],t[0]));
const LIMIT=512;
const reject=(state,k)=>{state.reasons[k]=(state.reasons[k]||0)+1;};

// Mark outward ridges. Concave folds remain traversable, so even a
// pocket wider below its mouth can be found as one connected sheet.
function ridges(g){
 const {idx,xyz:p,normals:n,neighbors:adj}=g;
 const level=new Uint8Array(idx.length);
 for(let i=0;i<idx.length;i++){
  const b=adj[i]*3;
  if(b<0)continue;
  const j=i%3,a=i-j;
  const c=n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2];
  if(c>.987)continue;
  const u=idx[i]*3,v=idx[a+(j+1)%3]*3;
  // Sign of (normalA x normalB) dot directed edge.
  const s=(n[a+1]*n[b+2]-n[a+2]*n[b+1])*(p[v]-p[u])+
   (n[a+2]*n[b]-n[a]*n[b+2])*(p[v+1]-p[u+1])+
   (n[a]*n[b+1]-n[a+1]*n[b])*(p[v+2]-p[u+2]);
  if(s>0)level[i]=c<.44?4:c<.8?3:c<.94?2:1;
 }
 return level;
}
function geometry(g,set){
 const disk=Round.flankGeometry.boundaryDisk(g,set);
 if(!disk||disk.ring.length<4||disk.ring.length>32)return;
 const {ring,vertices}=disk;
 const pts=ring.map(v=>point(g,v));
 const o=pts.reduce((a,p)=>add(a,p,1/pts.length),[0,0,0]),p=pts.map(q=>sub(q,o));
 const a=p.reduce((s,q,i)=>add(s,cross(q,p[(i+1)%p.length])),[0,0,0]);
 const r=Math.sqrt(norm(a)/(2*Math.PI)),N=unit(a);
 if(!(r>0))return;
 const rim=new Set(ring),neighbors=new Map();
 let depth=0,above=-Infinity,span=0,rough=0,all=0;
 for(const v of vertices){
  const q=sub(point(g,v),o),h=dot(q,N);
  span=Math.max(span,norm(q));
  if(!rim.has(v)){depth=Math.max(depth,-h);above=Math.max(above,h);}
 }
 if(depth<.24*r||depth>20*r||above>.6*r||span>22*r)return;
 for(const f of set){
  all+=g.areas[f];
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h<0||!g.areas[h])return;
   if(!set.has(h))neighbors.set(g.idx[3*f+k],[f,h]);
   else if(h>f&&dot(normal(g,f),normal(g,h))<.75)rough++;
  }
 }
 if(rough<3)return;
 return {...disk,rim,set,N,r,o,depth,span,rough,p,neighbors,ratio:all/(Math.PI*r*r)};
}
function proposal(g,d){
 const {p,N,r,ring,neighbors}=d;
 const side=ring.map(v=>dot(normal(g,neighbors.get(v)[1]),N));
 if(Math.min(...side)<.2||quant(side,.5)<.74)return;
 const err=Math.sqrt(p.reduce((s,q)=>s+(dot(q,N)/r)**2,0)/p.length);
 if(err>.23||p.some(q=>norm(q)>2.35*r||Math.abs(dot(q,N))>.46*r))return;
 let turn=0;
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length],w=dot(cross(a,b),N);
  if(w<=.01*r*r)return;
  turn+=Math.atan2(w,dot(a,b)-dot(a,N)*dot(b,N));
 }
 if(Math.abs(turn-2*Math.PI)>1e-5)return;
 return {ids:Uint32Array.from(d.set).sort(),score:quant(side,.5)-err+.08*Math.min(4,d.depth/r)};
}
function prepare(g,opt,progress=()=>{}){
 const levels=ridges(g),n=g.idx.length/3,visited=new Uint8Array(n),queue=new Uint32Array(n);
 const found=[],seen=new Set(),stats={examined:0,limited:false};
 // As the threshold rises, components only merge. Equal minimum face
 // and size therefore identify the same component without hashing its faces.
 const thresholds=[1,2,3,4],sizes=new Map();
 function consider(set){
  if(set.size>LIMIT)return;
  const d=geometry(g,set);
  if(!d||d.depth>opt.maxMove)return;
  const choices=[d];
  // Step out from a tight neck only over its incident skirt. Prefer
  // a rim whose exterior faces support the estimated tangent plane.
  if(d.ratio>2.5&&d.ring.length<=16){
   const next=new Set(set);
   for(const v of d.ring)for(const f of fan(g,v))next.add(f);
   const other=next.size<=LIMIT&&geometry(g,next);
   if(other&&other.depth<=opt.maxMove&&dot(other.N,d.N)>.74&&other.r<2*d.r&&dot(sub(other.o,d.o),d.N)>0)choices.push(other);
  }
  for(const candidate of choices){
   const item=proposal(g,candidate);if(!item)continue;
   const key=candidate.ring.slice().sort((a,b)=>a-b).join('/');
   if(seen.has(key))continue;
   seen.add(key);found.push(item);
  }
 }
 for(const level of thresholds){
  progress((thresholds.indexOf(level)+1)/thresholds.length,'Freie Außenkonturen und Engstellen erfassen');
  for(let seed=0;seed<n;seed++){
   if(visited[seed]===level)continue;
   let end=1,edges=0,closed=true;
   queue[0]=seed;visited[seed]=level;
   for(let j=0;j<end;j++){
    const f=queue[j];
    for(let i=3*f;i<3*f+3;i++){
     const h=g.neighbors[i];
     if(h<0){closed=false;continue;}
     if(levels[i]>=level){edges++;continue;}
     if(visited[h]!==level){visited[h]=level;queue[end++]=h;}
    }
   }
   if(!closed||end<10||end>LIMIT||edges<4||edges>2*end)continue;
   if(sizes.get(seed)===end)continue;
   sizes.set(seed,end);
   if(stats.examined>=24000||found.length>=2500){stats.limited=true;break;}
   stats.examined++;consider(new Set(queue.subarray(0,end)));
  }
  if(stats.limited)break;
 }
 found.sort((a,b)=>b.score-a.score);
 const faces=new Set(),sites=[];
 for(const item of found){
  const ids=new Set();
  for(const f of item.ids)for(const v of tri(g,f))for(const h of fan(g,v))ids.add(h);
  if(faces.size+ids.size>120000||sites.length>=2000){stats.limited=true;break;}
  sites.push(item);
  for(const f of ids)faces.add(f);
 }
 return {sites,faces,stats};
}

// Use one-sided derivatives from outside the fixed rim. For a quadratic
// profile, extrapolating half the radial derivative cancels its quadratic
// term. Opposite samples cancel a residual tilt. A robust median prevents
// a single bad shoulder from determining the height.
function surface(g,d,strength){
 const {ring,N,r,o,p,neighbors}=d,n=ring.length;
 const heights=[],outside=[];
 for(let i=0;i<n;i++){
  const [,b]=neighbors.get(ring[i]),t=normal(g,b);
  outside.push(t);
  const c=dot(t,N);
  if(c<.45)continue;
  const mid=add(p[i],sub(p[(i+1)%n],p[i]),.5);
  const along=sub(mid,N.map(x=>x*dot(mid,N)));
  heights.push(dot(mid,N)+.5*dot(along,t)/c);
 }
 if(heights.length<.65*n)return;
 // Two continuous planes meeting at a sharp edge require a crease
 // through the patch. A smooth fan cannot reproduce that feature.
 for(let i=0;i<n;i++){
  const a=outside[i],b=outside[(i+1)%n];
  if(dot(a,b)<.76&&dot(a,outside[(i+n-1)%n])>.985&&dot(b,outside[(i+2)%n])>.985)return;
 }
 const z=quant(heights);
 if(Math.abs(z)>.26*r||heights.filter(h=>Math.abs(h-z)<=.24*r).length<.7*n)return;
 // Descend from the fit until every boundary crease meets its own
 // original angle bound. Do not bend the rim to force a match.
 const target=z-(1-strength)*Math.min(d.depth,.38*r);
 for(let i=0;i<=6;i++){
  const h=target-i*r/32;
  if(h<-.35*r)break;
  const patch=cap(g,d,add(o,N,h).map(Math.fround),outside);
  if(patch)return patch;
 }
}
function cap(g,d,center,outside){
 const {ring,N,r,neighbors}=d,n=ring.length;
 const verts=ring.map(v=>point(g,v)),keys=ring.slice(),children=[],parents=[];
 const mid=verts.length;
 verts.push(center);keys.push(-1);
 let prev,first,volume=0;
 for(let i=0;i<n;i++){
  const j=(i+1)%n,t=[verts[i],verts[j],center],A=area(t),u=unit(A);
  const [a]=neighbors.get(ring[i]);
  if(dot(u,N)<.65||norm(A)<.035*t.reduce((s,q,k)=>s+norm(sub(q,t[(k+1)%3]))**2,0))return;
  const angle=v=>Math.acos(Math.max(-1,Math.min(1,dot(outside[i],v))));
  if(angle(u)>Math.min(1.05,Math.max(.19,angle(normal(g,a))+.085)))return;
  if(prev&&dot(prev,u)<.84)return;
  if(!i)first=u;
  prev=u;
  children.push([i,j,mid]);parents.push(a);
 }
 if(dot(prev,first)<.84)return;
 for(const f of d.set){
  const t=Spatial.points(g,f);
  volume-=dot(sub(t[0],center),area(t))/6;
 }
 if(!(volume>.07*r*r*r))return;
 return {children,keys,verts,parents,volume};
}
// The replaced part must be a single orientable sheet. A point-only
// contact is allowed below the rim only if it separates into two complete
// fans; the second fan must stay entirely outside the filled volume.
function sheet(g,d){
 for(const v of d.vertices){
  const fs=fan(g,v);
  if(fs.length>32)return false;
  const local=fs.filter(f=>d.set.has(f));
  if(!d.rim.has(v)&&fs.length!==local.length){
   const parts=Foot.splitFans(g,v);
   if(!parts||!parts.some(q=>q.length===local.length&&q.every(f=>d.set.has(f))))return false;
  }
  const rim=d.rim.has(v);
  // Start at the incoming boundary edge, end at the outgoing one.
  const start=rim?local.find(h=>!d.set.has(g.neighbors[3*h+(tri(g,h).indexOf(v)+2)%3])):local[0];
  if(start===undefined)return false;
  let f=start,count=0;
  do{
   if(f<0||!d.set.has(f))break;
   count++;
   f=g.neighbors[3*f+tri(g,f).indexOf(v)];
  }while(f!==start&&count<=local.length);
  if(count!==local.length||(rim?d.set.has(f):f!==start))return false;
 }
 return true;
}
// A visible rim on a side wall is insufficient. Verify the direction
// of the first surface hit and a distinct material exit beyond it.
function backingRay(g,d,p,state){
 const {rays}=state.budget,N=d.N;
 const dir=N.map(x=>-x),hits=[],limit=Math.max(d.r*8,d.span*20);
 const box=Basin.bounds([p,add(p,dir,limit)]);
 if(!Spatial.queryGroup(g,box,f=>{
  const t=Spatial.rayTriangle(p,dir,Spatial.points(g,f));
  if(t<=limit)hits.push({f,t});
  if(hits.length>64)return false;
 },rays)||hits.length>64||hits.length<2)return false;
 hits.sort((a,b)=>a.t-b.t);
 const first=hits[0];
 if(!d.set.has(first.f)||dot(normal(g,first.f),N)<.05||first.t<.12*d.r)return false;
 const next=hits.find(q=>q.t>first.t+.0001*d.r);
 if(!next||next.t-first.t<.06*d.r||dot(normal(g,next.f),N)>-.05)return false;
 if(d.set.has(next.f)||state.prior.has(next.f))return false;
 if(state.domain&&!inside(state.domain,add(p,dir,next.t)))return false;
 state.walls.add(next.f);
 return true;
}
function backed(g,d,patch,state){
 const center=patch.verts.at(-1);
 state.walls=new Set();
 if(!Spatial.clearRay(g,center,d.N,d.set,state.budget.rays)||!backingRay(g,d,center,state))return false;
 // Sample towards the rim in addition to the per-triangle visibility,
 // disk topology and full swept-volume tests. Reserve every rear hit.
 for(let i=0;i<d.ring.length;i++){
  const p=patch.verts[i];
  if(!backingRay(g,d,add(center,sub(p,center),.35),state))return false;
 }
 return true;
}
// Regular concentric terraces, conical seats and spherical machined
// pockets can be watertight disks too. Require irregular depth at a
// common radial distance before touching a regular circular opening.
function regularPocket(g,d){
 const radial=q=>norm(add(q,d.N,-dot(q,d.N)));
 const radii=d.p.map(radial);
 if(Math.max(...radii)-Math.min(...radii)>.05*d.r)return false;
 const levels=[];
 for(const v of d.vertices){
  if(d.rim.has(v))continue;
  const q=sub(point(g,v),d.o),r=radial(q),h=dot(q,d.N);
  const a=levels.find(s=>Math.abs(s.r-r)<.04*d.r);
  if(!a)levels.push({r,h});
  else if(Math.abs(h-a.h)>.07*d.r)return false;
 }
 return true;
}
// The first disk has already been replaced. Accept a retired point
// contact only if the entire first fan is gone, no vertex at the pinch
// survives in the new geometry, and the complete disjoint second fan
// belongs to this disk. Actual supporting faces are never released.
function retiredContact(g,d,f,state){
 const owner=state.stationary.contact?.(f);
 if(!owner||!state.previous||!owner.every(h=>state.removed.has(h)))return false;
 for(const v of tri(g,f)){
  if(d.rim.has(v))continue;
  const fans=Foot.splitFans(g,v);
  if(!fans)continue;
  const local=fans.find(q=>q.includes(f)),other=fans.find(q=>q!==local);
  if(!local.every(h=>d.set.has(h))||!other.every(h=>owner.includes(h)))continue;
  const p=point(g,v);
  let clear=true;
  if(Spatial.queryGroup(state.previous,[...p,...p],()=>{clear=false;return false;},state.budget.rays)&&clear)return true;
 }
 return false;
}
function check(g,d,state){
 const {opt,pos,prior,locks,previous,budget,boxes,stationary}=state;
 const {set,vertices,ring}=d;
 let paired=false;
 for(const f of set){
  if(prior.has(f))return reject(state,'reserved');
  if(stationary?.has(f)){
   if(!retiredContact(g,d,f,state))return reject(state,'reserved');
   paired=true;
  }
 }
 if(d.span>opt.maxMove||d.depth>opt.maxMove*opt.deepStrength)return reject(state,'depth');
 const ref=pos.get(set.values().next().value);
 if(ref===undefined||opt.current[ref]>0xffffff||opt.original[ref]>0xffffff)return reject(state,'color');
 for(const v of vertices){
  if(locks.has(v))return reject(state,'locked');
  for(const f of fan(g,v)){
   const j=pos.get(f);
   if(j===undefined||opt.current[j]!==opt.current[ref]||opt.original[j]!==opt.original[ref])return reject(state,'color');
  }
 }
 if(!sheet(g,d))return reject(state,'fan');
 if(regularPocket(g,d))return reject(state,'regular');
 if(Basin.planarFloor(g,d)){
  if(d.ratio<(state.seam?6:12)||d.rough<12)return reject(state,'floor');
  let bottom=0;
  for(const f of set)if(dot(normal(g,f),d.N)>.85&&tri(g,f).every(v=>dot(sub(d.o,point(g,v)),d.N)>.9*d.depth))bottom+=g.areas[f];
  let width=d.r;
  for(const v of vertices){
   const q=sub(point(g,v),d.o);
   width=Math.max(width,norm(add(q,d.N,-dot(q,d.N))));
  }
  if(bottom>.18*Math.PI*width*width)return reject(state,'plane');
 }
 const patch=surface(g,d,opt.deepStrength);if(!patch)return reject(state,'shape');
 const box=Basin.bounds([...patch.verts,...Array.from(vertices,v=>point(g,v))]);
 if(boxes.some(b=>Basin.overlaps(box,b)))return reject(state,'overlap');
 if(!backed(g,d,patch,state))return reject(state,'wall');
 if(!Basin.clearVolume(g,d,patch,previous,budget,box))return reject(state,'clearance');
 const replace=Uint32Array.from(set).sort(),parents=Uint32Array.from(patch.parents);
 const positions=Float32Array.from(patch.children.flatMap(t=>t.flatMap(i=>patch.verts[i])));
 const candidate={replace,positions,parents};
 const local={validationBudget:budget.checks,maxMove:opt.maxMove*opt.deepStrength,current:replace.map(f=>opt.current[pos.get(f)]),original:replace.map(f=>opt.original[pos.get(f)])};
 try{
  Mesh.validateReplacement(g,replace,{patch:candidate,vertices:[]},local);
 }catch(e){
  if(!e.geometryValidation)throw e;
  return reject(state,'contact');
 }
 return {box,candidate,volume:patch.volume,paired};
}
// A sleeve can expose a blind pocket across the cut. In that case the
// source disk only exists *after* clipping. Work on the actual joined
// mesh, then compose its face mapping back to original input IDs.
function refineSeams(g,base,plans,faces,opt,stationary,locked,parent,report){
 const joint=root.SurfaceJoint214||(typeof require==='function'&&require('./surface-joint-v214.js'));
 const zones=plans.flatMap(p=>p.joints||[]);
 if(!zones.length)return base;
 const local=joint.localMesh(g,base,zones);
 if(!local){report.limited=true;return base;}
 const {mesh,source,lookup,bounds}=local,old=base.fit.patch;
 const scan=prepare(mesh,opt);
 report.limited||=scan.stats.limited;
 const evidence=new Map(),fixed=new Set(locked),prior=new Set(base.faces);
 const owner=new Map();
 plans.forEach((p,i)=>{for(const f of p.patch.replace)owner.set(f,i);});
 const original=f=>source[f]<0?old.parents[~source[f]]:source[f];
 const candidates=[];
 for(const {ids} of scan.sites){
  const first=ids.find(f=>source[f]<0);
  if(first===undefined||!ids.some(f=>source[f]>=0))continue;
  const i=owner.get(original(first));
  if(i===undefined||ids.some(f=>source[f]<0?owner.get(original(f))!==i:
    prior.has(source[f])||parent.prior.has(source[f])||stationary?.has(source[f])))continue;
  const d=geometry(mesh,new Set(ids)),axis=plans[i].axis;
  // Restrict to a small lip at the wide end. Never resurface the shaft.
  if(!d||d.span>.55*axis.r||d.r>.25*axis.r)continue;
  const zone=plans[i].joints.find(z=>norm(sub(d.o,z.o))<1.8*z.r&&
   [...d.vertices].every(v=>dot(sub(point(mesh,v),z.o),z.dir)>=-.08*z.r));
  if(!zone||![...d.vertices].every(v=>lookup[v]===undefined||!fixed.has(lookup[v])))continue;
  const domain=bounds[zones.indexOf(zone)];
  if(!inside(domain,d.o,2*d.span))continue;
  for(const v of d.vertices)for(const f of fan(mesh,v))evidence.set(original(f),-1);
  candidates.push({i,d,domain});
 }
 if(!candidates.length)return base;
 for(let i=0;i<faces.length;i++)if(evidence.has(faces[i]))evidence.set(faces[i],i);
 const state={prior:new Set(),locks:new Set(),boxes:[],budget:parent.budget,reasons:report.reasons,
  pos:{get(f){const i=evidence.get(original(f));return i>=0?i:undefined;}},opt,seam:true};
 const cut=new Set(),extra=[],skip=new Set(old.replace);
 const current=Basin.previousGeometry(g,base),ignore=new Set();
 const offset=base.faces.length-old.replace.length;
 let count=old.parents.length;
 for(const {i,d,domain} of candidates){
  if(state.budget.rays.left<=0||state.budget.pairs<=0||state.budget.checks.left<=0||extra.length>=16){
   report.limited=true;break;
  }
  state.domain=domain;
  const out=check(mesh,d,state);
  if(!out)continue;
  const {candidate,box}=out,native=[],children=[];
  for(const f of d.set){
   if(source[f]<0)children.push(~source[f]);else native.push(source[f]);
  }
  // The local bounds contain the entire fill and all backing segments.
  // Verify the outward ray against distant parts of the full scene too.
  const p=Array.from(candidate.positions.subarray(6,9));
  for(const h of native)skip.add(h);
  for(const h of children)ignore.add(h+offset);
  const clear=Spatial.clearRay(g,p,d.N,skip,state.budget.rays)&&Spatial.clearRay(current,p,d.N,ignore,state.budget.rays);
  for(const h of native)skip.delete(h);
  for(const h of children)ignore.delete(h+offset);
  if(!clear)continue;
  const delta=candidate.parents.length-children.length;
  if(count+delta>160000){report.limited=true;break;}
  count+=delta;
  for(const f of state.walls){
   state.prior.add(f);
   if(source[f]>=0)parent.fairWalls?.add(source[f]);
  }
  for(const f of d.set)state.prior.add(f);
  for(const h of children)cut.add(h);
  state.boxes.push(box);
  extra.push({...candidate,replace:Uint32Array.from(native),parents:candidate.parents.map(original)});
  const solid=base.stats.depth.solid[i];
  solid.source+=native.length;solid.children+=delta;solid.volume+=out.volume;
  report.accepted++;report.seams++;report.source+=native.length;
  report.children+=candidate.parents.length;report.retired+=children.length;report.volume+=out.volume;
  report.maxShift=Math.max(report.maxShift,d.depth);
 }
 if(!extra.length)return base;
 const positions=new Float32Array(old.positions.length-cut.size*9),parents=new Uint32Array(positions.length/9);
 for(let i=0,j=0;i<old.parents.length;i++){
  if(cut.has(i))continue;
  positions.set(old.positions.subarray(9*i,9*i+9),9*j);
  parents[j++]=old.parents[i];
 }
 return Basin.combine({...base,fit:{...base.fit,patch:{...old,positions,parents}}},extra,state.boxes,report);
}
function inside(box,p,margin=0){
 return p.every((x,k)=>x>box[k]+margin&&x<box[k+3]-margin);
}
function apply(g,scan,base,faces,opt,stationary,plans=[],locked=[],walls){
 if((!scan.sites.length&&!plans.length)||!(opt.deepStrength>0&&opt.deepStrength<=1))return base;
 const pos=new Map();
 for(let i=0;i<faces.length;i++)if(scan.faces.has(faces[i]))pos.set(faces[i],i);
 const budget={rays:{left:5000000},pairs:4000000,checks:{left:6000000}};
 const state={previous:Basin.previousGeometry(g,base),opt,pos,stationary,fairWalls:walls,prior:new Set(base.faces),
  removed:new Set(base.fit.patch?.replace),locks:new Set(opt.lockedVertices||[]),boxes:[],budget,reasons:{}};
 const extra=[],report={...scan.stats,accepted:0,paired:0,seams:0,retired:0,volume:0,source:0,children:0,maxShift:0,reasons:state.reasons};
 for(const {ids} of scan.sites){
  if(budget.rays.left<=0||budget.pairs<=0||budget.checks.left<=0||extra.length>=192){
   report.limited=true;break;
  }
  const d=geometry(g,new Set(ids));
  if(!d)continue;
  const out=check(g,d,state);
  if(!out)continue;
  if((base.fit.patch?.parents.length||0)+report.children+out.candidate.parents.length>160000){
   report.limited=true;break;
  }
  if(out.paired)report.paired++;
  // Backing rays still traverse the original BVH. Neither a fixed
  // wall nor a discarded source triangle may become a later fill.
  for(const f of state.walls){state.prior.add(f);walls?.add(f);}
  for(const f of d.set)state.prior.add(f);
  extra.push(out.candidate);state.boxes.push(out.box);
  report.accepted++;report.source+=ids.length;report.children+=out.candidate.parents.length;
  report.volume+=out.volume;
  report.maxShift=Math.max(report.maxShift,d.depth);
 }
 report.limited||=budget.rays.left<=0||budget.pairs<=0||budget.checks.left<=0;
 const stats={...base.stats,...base.fit.stats,limited:base.stats.limited||report.limited,
  depth:{...base.fit.stats.depth,freeform:report}};
 const out=Basin.combine({...base,stats,fit:{...base.fit,stats}},extra,state.boxes,report);
 const result=refineSeams(g,out,plans,faces,opt,stationary,locked,state,report);
 result.stats.limited||=report.limited;
 return result;
}
const api={prepare,geometry,proposal,apply,check};root.SurfaceFreeform214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
