/* Find a single narrow opening on the actual repaired mesh. A short
   loop alone is never permission to close a hole. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Free=root.SurfaceFreeform214||(typeof require==='function'&&require('./surface-freeform-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const Mesh=root.SurfaceRemesh214||(typeof require==='function'&&require('./surface-remesh-v214.js'));
const Joint=root.SurfaceJoint214||(typeof require==='function'&&require('./surface-joint-v214.js'));
const {point,tri,unit,cross,norm,add,dot,quant}=S;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);

// Flood the inward side with just the proposed mouth sealed. A second
// exit leads out of this disk or makes the Euler / boundary test fail.
function interior(g,edges,allowed,work){
 const stop=new Set(edges),set=new Set([Math.floor(edges[0]/3)]);
 for(const f of set){
  if(--work.left<0||!allowed.has(f)||!g.areas[f])return;
  for(let i=3*f;i<3*f+3;i++){
   const h=g.neighbors[i];
   if(h<0)return;
   if(!stop.has(i))set.add(h);
  }
  if(set.size>256)return;
 }
 if(set.size<12)return;
 for(const i of edges)if(!set.has(Math.floor(i/3))||set.has(g.neighbors[i]))return;
 return set;
}

// Demand a steep, irregular side chamber under the lip, not merely
// a dimple, a straight bore or the flat bottom of a machined recess.
function chamber(g,d){
 if(d.depth<1.5*d.r||d.ratio<4||d.rough<8||!Free.proposal(g,d))return false;
 let reach=0;
 for(const v of d.vertices){
  if(fan(g,v).length>24)return false;
  if(d.rim.has(v))continue;
  const q=sub(point(g,v),d.o),h=dot(q,d.N);
  if(h>-.12*d.r)return false;
  reach=Math.max(reach,norm(add(q,d.N,-h)));
  // Free.check verifies that a point contact is exactly two disjoint
  // closed fans. Its second fan must stay behind the rim and outside
  // the swept volume, and will be reserved for the rest of this pass.
  for(const f of fan(g,v))if(!d.set.has(f)&&
   tri(g,f).some(w=>dot(sub(point(g,w),d.o),d.N)>-.5*d.r))return false;
 }
 if(reach<1.45*d.r)return false;
 // The exterior triangle and its next fan must both support the rim.
 for(const v of d.ring){
  const [,outer]=d.neighbors.get(v);
  if(dot(normal(g,outer),d.N)<.68)return false;
  const w=tri(g,outer).find(a=>!d.rim.has(a));
  if(w===undefined||fan(g,w).length>24||
     quant(Array.from(fan(g,w),f=>dot(normal(g,f),d.N)))<.55)return false;
 }
 return true;
}
function find(g,allowed,work){
 const seen=new Set(),found=[];
 function consider(ring,edges,N){
  const k=ring.length,center=ring.reduce((a,v)=>add(a,point(g,v),1/k),[0,0,0]);
  const q=ring.map(v=>sub(point(g,v),center));
  let A=[0,0,0];
  for(let j=0;j<k;j++){
   const c=cross(q[j],q[(j+1)%k]);
   if(dot(c,N)<=0)return;
   A=add(A,c);
  }
  const r=Math.sqrt(norm(A)/(2*Math.PI)),axis=unit(A);
  if(!(r>0)||dot(axis,N)<.74||q.some(x=>Math.abs(dot(x,axis))>.38*r||norm(x)>2.1*r))return;
  const key=edges.slice().sort((a,b)=>a-b).join('/');
  if(seen.has(key))return;
  if(seen.size>=5000){work.left=-1;return;}
  seen.add(key);
  const set=interior(g,edges,allowed,work);
  if(!set)return;
  const d=Free.geometry(g,set);
  if(d&&d.ring.length===k&&chamber(g,d)){
   found.push(d);
   if(found.length>=192)work.left=-1;
  }
 }
 // Start at an outward fold. Follow the normals on the *outside*,
 // including almost coplanar portions that a ridge flood misses.
 function start(v,f,i,h){
  const N=normal(g,h),step=sub(point(g,g.idx[3*f+(i+1)%3]),point(g,v)),pitch=norm(step);
  if(!pitch||dot(cross(normal(g,f),N),step)<=0)return;
  const ring=[v],edges=[];
  function extend(a,f,i,dir){
   if(work.left<=0)return;
   const b=g.idx[3*f+(i+1)%3];
   edges.push(3*f+i);
   if(b===v){
    if(ring.length>=4)consider(ring,edges,N);
   }else if(ring.length<8&&!ring.includes(b)&&fan(g,b).length<=24){
    ring.push(b);
    for(const next of fan(g,b)){
     if(--work.left<0)break;
     if(!allowed.has(next))continue;
     const t=tri(g,next),j=t.indexOf(b),other=g.neighbors[3*next+j],c=t[(j+1)%3];
     if(other<0||c===a||dot(normal(g,other),N)<.63)continue;
     const d=sub(point(g,c),point(g,b)),l=norm(d);
     if(l<.16*pitch||l>5*pitch||Math.abs(dot(d,N))>.72*l)continue;
     if(dot(cross(dir,d),N)<-.4*l*norm(dir)||dot(dir,d)<-.88*l*norm(dir))continue;
     extend(b,next,j,d);
    }
    ring.pop();
   }
   edges.pop();
  }
  extend(v,f,i,step);
 }
 for(const f of allowed){
  if(work.left<=0||found.length>=192){work.left=-1;break;}
  for(let i=0;i<3;i++){
   const h=g.neighbors[3*f+i];
   if(h>=0&&dot(normal(g,f),normal(g,h))<.17)start(g.idx[3*f+i],f,i,h);
  }
 }
 return found.sort((a,b)=>b.depth-a.depth);
}

function clearContacts(g,d,budget){
 const contacts=new Set();
 for(const v of d.vertices)if(!d.rim.has(v))
  for(const f of fan(g,v))if(!d.set.has(f))contacts.add(f);
 for(const f of contacts)for(const h of d.set){
  if(--budget.pairs<0||Mesh.unexpectedContact(Spatial.points(g,f),Spatial.points(g,h),tri(g,f),tri(g,h)))return false;
 }
 return true;
}
// The pre-pass BVH cannot see the other new caps. Test in both
// directions so accepting a later cap cannot cover an earlier exit.
function openBetween(a,b){
 for(let i=0;i<b.positions.length;i+=9){
  const face=[0,3,6].map(k=>b.positions.subarray(i+k,i+k+3));
  if(Spatial.rayTriangle(a.center,a.N,face)<Infinity)return false;
 }
 return true;
}
function apply(g,plans,base,faces,opt,fixed){
 if(!(opt.deepStrength>0&&opt.deepStrength<=1)||!base.fit.patch||
    !plans.length||base.fit.stats.depth?.solid?.length!==plans.length)return base;
 const regions=plans.flatMap(p=>p.joints||[]);
 if(!regions.length)return base;
 const report={accepted:0,source:0,children:0,maxShift:0,volume:0,limited:false,reasons:{}};
 const extra=[],boxes=[],caps=[],active=new Set(base.faces);
 function finish(){
  const stats={...base.stats,...base.fit.stats,limited:base.stats.limited||report.limited,
   depth:{...base.fit.stats.depth,throat:report}};
  const out=Basin.combine({...base,stats,fit:{...base.fit,stats}},extra,boxes,report);
  // A prior rim displacement already listed some of these faces.
  // Keep the displacement, replace the disk once, emit unique face IDs.
  if(extra.length)out.faces=Uint32Array.from(active).sort();
  return out;
 }
 const local=Joint.localMesh(g,base,regions);
 if(!local){report.limited=true;return finish();}
 const {mesh,source,lookup,bounds}=local;
 const scope=new Set(),allowed=new Set(),pos=new Map();
 for(const z of regions)for(const f of z.region)scope.add(f);
 for(let i=0;i<faces.length;i++)if(scope.has(faces[i]))pos.set(faces[i],i);
 for(let i=0;i<source.length;i++)if(pos.has(source[i])&&!fixed?.has(source[i]))allowed.add(i);
 const work={left:1800000},sites=find(mesh,allowed,work);
 report.limited=work.left<=0;
 report.candidates=sites.length;
 if(!sites.length)return finish();
 const locked=new Set(opt.lockedVertices),moved=new Set(base.fit.vertices);
 if(active.size!==base.faces.length){report.reasons.duplicateInput=1;return finish();}
 const skip=new Set(base.fit.patch.replace),earlier=Basin.previousGeometry(g,base);
 // previousGeometry numbers the surviving, previously changed native
 // triangles first. Only the faces actually being retired may be ignored.
 const previousID=new Map(),retired=new Set();
 for(const f of base.faces)if(!skip.has(f))previousID.set(f,previousID.size);
 const budget={rays:{left:4000000},pairs:1500000,checks:{left:3500000}};
 const state={budget,opt,boxes,prior:new Set(),locks:new Set(),reasons:report.reasons,
  pos:{get:f=>pos.get(source[f])}};
 let count=base.fit.patch.parents.length;
 for(const d of sites){
  if(budget.rays.left<=0||budget.pairs<=0||budget.checks.left<=0||extra.length>=24){
   report.limited=true;break;
  }
  // Require one connected region, a complete copy of every original
  // fan and room for both the swept volume and the backing segments.
  const index=regions.findIndex((z,i)=>d.span<=z.r&&
   d.o.every((x,j)=>x>bounds[i][j]+2*d.span&&x<bounds[i][j+3]-2*d.span)&&
   [...d.set].every(f=>z.region.has(source[f])));
  if(index<0)continue;
  if([...d.vertices].some(v=>{
   const id=lookup[v],fs=fan(mesh,v);
   return id===undefined||locked.has(id)||(!d.rim.has(v)&&moved.has(id))||
    fs.length>24||fs.length!==fan(g,id).length||
    fs.some(f=>source[f]<0||!tri(g,source[f]).includes(id));
  }))continue;
  // chamber() also sampled normals one vertex beyond the rim. Keep
  // those samples alive in both directions. Two sites can still share
  // an unchanged witness, but neither can replace the other's witness.
  const witnesses=new Set();
  for(const v of d.ring){
   const [,outer]=d.neighbors.get(v);
   const w=tri(mesh,outer).find(a=>!d.rim.has(a));
   for(const f of fan(mesh,w))witnesses.add(f);
  }
  if([...witnesses].some(f=>retired.has(f)))continue;
  state.domain=bounds[index];
  const out=Free.check(mesh,d,state);
  if(!out||!clearContacts(mesh,d,budget))continue;
  const {candidate,box}=out,native=candidate.replace.map(f=>source[f]).sort();
  if(count+candidate.parents.length>160000){report.limited=true;break;}
  const ignore=new Set();
  for(const f of native){
   skip.add(f);
   if(previousID.has(f))ignore.add(previousID.get(f));
  }
  const center=Array.from(candidate.positions.subarray(6,9));
  const clear=Spatial.clearRay(g,center,d.N,skip,budget.rays)&&
   (!earlier||Spatial.clearRay(earlier,center,d.N,ignore,budget.rays));
  for(const f of native)skip.delete(f);
  const cap={center,N:d.N,positions:candidate.positions};
  if(!clear||caps.some(c=>!openBetween(cap,c)||!openBetween(c,cap)))continue;
  caps.push(cap);
  // Do not permit a later fill to replace this rim, its witnesses or
  // the measured backing. Boxes also exclude intersecting chambers.
  for(const f of d.set)retired.add(f);
  for(const f of witnesses)state.prior.add(f);
  for(const f of state.walls)state.prior.add(f);
  for(const v of d.vertices)for(const f of fan(mesh,v))state.prior.add(f);
  for(const f of native)active.add(f);
  extra.push({...candidate,replace:native,parents:candidate.parents.map(f=>source[f])});
  boxes.push(box);
  count+=candidate.parents.length;
  report.accepted++;report.source+=native.length;report.children+=candidate.parents.length;
  report.maxShift=Math.max(report.maxShift,d.depth);
  report.volume+=out.volume;
 }
 report.limited||=budget.rays.left<=0||budget.pairs<=0||budget.checks.left<=0;
 return finish();
}
const api={find,apply};
root.SurfaceThroat214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
