/* One bounded pass over tubular sections, shared by brush and model repair. */
(function(root){
'use strict';
const S=root.SurfaceSections214||(typeof require==='function'&&require('./surface-sections-v214.js'));
const Arc=root.SurfaceArc214||(typeof require==='function'&&require('./surface-arc-v214.js'));
const Spatial=root.SurfaceSpatial214||(typeof require==='function'&&require('./surface-spatial-v214.js'));
const Fit=root.SurfaceFit214||(typeof require==='function'&&require('./surface-fit-v214.js'));
const {add,dot,cross,unit,norm,point,tri,quant,note}=S;
const clock=()=>performance.now();
const fan=(g,v)=>g.inc.subarray(g.offsets[v],g.offsets[v+1]);
const normal=(g,f)=>g.normals.subarray(f*3,f*3+3);
function box(pts){
 const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 for(const p of pts)for(let k=0;k<3;k++){b[k]=Math.min(b[k],p[k]);b[k+3]=Math.max(b[k+3],p[k]);}
 return b;
}
function closed(g,v){
 const fs=fan(g,v);
 if(fs.length<3||fs.length>32)return false;
 let f=fs[0];
 for(let i=0;i<fs.length;i++){
  const k=tri(g,f).indexOf(v);
  if(k<0)return false;
  f=g.neighbors[3*f+k];if(f<0||f===fs[0]&&i+1!==fs.length)return false;
 }
 return f===fs[0];
}
// Rank a local irregularity, not a clean groove or a uniformly sampled step.
// Require distributed inward residuals and varying slopes in both directions.
function evidence(t){
 const {cuts,r}=t,m=cuts.length,n=cuts[0].radii.length;
 let rough=0,rows=0;const angles=new Set();
 for(let i=1;i<m-1;i++){
  const a=cuts[i].radii;let count=0;
  for(let j=0;j<n;j++){
   const angular=(a[(j+n-2)%n]+a[(j+2)%n])/2-a[j];
   const axial=(cuts[i-1].radii[j]+cuts[i+1].radii[j])/2-a[j];
   if(angular>.009*r&&axial>.012*r){angles.add(j);count++;}
  }
  if(count){rough+=count;rows++;}
 }
 return rows>=3&&angles.size>=4?rough:0;
}
function prepare(g,seeds,marked,progress=()=>{}){
 const start=clock(),b=S.budget(),visited=new Set(),covered=new Set(),tracks=[],faces=new Set();
 let mask=null;
 if(marked){
  if(!(marked instanceof Uint32Array)||marked.length>100000||marked.some(f=>f>=g.faces))throw Error('Ungültige Reparaturmarkierung.');
  mask=new Set(marked);
  // Spread retries over the whole brush footprint, independent of screen order.
  const stride=Math.max(1,Math.ceil(marked.length/160));
  seeds=marked.filter((_,i)=>!(i%stride));
 }
 let attempts=0,fitMs=0,limited=false;
 for(const f of seeds){
  if(visited.has(f)||covered.has(f))continue;
  if(b.work<=0||b.profiles<=0||attempts>=1300||tracks.length>=48||faces.size>=130000){limited=true;break;}
  if(!(attempts++%32))progress(attempts/seeds.length,'Geschlossene Rohrquerschnitte verfolgen');
  visited.add(f);
  const t=S.track(g,f,b);
  if(!t)continue;
  const score=evidence(t);
  if(!score){note(b,'regular');continue;}
  const at=clock(),model=S.fit(t);fitMs+=clock()-at;
  if(!model){note(b,'fit');continue;}
  const local=[...t.faces].filter(id=>!mask||mask.has(id));
  if(local.length<12){note(b,'boundary');continue;}
  if(local.filter(id=>covered.has(id)).length>.6*local.length)continue;
  if(faces.size+local.length>130000){limited=true;continue;}
  for(const id of local){covered.add(id);faces.add(id);}
  tracks.push({model,score,local});
 }
 tracks.sort((a,b)=>b.score-a.score);
 const arcs=[],arcBudget={walk:60000,limited:false};
 for(const {model} of tracks)for(const side of [-1,1]){
  if(arcBudget.walk<=0){limited=true;break;}
  const arc=Arc.follow(g,model,side,arcBudget);
  if(!arc)continue;
  const local=mask?arc.ids.filter(f=>mask.has(f)):arc.ids;
  if(!local.length)continue;
  if(faces.size+local.length>130000){limited=true;continue;}
  for(const f of local)faces.add(f);
  arcs.push({...arc,model});
 }
 return {faces:Uint32Array.from(faces).sort(),tracks,arcs,stats:{reasons:b.reasons,attempts,detected:tracks.length,
  limited:limited||arcBudget.limited||b.work<=0||b.profiles<=0,sectionMs:clock()-start-fitMs,fitMs}};
}
// First hit must be an opposing wall on this very annulus. An interior
// void, unclassified second shell, axial hole or thin sheet vetoes the lift.
function backFace(g,v,s,t,b,forbidden){
 const origin=point(g,v),dir=s.dir.map(x=>-x),reach=3.5*t.r;
 let id=-1,nearest=reach;
 if(!Spatial.queryGroup(g,box([origin,add(origin,dir,reach)]),f=>{
  if(tri(g,f).includes(v))return;
  const h=Spatial.rayTriangle(origin,dir,Spatial.points(g,f));
  if(h<nearest){nearest=h;id=f;}
 },b))return -1;
 return id>=0&&t.faces.has(id)&&!forbidden.has(id)&&nearest>1.27*s.rho&&dot(dir,normal(g,id))>.42?id:-1;
}
function metric(ps){
 const [a,b,c]=ps,u=add(b,a,-1),v=add(c,a,-1),w=add(c,b,-1),n=cross(u,v),area=norm(n);
 return {n:unit(n),area,q:2*Math.sqrt(3)*area/(dot(u,u)+dot(v,v)+dot(w,w))};
}
function acceptable(a,b){
 return a.area>0&&b.area>=.70*a.area&&b.area<=1.45*a.area&&dot(a.n,b.n)>=.90&&b.q>=.80*a.q;
}
function affected(g,moves){
 const faces=new Set();
 for(const v of moves.keys())for(const f of fan(g,v))faces.add(f);
 return faces;
}
const coords=(g,ids,moves)=>Array.from(ids,v=>moves.get(v)||point(g,v));
// Always use the rounded endpoint and the original face fan as the baseline.
function stabilize(g,moves,prior){
 const faces=Array.from(affected(g,moves),f=>({ids:tri(g,f),a:metric(Spatial.points(g,f))}));
 for(let i=0;i<=12;i++){
  const bad=new Set();
  for(const {ids,a} of faces)if(!acceptable(a,metric(coords(g,ids,moves))))for(const v of ids)if(moves.has(v))bad.add(v);
  if(!bad.size)return true;
  if(i===12)return false;
  for(const v of bad){
   const p=prior?.get(v)||point(g,v),q=add(p,add(moves.get(v),p,-1),.5).map(Math.fround);
   if(q.every((x,j)=>x===p[j])&&!prior)moves.delete(v);else moves.set(v,q);
  }
 }
}
// Even agreeing global profiles can smooth across an intentional local
// contour. Compare opposite measured shoulders on the unwrapped tube.
function shoulder(t,s){
 const n=t.cuts[0].radii.length,x=s.theta*n/(2*Math.PI),y=s.u;
 const at=(u,v)=>{
  if(v<0||v>t.cuts.length-1)return NaN;
  const j=(u+n)%n,a=Math.floor(j),k=Math.min(t.cuts.length-2,Math.floor(v));
  if([t.cuts[k],t.cuts[k+1]].some(c=>c.uncertain[a]||c.uncertain[(a+1)%n]))return NaN;
  const value=c=>c.radii[a]+(j-a)*(c.radii[(a+1)%n]-c.radii[a]);
  return (1-v+k)*value(t.cuts[k])+(v-k)*value(t.cuts[k+1]);
 };
 const pairs=[];
 for(let i=0;i<6;i++){
  const dx=.38*Math.cos(Math.PI*i/6)*n/(2*Math.PI),dy=.38*Math.sin(Math.PI*i/6)*t.r/t.step;
  const r1=at(x+dx,y+dy),r2=at(x-dx,y-dy);
  if(Number.isFinite(r1+r2))pairs.push((r1+r2)*.5-s.rho);
 }
 return pairs.length>=4?quant(pairs,.65):0;
}
function rounded(p,dir,d){
 const q=add(p,dir,d).map(Math.fround);
 // Quantization may round past a strict cap. Keep the nearest component
 // towards the original point in that case, never extend the cap.
 if(norm(add(q,p,-1))<=d)return q;
 const slack=norm(add(q,add(p,dir,d),-1));
 const smaller=add(p,dir,Math.max(0,d-2*slack)).map(Math.fround);
 return norm(add(smaller,p,-1))<=d?smaller:p;
}
function propose(g,t,local,opt,permitted,forbidden,b){
 const moves=new Map(),goals=new Map(),candidates=new Set(),r=t.r;
 for(const f of local)for(const v of tri(g,f))candidates.add(v);
 for(const v of candidates){
  if(t.ends.has(v)||!closed(g,v)||!permitted(v))continue;
  const p=point(g,v),s=S.sample(t,p);
  if(!s||s.edge<.1*r||s.agreement>.043*r||Math.abs(s.rho-s.observed)>.044*r||
     s.rho<.56*r||s.rho>1.46*r)continue;
  const amount=Math.min(1.6*(shoulder(t,s)-.007*r),s.target-s.rho-Math.max((.015+.003*(3-opt.fillSensitivity))*r,.7*s.agreement));
  if(amount<.003*r)continue;
  const fs=fan(g,v);
  if(fs.some(f=>!t.faces.has(f)||dot(s.dir,normal(g,f))<.32))continue;
  if(backFace(g,v,s,t,b,forbidden)<0){note(b,'wall');continue;}
  const taper=Math.min(1,s.edge/(.82*r));
  const d=Math.min(amount,opt.maxMove,.065*r)*opt.deepStrength*taper*taper*(3-2*taper);
  const q=rounded(p,s.dir,.72*d);
  const goal=rounded(p,s.dir,d);
  if(norm(add(goal,p,-1))>=norm(add(q,p,-1))&&!q.every((x,k)=>x===p[k])){moves.set(v,q);goals.set(v,goal);}
 }
 return {moves,goals};
}

// A high quality pair alone is insufficient. Sample both old faces along the
// same local radial rays through both triangulations, checking both models.
function compare(t,old,next){
 let least=Infinity,best=-Infinity,total=0,n=0;
 for(const [a,b,c] of old)for(const w of [[1/3,1/3],[.2,.2],[.6,.2],[.2,.6],[.46,.46],[.08,.46],[.46,.08]]){
  const p=add(add(a,add(b,a,-1),w[0]),add(c,a,-1),w[1]),s=S.sample(t,p);
  if(!s||s.agreement>.043*t.r)return null;
  const start=add(p,s.dir,-.5*t.r);
  const hits=next.map(ps=>Spatial.rayTriangle(start,s.dir,ps)).filter(Number.isFinite);
  if(!hits.length||hits.length>1&&Math.abs(hits[0]-hits[1])>1e-7*t.r)return null;
  const after=s.rho+hits[0]-.5*t.r;
  for(const target of [s.target,s.target+s.agreement]){
   const gain=(Math.abs(target-s.rho)-Math.abs(target-after))/t.r;
   least=Math.min(least,gain);best=Math.max(best,gain);total+=gain;n++;
  }
 }
 return least>=-.00085&&best>.00052&&total/n>.00009?total/n:null;
}
function improvement(g,t,moves,e){
 const at=ids=>coords(g,ids,moves);
 const old=[at(tri(g,e.i)),at(tri(g,e.j))],next=[at(e.A),at(e.B)];
 const [a,b,c,d]=old.concat(next).map(metric),n=unit(add(a.n.map(x=>x*a.area),b.n,b.area));
 const was=Math.min(a.q,b.q),q=Math.min(c.q,d.q),ratio=(c.area+d.area)/(a.area+b.area);
 if(!(q>=Math.max(.18,1.12*was,was+.025)&&ratio>=.9&&ratio<=1.12&&
   dot(a.n,n)>.8&&dot(b.n,n)>.8&&dot(c.n,n)>.94&&dot(d.n,n)>.94&&dot(a.n,b.n)>.84))return null;
 const gain=compare(t,old,next);
 return gain?{...e,gain,delta:q-was}:null;
}
function refine(g,t,local,moves,eligible){
 const candidates=[],used=new Set(),chosen=[];
 for(const i of local){
  const ids=tri(g,i);
  if(!ids.every(v=>eligible.has(v)))continue;
  for(let k=0;k<3;k++){
   const j=g.neighbors[3*i+k];if(j<=i)continue;
   const a=ids[k],b=ids[(k+1)%3],c=ids[(k+2)%3],other=tri(g,j),h=other.indexOf(b);
   if(h<0||other[(h+1)%3]!==a)continue;
   const d=other[(h+2)%3];
   if(!eligible.has(d)||c===d||fan(g,c).some(f=>tri(g,f).includes(d)))continue;
   const vertices=[a,b,c,d];
   if(!vertices.some(v=>moves.has(v)))continue;
   const e=improvement(g,t,moves,{i,j,vertices,A:[c,d,b],B:[d,c,a]});
   if(e)candidates.push(e);
  }
 }
 candidates.sort((a,b)=>b.gain-a.gain||b.delta-a.delta);
 for(const e of candidates){
  if(e.vertices.some(v=>used.has(v)))continue;
  for(const v of e.vertices)used.add(v);
  chosen.push(e);
 }
 return chosen;
}
// Every movement has already passed the original fan and swept clearance
// checks. Check the tetrahedra spanned by the two alternative diagonals
// against the full mesh and each other at the final rounded positions.
function safeFlips(g,moves,edges,b){
 const checked=[],moved=affected(g,moves);
 const ordered=Array.from(moved,f=>({f,bounds:box(coords(g,tri(g,f),moves))}));
 for(const e of edges){
  const corners=coords(g,e.vertices,moves),hull=Fit.clearanceHull(corners);
  const out=[coords(g,e.A,moves),coords(g,e.B,moves)];
  let blocked=false;
  function check(f){
   if(f===e.i||f===e.j)return;
   const ids=tri(g,f),other=coords(g,ids,moves);
   if(!ids.some(v=>e.vertices.includes(v))){
    if(Fit.clearanceOverlap(hull,Fit.clearanceHull(other),b))blocked=true;
   }else for(let i=0;i<2;i++){
    const face=i?e.B:e.A;
    if(Spatial.intersects(out[i],other,face.filter(v=>ids.includes(v)).length>=2))blocked=true;
    const adjacent=face.filter(v=>ids.includes(v)).length===2;
    if(adjacent&&dot(metric(out[i]).n,metric(other).n)<.5)blocked=true;
   }
   if(blocked)return false;
  }
  if(!Spatial.queryGroup(g,hull.box,f=>{if(!moved.has(f))return check(f);},b))return [];
  for(const item of ordered){
   if(blocked)break;
   if(--b.left<0)return [];
   if(overlap(hull.box,item.bounds))check(item.f);
  }
  if(!blocked&&!checked.some(x=>overlap(hull.box,x.hull.box)&&Fit.clearanceOverlap(hull,x.hull,b)))checked.push({e,hull});
 }
 return checked.map(x=>x.e);
}
function overlap(a,b){
 return a[0]<=b[3]&&a[3]>=b[0]&&a[1]<=b[4]&&a[4]>=b[1]&&a[2]<=b[5]&&a[5]>=b[2];
}
function guard(g,moves,b){
 for(let pass=0;pass<3;pass++){
  if(!moves.size||!stabilize(g,moves))return false;
  const stats={wallBlocked:0,reducedSteps:0,foldBlocked:0};
  Fit.guardLift(g,moves,stats,{strictWall:true,sharedBudget:b.guard});
  if(stats.wallBlocked)b.reasons.wall=(b.reasons.wall||0)+stats.wallBlocked;
  if([...affected(g,moves)].every(f=>acceptable(metric(Spatial.points(g,f)),metric(coords(g,tri(g,f),moves)))))return moves.size>0;
 }
 return false;
}
function secondStep(g,trial,first){
 // Backtrack towards the accepted first step, never below it. A final full
 // guard still checks the combined Float32 result after the angular audit.
 const budget={angles:1200000};
 for(let i=0;i<8;i++){
  if(!stabilize(g,trial,first))return false;
  const {reject}=Fit.edgeAngles(g,trial,budget);
  if(!reject.size)return true;
  for(const v of reject){
   const q=first.get(v);
   trial.set(v,i<4?add(q,add(trial.get(v),q,-1),.5).map(Math.fround):q);
  }
 }
 return false;
}
function empty(){
 const stats={maxDisplacement:0};
 return {fit:{vertices:new Uint32Array(),positions:new Float32Array(),shape:'Rohrkontur',stats},stats,faces:new Uint32Array()};
}
// Reserve prior displacements, their one-ring buffers and all end faces.
// The additional pass never changes topology or edits a point twice.
function extend(g,arcs,accepted,prior,supports,moves,permitted,reservations,opt,b,report,progress){
 const fixed=new Set(supports),ends=new Set();
 for(const t of accepted)for(const id of t.ends)ends.add(id);
 const freeze=f=>{
  fixed.add(f);
  for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0)fixed.add(h);
 };
 for(const f of prior)freeze(f);
 b.walk=14000000;
 for(const [index,arc] of arcs.entries()){
  if(!accepted.has(arc.model))continue;
  if(b.walk<=0||b.guard.left<=0||b.guard.angles<=0||b.left<=0||b.pairs<=0){report.limited=true;break;}
  progress(.9+.1*index/arcs.length,'Teilbögen am Rohrübergang prüfen');
  const start=clock();
  b.arcWalk=3000000;
  const proposal=Arc.propose(g,arc,v=>!moves.has(v)&&!ends.has(v)&&closed(g,v)&&permitted(v,fixed),prior,opt,b,backFace,rounded);
  report.fitMs+=clock()-start;
  if(!proposal){report.limited=true;continue;}
  const {moves:trial,walls}=proposal;
  if(!trial.size)continue;
  const before=clock();
  try{
   // Use the entire swept fan, not just rays at its vertices. Reject a
   // candidate if its clearance overlaps a previously reserved envelope.
   const ranges=Array.from(affected(g,trial),f=>{
    const ps=Spatial.points(g,f);
    for(const v of tri(g,f))if(trial.has(v)){
     const p=point(g,v);ps.push(add(p,add(trial.get(v),p,-1),4.02));
    }
    return {f,range:box(ps)};
   });
   const envelope=box(ranges.flatMap(({range})=>[range.slice(0,3),range.slice(3)]));
   const obstacles=reservations.filter(q=>overlap(q,envelope));
   b.pairs-=reservations.length+2*ranges.length*obstacles.length;
   if(b.pairs<0){report.limited=true;break;}
   for(const {f,range} of ranges)if(obstacles.some(q=>overlap(q,range))){
    for(const v of tri(g,f))trial.delete(v);
   }
   if(!trial.size||!guard(g,trial,b)){note(b,'contact');continue;}
   const bounds=[],touched=affected(g,trial);
   let max=0;
   for(const f of touched){
    const ps=Spatial.points(g,f);
    for(const v of tri(g,f))if(trial.has(v)){
     const p=point(g,v),d=add(trial.get(v),p,-1);
     ps.push(add(p,d,4.01));max=Math.max(max,norm(d));
    }
    bounds.push(box(ps));
   }
   if(!(max>0&&max<=Math.min(opt.maxMove,.028*arc.F.r)*opt.deepStrength)){note(b,'limit');continue;}
   if(bounds.some(p=>obstacles.some(q=>overlap(p,q)))){note(b,'conflict');continue;}
   for(const [id,p] of trial){
    moves.set(id,p);freeze(walls.get(id));b.stationary?.add(walls.get(id));
   }
   for(const f of touched){prior.add(f);freeze(f);}
   reservations.push(...bounds);
   report.arcs++;report.arcPoints+=trial.size;report.maxShift=Math.max(report.maxShift,max);
  }catch(err){
   if(!/Prüfbudget|Kein stabiler überlappungsfreier Vorschlag/.test(err.message))throw err;
   if(/Prüfbudget/.test(err.message))report.limited=true;
   note(b,'contact');
  }finally{report.collisionMs+=clock()-before;}
 }
 report.limited||=!!b.limited;
}
function apply(g,plan,options,base=empty(),supports=[],progress=()=>{},stationary){
 const {faces,tracks,stats}=plan,opt={fillSensitivity:1,...options};
 if(!(opt.deepStrength>0&&opt.deepStrength<=1&&opt.maxMove>0&&Number.isFinite(opt.maxMove)&&opt.fillSensitivity>=0&&opt.fillSensitivity<=3)||
    ![opt.current,opt.original].every(c=>c instanceof Uint32Array&&c.length===faces.length))throw Error('Ungültige Konturparameter oder Farbbelege.');
 const old=base.fit,patch=old.patch,prior=new Set(base.faces),lookup=new Map();
 faces.forEach((f,i)=>lookup.set(f,i));
 const locked=new Set(opt.lockedVertices),moves=new Map(),swaps=new Map(),boxes=[];
 const b={reasons:{...stats.reasons},stationary,left:22000000,guard:{left:72000000,angles:10000000},pairs:16000000};
 const report={...stats,reasons:b.reasons,accepted:0,flipped:0,second:0,maxShift:0,collisionMs:0,remeshMs:0};
 // Stationary support triangles may serve as opposing walls. Lock all
 // three corners against movement and flips. Only changed faces require
 // a further one-ring buffer and exclusion from the original ray scene.
 const fences=new Set([...prior,...supports]);
 for(const f of prior)for(const h of g.neighbors.subarray(3*f,3*f+3))if(h>=0)fences.add(h);
 const reservations=[];
 for(let i=0;i<old.pocketBounds?.length;i+=6)reservations.push(old.pocketBounds.subarray(i,i+6));
 for(let i=0;i<old.vertices.length;i++){
  const id=old.vertices[i],p=point(g,id),q=Array.from(old.positions.subarray(3*i,3*i+3));
  reservations.push(box([p,add(p,add(q,p,-1),4.01)]));
 }
 function permitted(v,exclude=fences){
  if(locked.has(v))return false;
  const fs=fan(g,v),a=lookup.get(fs[0]);
  return a!==undefined&&fs.every(f=>{
   const n=lookup.get(f);
   return n!==undefined&&!exclude.has(f)&&opt.current[n]!==0xffffffff&&opt.original[n]!==0xffffffff&&
     opt.current[a]===opt.current[n]&&opt.original[a]===opt.original[n];
  });
 }
 let changed=0,work=0;
 const accepted=new Set();
 for(const [i,{local,model:t}] of tracks.entries()){
  if(b.left<0||b.guard.left<0||b.guard.angles<0||b.pairs<0||work+local.length>90000||changed>=18000){report.limited=true;break;}
  progress(.9*i/tracks.length,'Tiefenreparatur und Abstände prüfen');
  work+=local.length;
  const begin=clock();
  // Local index subset with a completely stationary fan at each limit.
  const allowed=new Set(local),eligible=new Set();
  for(const f of local)for(const v of tri(g,f)){
   if(t.ends.has(v)||eligible.has(v)||!fan(g,v).every(h=>allowed.has(h))||!closed(g,v)||!permitted(v))continue;
   eligible.add(v);
  }
  if(!eligible.size){report.fitMs+=clock()-begin;note(b,'protected');continue;}
  const {moves:first,goals}=propose(g,t,local,opt,v=>eligible.has(v),prior,b);
  if(!first.size){report.fitMs+=clock()-begin;note(b,'deficit');continue;}
  // Remove only conflicting fans before the joint checks. Rejecting a whole
  // tube for a single protected point would lose disjoint depressions.
  const ranges=[...affected(g,first)].map(f=>{
   const ps=Spatial.points(g,f);
   for(const v of tri(g,f))if(first.has(v)){
    const p=point(g,v);ps.push(add(p,add(goals.get(v),p,-1),4.02));
   }
   return {f,range:box(ps)};
  });
  const envelope=box(ranges.flatMap(({range})=>[range.slice(0,3),range.slice(3)]));
  const obstacles=reservations.filter(q=>overlap(q,envelope));
  // Charge the conservative upper bound even for rejected sections.
  b.pairs-=(ranges.length*6+local.length)*obstacles.length+reservations.length;
  if(b.pairs<0){report.limited=true;break;}
  for(const {f,range} of ranges)if(obstacles.some(q=>overlap(q,range))){
   for(const v of tri(g,f)){first.delete(v);eligible.delete(v);}
  }
  report.fitMs+=clock()-begin;
  let edits=first,flips=[],second=0;
  try{
   let at=clock();
   const safe=guard(g,first,b);report.collisionMs+=clock()-at;
   if(!safe){note(b,'contact');continue;}
   at=clock();
   const backCache=new Map();
   flips=refine(g,t,local,first,eligible).filter(e=>{
    for(const v of e.vertices){
     if(!backCache.has(v)){
      const sample=S.sample(t,point(g,v));
      backCache.set(v,!!sample&&backFace(g,v,sample,t,b,prior)>=0);
     }
     if(!backCache.get(v))return false;
    }
    const range=box(coords(g,e.vertices,first).concat(coords(g,e.vertices,new Map())));
    return !obstacles.some(q=>overlap(q,range));
   });
   report.remeshMs+=clock()-at;at=clock();
   flips=safeFlips(g,first,flips,b);
   if(flips.length){
    const trial=new Map();
    for(const [v,q] of first){
     const p=point(g,v),goal=goals.get(v);
     // A shortened first step may only advance by its original proportion.
     const ratio=Math.min(1,norm(add(q,p,-1))/(.72*norm(add(goal,p,-1))));
     trial.set(v,add(p,add(goal,p,-1),ratio).map(Math.fround));
    }
    if(secondStep(g,trial,first)&&guard(g,trial,b)&&trial.size===first.size&&
       [...trial].every(([v,q])=>norm(add(q,point(g,v),-1))>=norm(add(first.get(v),point(g,v),-1)))){
     const valid=flips.filter(e=>improvement(g,t,trial,e));
     const confirmed=safeFlips(g,trial,valid,b);
     if(confirmed.length){
      edits=trial;flips=confirmed;
      for(const [v,q] of trial)if(q.some((x,k)=>x!==first.get(v)[k]))second++;
     }
    }
   }
   report.collisionMs+=clock()-at;
  }catch(err){
   if(!/Prüfbudget|Kein stabiler überlappungsfreier Vorschlag/.test(err.message))throw err;
   if(/Prüfbudget/.test(err.message))report.limited=true;
   note(b,'contact');continue;
  }
  if(b.left<0){report.limited=true;break;}
  const touched=affected(g,edits),bounds=[];
  let peak=0;
  for(const [v,q] of edits)peak=Math.max(peak,norm(add(q,point(g,v),-1)));
  if(!(peak>0&&peak<=Math.min(opt.maxMove,.065*t.r)*opt.deepStrength)){note(b,'limit');continue;}
  for(const e of flips){
   touched.add(e.i);touched.add(e.j);
   bounds.push(box(coords(g,e.vertices,edits).concat(coords(g,e.vertices,new Map()))));
  }
  for(const f of touched){
   const ps=Spatial.points(g,f);
   for(const v of tri(g,f))if(edits.has(v)){
    const p=point(g,v);ps.push(add(p,add(edits.get(v),p,-1),4.01));
   }
   bounds.push(box(ps));
  }
  if(bounds.some(p=>obstacles.some(q=>overlap(p,q)))){note(b,'conflict');continue;}
  for(const [v,q] of edits)moves.set(v,q);
  for(const e of flips){swaps.set(e.i,e.A);swaps.set(e.j,e.B);}
  for(const f of t.faces){fences.add(f);stationary?.add(f);}
  for(const f of touched)prior.add(f);
  reservations.push(...bounds);for(let i=0;i<flips.length;i++)boxes.push(...bounds[i]);
  report.maxShift=Math.max(report.maxShift,peak);report.accepted++;report.second+=second;
  accepted.add(t);
  changed+=touched.size;
 }
 report.arcs=0;report.arcPoints=0;
 if(accepted.size&&plan.arcs?.length)extend(g,plan.arcs,accepted,prior,supports,moves,permitted,reservations,opt,b,report,progress);
 if(b.left<0||b.guard.left<0||b.guard.angles<0||b.pairs<0)report.limited=true;
 report.flipped=swaps.size;report.moved=moves.size;report.rejected=tracks.length-report.accepted;
 const combined={...base.stats,acceptedVertices:old.vertices.length+moves.size,filled:(base.stats.filled||0)+moves.size,depth:report,limited:!!(base.stats.limited||report.limited),
  maxDisplacement:Math.max(base.stats.maxDisplacement,report.maxShift)};
 if(!moves.size)return {...base,stats:combined,fit:{...old,stats:combined,reasonCode:'reference'}};
 const concat=(Type,a,b)=>{const c=new Type((a?.length||0)+b.length);if(a)c.set(a);c.set(b,a?.length||0);return c;};
 const extra=[],newPoints=[],ids=Uint32Array.from(swaps.keys()).sort();
 for(const f of ids)for(const p of coords(g,swaps.get(f),moves))extra.push(...p);
 for(const q of moves.values())newPoints.push(...q);
 const result={...old,stats:combined,vertices:concat(Uint32Array,old.vertices,Array.from(moves.keys())),
  positions:concat(Float32Array,old.positions,newPoints),featureVertices:concat(Uint32Array,old.featureVertices,Array.from(moves.keys())),
  pocketBounds:concat(Float32Array,old.pocketBounds,boxes)};
 if(ids.length)result.patch={replace:concat(Uint32Array,patch?.replace,ids).sort(),parents:concat(Uint32Array,patch?.parents,ids),
  positions:concat(Float32Array,patch?.positions,extra)};
 return {faces:Uint32Array.from(new Set([...base.faces,...affected(g,moves),...ids])).sort(),stats:combined,fit:result};
}
const api={prepare,apply,compare,refine,metric};root.SurfaceDepth214=api;
if(typeof module==='object')module.exports=api;
})(globalThis);
