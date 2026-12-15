/* Side profiles at the ends of a reconstructed sleeve. No camera, world
   axis, colour or model-specific landmark participates in detection. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const A=root.SurfaceAnalysis214||(typeof require==='function'&&require('./surface-analysis-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const {point,tri,add,dot,unit,norm,quant}=S;
const sub=(a,b)=>add(a,b,-1);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const box=(p,d)=>p.map(x=>x-d).concat(p.map(x=>x+d));
const LIMIT=24000;
function collect(g,plans,faces){
 let count=0,limited=false;
 for(const plan of plans){
  const {axis,patch}=plan,{r,n}=axis;
  const removed=new Set(patch.replace);
  plan.joints=[];
  for(const [i,o] of axis.ends.entries()){
   const dir=n.map(x=>i?x:-x);
   const eligible=f=>{
    if(f<0||removed.has(f)||!g.areas[f])return false;
    for(const v of tri(g,f)){
     const q=sub(point(g,v),o),a=dot(q,dir);
     if(a<-.4*r||a>6*r||norm(add(q,dir,-a))>3.7*r)return false;
    }
    return true;
   };
   const region=new Set();
   for(const f of removed)for(const h of g.neighbors.subarray(3*f,3*f+3))
    if(eligible(h))region.add(h);
   for(const f of region){
    if(region.size>LIMIT)break;
    for(const h of g.neighbors.subarray(3*f,3*f+3))if(!region.has(h)&&eligible(h))region.add(h);
   }
   if(region.size>LIMIT||count+region.size>48000){limited=true;continue;}
   if(region.size<32)continue;
   count+=region.size;
   // A narrow bend can leave the axis as well. Require width within
   // the same axial slice, independent of the slice's lateral offset.
   const slices=new Map();
   for(const f of region)for(const v of tri(g,f)){
    const q=sub(point(g,v),o),a=dot(q,dir),k=Math.floor(2*a/r);
    const radial=add(q,dir,-a);
    if(!slices.has(k))slices.set(k,{first:radial,far:radial,d:0});
    const slice=slices.get(k),d=norm(sub(radial,slice.first));
    if(d>slice.d){slice.d=d;slice.far=radial;}
   }
   const wide=new Set();
   for(const f of region)for(const v of tri(g,f)){
    const q=sub(point(g,v),o),a=dot(q,dir),k=Math.floor(2*a/r);
    if(norm(sub(add(q,dir,-a),slices.get(k).far))>2.65*r)wide.add(k);
   }
   if(!wide.size)continue;
   plan.joints.push({o,dir,r,region,wide});
   for(const f of region)faces.add(f);
  }
 }
 return limited;
}

// Re-index the actual post-repair neighbourhood including foreign faces.
// Changes to the original surface and replacement faces share one BVH.
// Only complete, original vertex fans can subsequently move.
function localMesh(g,base,zones){
 const {vertices,positions,patch}=base.fit;
 const replaced=new Set(patch.replace),moved=new Map();
 vertices.forEach((v,i)=>moved.set(v,Array.from(positions.subarray(3*i,3*i+3))));
 const ids=new Set(),budget={left:3000000},bounds=[];
 for(const {o,r,dir} of zones){
  const b=box(add(o,dir,3*r),6*r);
  bounds.push(b);
  if(!Spatial.queryGroup(g,b,f=>{
   if(!replaced.has(f))ids.add(f);
   if(ids.size>95000)return false;
  },budget)||ids.size>95000)return;
 }
 const source=[],map=new Map(),verticesAt=new Map(),xyz=[],idx=[],lookup=[];
 function put(p,v){
  if(v!==undefined&&map.has(v)){idx.push(map.get(v));return;}
  const key=p.join(',');
  if(!verticesAt.has(key)){verticesAt.set(key,xyz.length/3);xyz.push(...p);}
  const id=verticesAt.get(key);
  if(v!==undefined){map.set(v,id);lookup[id]=v;}
  idx.push(id);
 }
 const near=p=>bounds.some(b=>[0,1,2].every(j=>p.some(q=>q[j]>=b[j])&&p.some(q=>q[j]<=b[j+3])));
 for(const f of base.faces)if(!replaced.has(f)&&!ids.has(f)&&near(Array.from(tri(g,f),v=>moved.get(v)||point(g,v))))ids.add(f);
 if(ids.size>95000)return;
 for(const f of ids){
  source.push(f);
  for(const v of tri(g,f))put(moved.get(v)||point(g,v),v);
 }
 for(let i=0;i<patch.parents.length;i++){
  const ps=[0,3,6].map(k=>Array.from(patch.positions.subarray(i*9+k,i*9+k+3)));
  if(!near(ps))continue;
  if(source.length>=115000)return;
  source.push(~i); // negative indices identify the exact replacement triangle
  for(const p of ps)put(p);
 }
 const mesh=A.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 return {mesh,source,map,lookup,bounds};
}

// Estimate signed height from the edge-connected ring alone. A close
// foreign shell may veto a lift but cannot raise its target.
function proposal(mesh,v,r,budget){
 const fs=fan(mesh,v);
 if(fs.length<3||fs.length>16)return;
 const p=point(mesh,v);
 let n=[0,0,0];
 for(const f of fs){
  for(let i=0;i<3;i++){
   const h=mesh.neighbors[3*f+i];
   if(h<0)return;
  }
 }
 for(const f of fs)n=add(n,normal(mesh,f));
 n=unit(n);
 let shortest=Infinity,lap=0;
 const heights=[],ring=[];
 for(const f of fs){
  if(dot(normal(mesh,f),n)<.08)return;
  const t=tri(mesh,f),q=sub(point(mesh,t[(t.indexOf(v)+1)%3]),p);
  if(norm(q)>.5*r)return;
  ring.push(t[(t.indexOf(v)+1)%3]);
  shortest=Math.min(shortest,norm(q));
  lap+=dot(n,q)/fs.length;heights.push(dot(n,q));
 }
 if(lap<-.006*r||shortest<.003*r||new Set(ring).size!==fs.length)return;
 // Reject a bow-tie vertex with two independent closed fans.
 let cursor=fs[0];
 for(let i=0;i<fs.length;i++){
  const corner=tri(mesh,cursor).indexOf(v);
  if(corner<0)return;
  cursor=mesh.neighbors[3*cursor+corner];
  if((cursor===fs[0])!==(i===fs.length-1))return;
 }
 if(quant(heights,.75)<-.005*r)return;
 // Even a wide through-bore can have positive mean curvature in
 // the direction of the void. Opposite walls in the working volume
 // must veto this motion, including beyond the immediate clearance.
 if(!Spatial.clearRay(mesh,p,n,new Set(fs),budget))return;
 const rev=n.map(x=>-x);
 let blocked=false;
 if(!Spatial.queryGroup(mesh,box(p,.18*r),f=>{
  if(fs.includes(f))return;
  if(Spatial.rayTriangle(p,rev,Spatial.points(mesh,f))<.18*r){blocked=true;return false;}
 },budget)||blocked)return;
 return {p,n,ring,lap,r,limit:Math.min(.18*shortest,.05*r),d:0};
}
function limited(base){
 const stats={...base.stats,limited:true};
 return {...base,stats,fit:{...base.fit,stats}};
}
function apply(g,plans,base,faces,opt,stationary){
 try{return lift(g,plans,base,faces,opt,stationary);}
 catch(e){
  if(/Prüfbudget|Speicherbudget|sicheren Arbeitslimit/.test(e.message))return limited(base);
  if(/Kein stabiler überlappungsfreier Vorschlag/.test(e.message))return base;
  throw e;
 }
}
function lift(g,plans,base,faces,opt,stationary){
 const zones=plans.flatMap(p=>p.joints||[]);
 if(!zones.length||!base.fit.patch||!(opt.deepStrength>0&&opt.deepStrength<=1))return base;
 const local=localMesh(g,base,zones);
 if(!local)return limited(base);
 const {mesh,source,map,lookup}=local;
 const pos=new Map(),locked=new Set(opt.lockedVertices||[]),prior=new Set(base.faces);
 for(const {region} of zones)for(const f of region)pos.set(f,-1);
 for(let i=0;i<faces.length;i++)if(pos.has(faces[i]))pos.set(faces[i],i);
 for(const v of base.fit.vertices)locked.add(v);
 const seeds=new Map(),moves=new Map(),budget={left:12000000,angles:4000000};
 for(const {region,o,r,dir,wide} of zones){
  const candidates=new Set();
  for(const f of region)for(const v of tri(g,f))candidates.add(v);
  for(const id of candidates){
   if(locked.has(id)||!map.has(id))continue;
   const v=map.get(id),fs=fan(mesh,v),t=dot(sub(point(mesh,v),o),dir)/r;
   // Leave the sleeve seam and the neck of the flare fixed.
   if(seeds.has(v)||t<1||t>5.7||!wide.has(Math.floor(t*2)))continue;
   if(norm(add(sub(point(mesh,v),o),dir,-t*r))<1.75*r||fs.length!==fan(g,id).length)continue;
   const i=pos.get(source[fs[0]]);
   if(i===undefined||i<0||opt.current[i]===0xffffffff||opt.original[i]===0xffffffff)continue;
   if(!fs.every(f=>{
    const j=pos.get(source[f]);
    return !prior.has(source[f])&&!stationary?.has(source[f])&&region.has(source[f])&&j>=0&&opt.current[i]===opt.current[j]&&opt.original[i]===opt.original[j];
   }))continue;
   const q=proposal(mesh,v,r,budget);
   if(budget.left<0)return limited(base);
   if(!q)continue;
   if(seeds.size>=8000)return limited(base);
   seeds.set(v,q);
  }
 }
 // Projected Jacobi relaxation with a fixed outer boundary. Limit
 // the total normal displacement, not just each individual iteration.
 for(let step=0;step<5;step++){
  for(const q of seeds.values()){
   let d=q.lap;
   for(const v of q.ring){
    const t=seeds.get(v);
    if(t)d+=t.d*dot(q.n,t.n)/q.ring.length;
   }
   q.next=Math.min(q.limit,Math.max(0,d));
  }
  for(const q of seeds.values())q.d=q.next;
 }
 for(const [v,q] of seeds){
  if(q.d<.0015*q.r)continue;
  const target=add(q.p,q.n,q.d*opt.deepStrength).map(Math.fround);
  if(norm(sub(target,q.p))<=opt.maxMove&&norm(sub(target,q.p))>0)moves.set(v,target);
 }
 const stats={wallBlocked:0,foldBlocked:0,reducedSteps:0};
 if(!moves.size)return base;
 Fit.guardLift(mesh,moves,stats,{strictWall:true,sharedBudget:budget});
 if(!moves.size)return base;
 const active=prior,positions=new Map(),added=[];
 base.fit.vertices.forEach((v,i)=>positions.set(v,Array.from(base.fit.positions.subarray(3*i,3*i+3))));
 let max=base.stats.maxDisplacement||0;
 for(const [v,p] of moves){
  const id=lookup[v];
  for(const f of fan(g,id))active.add(f);
  positions.set(id,p);added.push(id);
  max=Math.max(max,norm(sub(p,point(g,id))));
 }
 const vertices=Uint32Array.from(positions.keys()).sort();
 const stream=new Float32Array(3*vertices.length);
 vertices.forEach((v,i)=>stream.set(positions.get(v),3*i));
 const details={...base.stats,maxDisplacement:max,acceptedVertices:vertices.length,
  depth:{...base.stats.depth,joint:{raised:moves.size}}};
 const featureVertices=Uint32Array.from(new Set([...(base.fit.featureVertices||[]),...added]));
 return {...base,stats:details,faces:Uint32Array.from(active).sort(),fit:{...base.fit,stats:details,vertices,positions:stream,featureVertices}};
}
const api={collect,apply,localMesh};root.SurfaceJoint214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
