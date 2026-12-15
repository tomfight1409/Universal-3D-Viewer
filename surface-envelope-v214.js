/* A multi-scale exterior rolling sphere marks vertices that recede
 * beneath the surrounding sheet. The test only proposes connected regions.
 * The rim, backing and swept volume are checked again on actual triangles. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const Basin=root.SurfaceBasin214||(typeof require==='function'&&require('./surface-basin-v214.js'));
const R=(root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'))).flankGeometry;
const {dot,cross,unit,norm,point,tri,quant,add}=S;
const normal=(g,f)=>g.normals.subarray(3*f,3*f+3);
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const sub=(a,b)=>add(a,b,-1);
const mean=ps=>ps.reduce((s,p)=>add(s,p,1/ps.length),[0,0,0]);
function deficits(g,v){
 const fs=fan(g,v);
 if(fs.length<4||fs.length>22)return 0;
 const p=point(g,v),nb=new Set();
 let sum=[0,0,0];
 for(const f of fs){
  if(!g.areas[f])return 0;
  sum=add(sum,normal(g,f),g.areas[f]);
  for(const w of tri(g,f))if(w!==v)nb.add(w);
 }
 if(fs.length!==nb.size)return 0;
 const edges=Array.from(nb,w=>sub(point(g,w),p)),pitch=quant(edges.map(norm));
 if(!(pitch>0))return 0;
 let n=unit(sum);
 const outer=new Set(nb);
 for(const w of nb){
  if(g.offsets[w+1]-g.offsets[w]>24)return 0;
  for(const f of fan(g,w))for(const a of tri(g,f))if(a!==v)outer.add(a);
 }
 const dirs=Array.from(outer,w=>sub(point(g,w),p));
 // For an exterior ball passing through p, maximize the separation
 // from the neighboring vertices by tilting towards open space.
 const h=dirs.map(e=>dot(e,e)/(9*pitch));
 let lowest=Infinity;
 for(let k=0;k<8;k++){
  let worst=-Infinity,i=0;
  for(let j=0;j<dirs.length;j++){
   const d=dot(dirs[j],n)-h[j];if(d>worst){worst=d;i=j;}
  }
  if(worst<=0)return 0;
  lowest=Math.min(lowest,worst);
  const a=dirs[i],length=dot(a,a);if(!length)return 0;
  n=unit(add(n,a,-Math.min(.6,worst*pitch/length)/pitch));
 }
 return lowest/pitch;
}
function region(g,set){
 const disk=R.boundaryDisk(g,set);if(!disk)return;
 const {ring,vertices}=disk;
 if(ring.length<5||ring.length>55||vertices.size-ring.length<2)return;
 const rim=ring.map(v=>point(g,v)),o=mean(rim),p=rim.map(v=>sub(v,o));
 const a=p.reduce((s,v,i)=>add(s,cross(v,p[(i+1)%p.length])),[0,0,0]),N=unit(a);
 const r=Math.sqrt(norm(a)/2/Math.PI);if(!(r>0))return;
 const dist=p.map(norm),e=p.map(v=>dot(v,N)/r);
 const err=Math.sqrt(e.reduce((s,x)=>s+x*x,0)/e.length);
 if(err>.35||Math.max(...dist)>2.35*r)return;
 let depth=0,rough=0,area=0,steep=0;
 const outer=[],outside=new Set();
 for(const v of vertices)depth=Math.max(depth,-dot(sub(point(g,v),o),N));
 if(depth<.18*r||depth>4.5*r)return;
 for(const f of set){
  area+=g.areas[f];
  const n=normal(g,f);
  for(const h of g.neighbors.subarray(3*f,3*f+3)){
   if(h<0)return;
   if(!set.has(h)){outside.add(h);outer.push(dot(normal(g,h),N));}
   else if(h>f){
    const t=dot(n,normal(g,h));
    if(t<.82)rough++;
    if(t<.55)steep++;
   }
  }
 }
 const align=quant(outer),worst=Math.min(...outer),ratio=area/(Math.PI*r*r);
 if(align<.64||worst<-.3||ratio<1.035)return;
 return {...disk,set,N,o,r,depth,err,align,worst,ratio,rough,steep,outside};
}
// The previous whole-model search supplies a geometric neighborhood only.
// A cut component must never look like a closed pit at a sampling boundary.
function candidate(d){
 return d&&d.outside.size>=5&&d.align>=.73&&d.worst>=.22&&d.err<=.235&&
  d.rough>=3&&d.steep>=1&&d.ratio>=1.08;
}
function heightCandidate(g,ids){
 return candidate(region(g,new Set(ids)));
}
// A pair of coplanar triangles on a lip can resemble a designed floor.
// Only distinguish the lip on strongly folded, deep pockets with a
// well aligned exterior. Retain the entire lower wall in the floor test.
function foldedLip(g,d){
 if(d.depth<.7*d.r||d.worst<.42||d.align<.77||d.ratio<1.6||d.ratio>18)return false;
 const rim=new Set(d.ring),lower=new Set();
 let folds=0;
 for(const f of d.set){
  if(dot(normal(g,f),d.N)<-.06)folds++;
  const t=tri(g,f);
  if(!t.some(v=>rim.has(v))||t.some(v=>dot(sub(point(g,v),d.o),d.N)<-.45*d.depth))lower.add(f);
 }
 return folds>=2&&lower.size>=4&&!Basin.planarFloor(g,{...d,set:lower});
}
function prepare(g,faces,opt,progress=()=>{}){
 const start=performance.now(),ids=new Set(),extra=new Set(),sites=[];
 let limited=false;
 for(const f of faces){
  if(ids.size>=400000){limited=true;break;}
  for(const v of tri(g,f))ids.add(v);
 }
 const scale=1+.2*(3-(opt.fillSensitivity??1));
 const mask=new Float32Array(g.vertices),pts=[];
 for(const v of ids){
  if(pts.length>=200000)return {sites:[],faces:new Uint32Array(),limited:true,searchMs:performance.now()-start};
  const k=deficits(g,v)/scale;mask[v]=k;if(k>=.035)pts.push(v);
 }
 const seen=new Uint8Array(g.vertices),sets=new Set();
 let stamp=0;
 scales:for(const threshold of [.035,.075,.14,.24,.4,.68]){
  progress(.94+.008*stamp,'Zusammenhängende Vertiefungen suchen');
  stamp++;
  for(const v of pts){
   if(seen[v]===stamp||mask[v]<threshold)continue;
   const q=[v],set=new Set();seen[v]=stamp;
   for(let j=0;j<q.length;j++)for(const f of fan(g,q[j])){
    if(q.length<105)set.add(f);
    for(const w of tri(g,f))if(mask[w]>=threshold&&seen[w]!==stamp){q.push(w);seen[w]=stamp;}
   }
   if(q.length<2||q.length>=105||set.size>222)continue;
   const key=q.sort((a,b)=>a-b).join(',');if(sets.has(key))continue;sets.add(key);
   if(sets.size>50000||sites.length>=4000||extra.size>=130000){limited=true;break scales;}
   const d=region(g,set);
   if(!candidate(d)||!d.ring.every(w=>ids.has(w))||d.depth>opt.maxMove)continue;
   if([...d.vertices].some(w=>fan(g,w).length>24))continue;
   sites.push(Uint32Array.from(set));
   for(const w of d.vertices)for(const h of fan(g,w))extra.add(h);
  }
 }
 return {sites,faces:Uint32Array.from(extra),
  limited,searchMs:performance.now()-start};
}

function frame(g,d){
 const {o,N,r,ring}=d;
 const u=unit(cross(N,sub(point(g,ring[0]),o))),v=cross(N,u),radius=2.1*r;
 const p2=id=>{
  const q=sub(point(g,id),o);
  return [dot(q,u)/radius,dot(q,v)/radius,dot(q,N)/radius];
 };
 const uv=ring.map(p2),side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 for(let i=0;i<uv.length;i++)for(let j=i+2;j<uv.length;j++){
  if(i===0&&j===uv.length-1)continue;
  const a=uv[i],b=uv[(i+1)%uv.length],c=uv[j],e=uv[(j+1)%uv.length];
  if(side(a,b,c)*side(a,b,e)<=0&&side(c,e,a)*side(c,e,b)<=0)return;
 }
 return {o,n:N,u,v,radius,p2,uv,world:(x,y,z)=>add(add(add(o,u,x*radius),v,y*radius),N,z*radius)};
}
function evaluate(c,x,y){return c[0]+x*c[1]+y*c[2]+x*x*c[3]+x*y*c[4]+y*y*c[5];}
// Reconstruct from the outer sheet. A separate object above a shoulder
// cannot contribute samples. Require witness pairs across the entire mouth.
function reference(g,d,chart,state,support){
 const {r,N,o}=d,{prior,b}=state;
 const view=N.map(x=>-x),box=o.map(x=>x-3.9*r).concat(o.map(x=>x+3.9*r));
 const rays=[],local=new Set();
 for(const a of [1.32,1.76,2.2])for(let i=0;i<20;i++){
  const t=i*Math.PI/10,x=a*Math.cos(t)/2.1,y=a*Math.sin(t)/2.1;
  rays.push({x,y,h:Infinity,f:-1,p:chart.world(x,y,1.5)});
 }
 let overflow=false;
 const complete=Spatial.queryGroup(g,box,f=>{
  if(local.size>=2200||(b.samples-=rays.length)<0){overflow=true;return false;}
  local.add(f);
  const pts=Spatial.points(g,f),[a,c,e]=Array.from(tri(g,f),chart.p2);
  const x0=Math.min(a[0],c[0],e[0]),x1=Math.max(a[0],c[0],e[0]);
  const y0=Math.min(a[1],c[1],e[1]),y1=Math.max(a[1],c[1],e[1]);
  for(const ray of rays){
   if(ray.x<x0||ray.x>x1||ray.y<y0||ray.y>y1)continue;
   const h=Spatial.rayTriangle(ray.p,view,pts);
   if(h<ray.h){ray.h=h;ray.f=f;}
  }
 },b.rays);
 if(!complete||overflow){b.limited=true;return;}
 const sheet=new Set([...d.outside].filter(f=>dot(normal(g,f),N)>.18));
 for(const f of sheet)for(const h of g.neighbors.subarray(3*f,3*f+3)){
  if(!local.has(h)||sheet.has(h)||d.set.has(h)||dot(N,normal(g,h))<=.16)continue;
  sheet.add(h);
 }
 const bands=[[],[],[]],sectors=[[],[]],pairs=new Set();
 rays.forEach(({x,y,h,f},i)=>{
  const z=1.5-h/chart.radius;
  if(!sheet.has(f)||prior.has(f)||dot(normal(g,f),N)<.49||Math.abs(z)>.51)return;
  support.add(f);bands[Math.floor(i/20)].push([x,y,z]);sectors[i%2].push([x,y,z]);
  pairs.add(i%20);
 });
 if(bands.some(a=>a.length<9)||sectors.some(a=>a.length<12))return;
 let n=0;
 for(let i=0;i<10;i++)if(pairs.has(i)&&pairs.has(i+10))n++;
 if(n<6)return;
 const samples=bands.flat(),fits=[...sectors,bands[0].concat(bands[1]),samples].map(R.fitQuadratic);
 if(fits.some(c=>!c||Math.hypot(c[1],c[2])>.63||Math.abs(c[0])>.26))return;
 const full=fits[3];
 const noise=quant(samples.map(([x,y,z])=>Math.abs(evaluate(full,x,y)-z)),.6);
 if(noise>.064||full[0]<-.08)return;
 for(const [x,y] of [[0,0],...chart.uv]){
  const h=fits.map(c=>evaluate(c,x*.65,y*.65));
  if(Math.max(...h)-Math.min(...h)>.105)return;
 }
 const offset=quant(chart.uv.map(([x,y,z])=>z-evaluate(full,x,y)));
 if(Math.abs(offset)>.15)return;
 const at=(x,y)=>Math.min(.105,Math.max(-.105,
  Math.min(...fits.map(c=>evaluate(c,x,y)))+Math.min(0,.35*offset)-.4*noise-.012));
 // A designed recess may follow the curvature of its host. Check the
 // depth relative to the fitted surface, not just a world-space plane.
 const rim=new Set(d.ring),levels=[];
 for(const id of d.vertices)if(!rim.has(id)){
  const [x,y,z]=chart.p2(id);
  levels.push(evaluate(full,x,y)-z);
 }
 if(levels.length>=4&&quant(levels,.25)>.065&&quant(levels,.9)-quant(levels,.1)<.025)return;
 return {at,error:Math.max(.02,noise)};
}
// A previously built membrane can lie well inside the measured envelope.
// Keep its exact triangulation and anchors when its entire footprint is
// the same disk. The inner points may only move towards the exterior.
function lift(chart,ref,d,old,ctx,strength){
 const verts=[],keys=[],ids=new Map(),children=[],parents=[];
 const {r,N,set,ring}=d;
 const map=new Map(ring.map(v=>[ctx.point(v).join(','),v]));
 const {u,v,radius,o}=chart;
 const coords=p=>[u,v,N].map(n=>dot(sub(p,o),n)/radius);
 let max=0,volume=0;
 const signed=ps=>dot(sub(ps[0],o),cross(sub(ps[1],o),sub(ps[2],o)));
 const outward=ps=>dot(unit(cross(sub(ps[1],ps[0]),sub(ps[2],ps[0]))),N)>.36;
 for(let j=0;j<old.children.length;j++){
  const before=old.children[j].map(i=>old.verts[i]);
  if(!outward(before))return;
  const t=old.children[j].map(i=>{
   const p=old.verts[i],key=p.join(',');
   if(ids.has(key))return ids.get(key);
   const id=verts.length;ids.set(key,id);
   const rim=map.get(key);keys.push(rim??-1);
   if(rim!==undefined){verts.push(p);return id;}
   const [x,y,z]=coords(p);
   let dist=Infinity;
   for(let k=0;k<chart.uv.length;k++){
    const a=chart.uv[k],b=chart.uv[(k+1)%ring.length],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
    dist=Math.min(dist,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));
   }
   const shift=Math.min(.09,.29*dist,Math.max(0,ref.at(x,y)-z))*.6*strength*radius;
   max=Math.max(max,shift);
   verts.push(add(p,N,shift).map(Math.fround));return id;
  });
  const a=t.map(i=>verts[i]);
  if(!outward(a))return;
  volume+=signed(a)-signed(before);
  parents.push(old.parents[j]);children.push(t);
 }
 if(!(max>.012*r&&volume>0))return;
 return {retained:old,verts,keys,children,parents,set,chart,max:max+d.depth,depth:d.depth};
}
// Clip an obstacle triangle against the five half spaces of a swept
// triangle. Exclude only the contact at the fixed rim on the lower plane.
function intrudes(points,planes){
 let polygon=points;
 for(const {origin,n,margin} of planes){
  const next=[];
  let a=polygon[polygon.length-1],s=dot(n,sub(a,origin))-margin;
  for(const p of polygon){
   const h=dot(n,sub(p,origin))-margin;
   if((s>=0)!==(h>=0))next.push(add(a,sub(p,a),s/(s-h)));
   if(h>=0)next.push(p);
   a=p;s=h;
  }
  if(!next.length)return false;
  polygon=next;
 }
 return true;
}
// Test the complete column in front of every new triangle, including
// narrow obstacles between rays. Reserve that volume for later patches.
function clearance(g,d,patch,previous,ignore,b){
 const {r,N}=d,delta=N.map(x=>2*r*x),margin=1e-8*r;
 const column=Basin.bounds(patch.verts.concat(patch.verts.map(p=>add(p,delta))));
 for(const t of patch.children){
  const p=t.map(i=>patch.verts[i]),end=p.map(q=>add(q,delta));
  const n=unit(cross(sub(p[1],p[0]),sub(p[2],p[0])));
  if(!(dot(n,N)>.15))return;
  const planes=p.map((q,i)=>({origin:q,n:unit(cross(N,sub(p[(i+1)%3],q))),margin:0}));
  planes.push({origin:p[0],n,margin},{origin:end[0],n:n.map(v=>-v),margin:0});
  const range=Basin.bounds([...p,...end]);
  for(const mesh of [g,previous]){
   if(!mesh)continue;
   let blocked=false;
   const complete=Spatial.queryGroup(mesh,range,f=>{
    if(mesh===g?d.set.has(f):ignore.has(f))return;
    if(intrudes(Spatial.points(mesh,f),planes)){blocked=true;return false;}
   },b.rays);
   if(!complete||blocked)return;
  }
 }
 return column;
}
function build(g,d,state){
 const {b,prior,stationary,locked,pos,opt,previous,boxes,reject}=state;
 const {r,N,vertices,set,ring}=d;
 const parts=new Set(),ignore=new Set(),verts=[],children=[],parents=[];
 for(const f of set){
  const part=state.parts.get(f);
  if(stationary.has(f))return reject('support');
  if(part)parts.add(part);
  else if(prior.has(f))return reject('taken');
 }
 for(const part of parts){
  if(part.consumed||part.protected||!part.ids.length||part.ids.length>320||[...part.set].some(f=>!set.has(f)))return reject('partial');
  for(const id of part.ids){
   ignore.add(state.shift+id);parents.push(state.parents[id]);
   children.push([verts.length,verts.length+1,verts.length+2]);
   for(let j=0;j<3;j++)verts.push(Array.from(state.data.subarray(9*id+3*j,9*id+3*j+3)));
  }
 }
 const exact=parts.size===1&&parts.values().next().value.set.size===set.size;
 if(!candidate(d)||d.depth>opt.maxMove||
    !exact&&Basin.planarFloor(g,d)&&!(state.height&&foldedLip(g,d)))return reject('detail');
 const chart=frame(g,d);if(!chart)return reject('rim');
 const around=new Set();
 for(const v of vertices){
  if(g.offsets[v+1]-g.offsets[v]>24||locked.has(v))return reject('color');
  for(const h of fan(g,v))around.add(h);
 }
 if([...around].some(f=>!pos.has(f)||prior.has(f)&&!set.has(f)&&d.outside.has(f)))return reject('prior');
 const fs=Uint32Array.from(around).sort();
 const local={maxMove:opt.maxMove*opt.deepStrength,fillSensitivity:opt.fillSensitivity,
  current:fs.map(f=>opt.current[pos.get(f)]),original:fs.map(f=>opt.original[pos.get(f)])};
 if(local.current.some(c=>c!==local.current[0]||c>0xffffff)||
    local.original.some(c=>c!==local.original[0]||c>0xffffff))return reject('color');
 const ctx=R.automaticContext(g,fs,local,state.edgeCache);
 if(!ctx||[...vertices].some(v=>ctx.locked.has(v)))return reject('edge');
 const support=new Set(),ref=state.isolatedReference?
  state.isolatedReference(g,d,chart,support):reference(g,d,chart,state,support);
 if(!ref)return reject('fit');
 const budget={rays:b.rays,walk:62000};
 const contacts=state.isolatedReference&&stationary.separate?new Set():undefined;
 if(!Foot.verifyBackedDisk(g,[...set],fs,N,budget,support,state.isolatedReference?d:null,contacts)||
    [...support].some(f=>prior.has(f)))return reject('wall');
 const disk={...d,uv:chart.uv,rim:new Set(ring),folded:true,riseReserve:1-opt.deepStrength*(state.height??1)};
 if(state.height){
  disk.lipMargin=Math.min(.07,d.err*r/chart.radius);
  disk.heightFraction=state.height;
 }
 if(children.length)disk.prior={verts,children,parents};
 const patch=exact?lift(chart,ref,d,disk.prior,ctx,opt.deepStrength):R.triangulate(chart,ref,disk,ctx,local);
 if(!patch||!(patch.max<=local.maxMove)||patch.children.length>4*set.size)return reject('mesh');
 if(!Number.isFinite(R.patchContinuity(g,patch,true)))return reject('bend');
 const box=Basin.bounds([...patch.verts,...Array.from(vertices,v=>point(g,v))]);
 const column=clearance(g,d,patch,previous,ignore,b);
 if(!column||state.exclusions?.some(q=>Basin.overlaps(q,box))||
    boxes.some((q,i)=>Basin.overlaps(q,column)||Basin.overlaps(state.columns[i],box)))return reject('clearance');
 if(boxes.some(q=>Basin.overlaps(q,box))||!Basin.clearVolume(g,d,patch,previous,b,box,ignore))return reject('volume');
 if(!R.valid(g,patch,ctx))return reject('touch');
 let fit;
 try{fit=R.checkedAutomaticPatch(g,fs,local,ctx,patch);}
 catch(error){
  if(!error.geometryValidation)throw error;
  if(/Prüflimit/.test(error.message))b.limited=true;
  return reject('invalid');
 }
 if(!fit||fit.vertices.length)return reject('invalid');
 return {fit,box,column,around,support,parts,contacts};
}
function components(g,old){
 const parts=new Map(),rest=new Set(old?.replace);
 for(const start of rest){
  const set=new Set([start]),part={set,ids:[]};rest.delete(start);
  for(const f of set){
   parts.set(f,part);
   for(const h of g.neighbors.subarray(3*f,3*f+3))if(rest.delete(h))set.add(h);
  }
 }
 if(old)for(let i=0;i<old.parents.length;i++){
  const part=parts.get(old.parents[i]);
  if(!part)return null;
  part.ids.push(i);
 }
 return parts;
}
// Replacing a prior patch is atomic. Only entire edge-connected components
// may be retired. A child always references a face of the original mesh.
function apply(g,plan,opt,pos,locked,base,stationary,progress=()=>{},reserved=[],withheld,supplement){
 const start=performance.now(),report=base.stats.depth,old=base.fit.patch;
 const stats=report[supplement?'height':'envelope']={examined:0,accepted:0,refined:0,source:0,children:0,filtered:0,
  reasons:{},searchMs:plan.searchMs,limited:plan.limited};
 if(!(opt.deepStrength>0&&opt.deepStrength<=1))return base;
 if(base.faces.length+(old?.parents.length||0)>200000){
  base.stats.limited=report.limited=stats.limited=true;return base;
 }
 const parts=supplement?new Map():components(g,old),gone=new Set(),sites=plan.sites.slice();
 if(!parts)throw Error('Fehlender Flächenbezug vor der Konturprüfung.');
 const formStart=(old?.parents.length||0)-(report.forms?.children||0);
 for(const part of new Set(parts.values())){
  // Leave fits of intentional edges and the optional removal pass intact.
  if(part.ids.some(i=>i>=formStart)){part.protected=true;continue;}
  if(part.set.size<10||part.set.size>180)continue;
  if(sites.length>=4600){stats.limited=true;break;}
  if(candidate(region(g,part.set)))sites.push(Uint32Array.from(part.set));
 }
 const prior=new Set(base.faces),boxes=[],extra=[],seen=new Set();
 const reject=k=>{stats.reasons[k]=(stats.reasons[k]||0)+1;};
 const b={rays:{left:40000000},samples:120000000,pairs:8000000};
 const state={parts,shift:base.faces.length-(old?.replace.length||0),data:old?.positions,parents:old?.parents,
  b,prior,stationary,locked,pos,opt,previous:Basin.previousGeometry(g,base),boxes,columns:[],reject,edgeCache:new Map()};
 if(supplement){
  state.height=1;
  for(const f of supplement.reserved)prior.add(f);
  state.exclusions=reserved.slice();
 }
 let children=old?.parents.length||0;
 const acceptedBoxes=[];
 sites.sort((a,b)=>b.length-a.length);
 const firstIsolated=sites.length;
 if(supplement?.isolated)sites.push(...supplement.isolated.slice().sort((a,b)=>b.length-a.length));
 for(let i=0;i<sites.length;i++){
  if(i===firstIsolated)state.isolatedReference=supplement.isolatedReference;
  if(!(i%64))progress(i/sites.length,supplement?'Füllhöhe und Rückwände prüfen':'Außenkontur und Durchgänge prüfen');
  if(b.rays.left<=0||b.samples<=0||b.pairs<=0||boxes.length>=160){b.limited=true;break;}
  const key=sites[i].slice().sort().join(',');
  if(seen.has(key))continue;
  seen.add(key);stats.examined++;
  const d=region(g,new Set(sites[i]));
  if(!d)continue;
  const item=build(g,d,state);
  if(!item)continue;
  // First establish the attainable cap with all the normal depth checks.
  // Rebuild a partial rise on that same rim, checking the actual triangles
  // and swept volume again. A lower cap can hit a fold or create a crease.
  const partial=supplement&&opt.fillHeight<1;
  const target=partial?build(g,d,{...state,height:opt.fillHeight}):item;
  const {box,column,around,support,fit,contacts}=target||item;
  children+=fit.patch.parents.length;
  for(const part of item.parts)children-=part.ids.length;
  if(children>160000){b.limited=true;break;}
  for(const part of item.parts){
   part.consumed=true;for(const f of part.set)gone.add(f);
  }
  for(const f of around)prior.add(f);
  for(const f of support){
   if(contacts?.has(f))stationary.separate(f,fit.patch.replace);
   else stationary.add(f);
  }
  boxes.push(box);state.columns.push(column);reserved.push(column);
  if(supplement){
   if(!supplement.matchesRange(g,d.ring,opt.craterRange)){stats.filtered++;continue;}
   if(!target)continue;
  }
  acceptedBoxes.push(box);extra.push(fit.patch);
  // A later lift can replace an earlier disk only in its entirety. Inherit
  // the exclusion without freeing this slot for a different candidate.
  if(withheld?.size&&fit.patch.replace.some(f=>withheld.has(f))){
   for(const f of fit.patch.replace)withheld.add(f);
   continue;
  }
  stats.accepted++;stats.refined+=Number(item.parts.size>0);
  stats.source+=fit.patch.replace.length;stats.children+=fit.patch.parents.length;
  report.maxShift=Math.max(report.maxShift,fit.stats.maxDisplacement);
 }
 if(gone.size){
  const parents=[],positions=[];
  old.parents.forEach((f,i)=>{if(!gone.has(f)){
   parents.push(f);positions.push(...old.positions.subarray(i*9,i*9+9));
  }});
  const patch={replace:old.replace.filter(f=>!gone.has(f)),parents:Uint32Array.from(parents),positions:Float32Array.from(positions)};
  base={...base,faces:base.faces.filter(f=>!gone.has(f)),fit:{...base.fit,patch}};
 }
 stats.ms=performance.now()-start;
 stats.limited||=!!b.limited||b.rays.left<=0||b.samples<=0||b.pairs<=0;
 report.limited||=stats.limited;base.stats.limited||=report.limited;
 return Basin.combine(base,extra,acceptedBoxes,report);
}
const api={prepare,apply,frame,clearance,heightCandidate};
root.SurfaceEnvelope214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
