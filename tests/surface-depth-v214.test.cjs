'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {build}=require('../surface-analysis-v214');
const S=require('../surface-sections-v214'),D=require('../surface-depth-v214');
const N=54,M=69;
function fixture({damage=true,skew=0,scale=1,turn=false,neighbor=false,opening=false,groove=false,spikes=false}={}){
 const xyz=[],idx=[];
 for(let part=0;part<=(neighbor?1:0);part++){
  const start=xyz.length/3;
  for(let i=0;i<M;i++)for(let j=0;j<N;j++){
   const h=i*.12-4,a=(j+(i%2)*skew)*2*Math.PI/N;
   const rough=damage&&!part?Math.max(0,1-(h/1.65)**2-((a-2.8)/1.32)**2):0;
   const dent=rough*(.065+.05*Math.sin(1.7*i+.5*j)*Math.cos(1.8*j-.3*i));
   const ripple=part||!spikes?0:.048*Math.sin(j*1.7)*Math.sin(i*1.31)*Math.max(0,1-((i-32)/12)**2);
   const r=1+ripple+.025*h+.05*Math.cos(2*a)-dent-(groove&&j===23?.09:0);
   const x=r*Math.cos(a)+.03*h*h+part*2.7,y=r*Math.sin(a);
   xyz.push(...(turn?[.6*x-.8*h,y,.8*x+.6*h]:[x,y,h]).map(v=>scale*v));
   if(i+1===M||opening&&i===33&&j===24)continue;
   const p=start+i*N+j,q=start+i*N+(j+1)%N;
   if((i+j)%2)idx.push(p,q,q+N,p,q+N,p+N);
   else idx.push(p,q,p+N,q,q+N,p+N);
  }
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
function planFor(g,marked){
 return D.prepare(g,Array.from({length:18},(_,i)=>2*((25+i)*N+23)),marked);
}
function options(plan){
 return {fillSensitivity:3,deepStrength:1,maxMove:1,current:plan.faces.map(()=>17),original:plan.faces.map(()=>13)};
}
test('Continuous oval track follows a bend in a rotated frame and locks the complete ends',()=>{
 for(const scale of [.2,4]){
  const g=fixture({scale,turn:true,neighbor:true}),t=S.track(g,2*(32*N+24));
  assert.ok(t&&t.cuts.length>=15);
  assert.ok(t.r>.85*scale&&t.r<1.17*scale);
  assert.ok(t.cuts[0].r!==t.cuts.at(-1).r);
  assert.ok(Array.from(t.faces).every(f=>f<2*(M-1)*N));
  for(const s of [t.cuts[0],t.cuts.at(-1)])for(const f of s.faces)assert.ok(S.tri(g,f).every(v=>t.ends.has(v)));
  const fit=S.fit(t);assert.ok(fit&&fit.median<t.r*.02);
  assert.equal(S.sample(fit,S.add(t.F.origin,t.F.n,t.cuts.at(-1).h+t.r)),null);
 }
});
test('A missing pair of triangles stops the slab walk, a regular groove is protected',()=>{
 const g=fixture({opening:true}),b=S.budget();
 const t=S.track(g,2*(30*N+23),b);
 assert.ok(b.reasons.open||b.reasons.branch);
 if(t)assert.ok([...t.faces].every(f=>S.tri(g,f).every(v=>v<(35*N))));
 for(const groove of [false,true])assert.equal(planFor(fixture({damage:false,groove})).tracks.length,0);
});
test('Marked reconstruction keeps both material streams, original indices and the adjacent tube',()=>{
 const g=fixture({neighbor:true}),original=g.xyz.slice(),before=g.idx.slice();
 const selected=Uint32Array.from({length:2*(M-1)*N},(_,i)=>i).filter(f=>Math.floor(f/2)%N<40);
 const plan=planFor(g,selected),opt=options(plan);
 assert.ok(plan.tracks.length>0);
 const a=D.apply(g,plan,opt);
 assert.ok(a.fit.vertices.length>0);assert.ok(a.stats.depth.maxShift>0);
 assert.ok(a.faces.every(f=>selected.includes(f)));
 assert.ok(a.fit.vertices.every(v=>v<M*N));
 assert.deepEqual(g.xyz,original);assert.deepEqual(g.idx,before);
 const b=D.apply(g,plan,{...opt,deepStrength:.2});
 assert.ok(b.stats.depth.maxShift<a.stats.depth.maxShift);
 for(const key of ['original','current']){
  const locked=D.apply(g,plan,{...opt,[key]:plan.faces.map((f,i)=>i)});
  assert.equal(locked.fit.vertices.length,0);assert.ok(!locked.fit.patch);
 }
 assert.throws(()=>D.apply(g,plan,{...opt,current:new Uint32Array(2)}));
});
test('Paired comparison rejects an identical surface with no geometric benefit',()=>{
 const g=fixture(),t=S.fit(S.track(g,2*(32*N+24)));
 const ps=[...t.faces].slice(0,2).map(f=>Array.from(S.tri(g,f),v=>S.point(g,v)));
 assert.equal(D.compare(t,ps,ps),null);
});
test('Skewed tube produces verified disjoint flips, a bounded second lift and no changed rim',()=>{
 const g=fixture({skew:.38,neighbor:true}),plan=planFor(g),opt=options(plan);
 const {fit,stats}=D.apply(g,plan,opt);
 assert.ok(stats.depth.flipped>=2&&stats.depth.second>0);
 assert.equal(fit.patch.parents.length,stats.depth.flipped);
 assert.deepEqual(fit.patch.replace,fit.patch.parents);
 const moved=new Map(),index=new Map(),idx=g.idx.slice(),xyz=g.xyz.slice();
 fit.vertices.forEach((v,i)=>{
  const p=Array.from(fit.positions.slice(i*3,i*3+3));
  assert.ok(S.norm(S.add(p,S.point(g,v),-1))<=.065*plan.tracks[0].model.r);
  assert.ok(!plan.tracks[0].model.ends.has(v));
  moved.set(v,p);xyz.set(p,v*3);
 });
 for(let i=0;i<g.vertices;i++)index.set((moved.get(i)||S.point(g,i)).join(),i);
 assert.equal(index.size,g.vertices);
 const paired=new Map(),used=new Set();
 fit.patch.parents.forEach((f,i)=>{
  const next=Array.from({length:3},(_,k)=>{
   const j=i*9+k*3,v=index.get(fit.patch.positions.slice(j,j+3).join());
   assert.ok(Number.isInteger(v));return v;
  });
  const a=Array.from(S.tri(g,f)),removed=a.find(v=>!next.includes(v)),added=next.find(v=>!a.includes(v));
  assert.notEqual(removed,undefined);assert.notEqual(added,undefined);
  const key=[...a,added].sort((a,b)=>a-b).join();
  if(!paired.has(key))paired.set(key,[]);
  paired.get(key).push(f);idx.set(next,3*f);
 });
 const after=build({idx,xyz});
 assert.equal(after.neighbors.filter(n=>n<0).length,g.neighbors.filter(n=>n<0).length);
 const q=(mesh,f)=>D.metric(Array.from(S.tri(mesh,f),v=>S.point(mesh,v))).q;
 for(const [key,pair] of paired){
  assert.equal(pair.length,2);
  for(const id of key.split(',')){assert.ok(!used.has(id));used.add(id);}
  const old=pair.map(f=>q({...g,xyz},f)),now=pair.map(f=>q(after,f));
  assert.ok(Math.min(...now)>=1.12*Math.min(...old));
  for(const f of pair)assert.ok(after.neighbors.subarray(3*f,3*f+3).every(n=>n>=0));
 }
 assert.ok(after.areas.every(a=>a>0));
});
test('Worker rejects truncated paint evidence before subsetting the marked region',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 let reply;
 const ctx=vm.createContext({Uint32Array,Float32Array,performance,postMessage:r=>{reply=r;}});
 ctx.self=ctx;
 const load=name=>vm.runInContext(fs.readFileSync(path.resolve(__dirname,'..',name.split('?')[0]),'utf8'),ctx);
 ctx.importScripts=(...names)=>names.forEach(load);load('surface-worker-v214.js');
 const g=fixture(),faces=Uint32Array.from({length:g.faces},(_,i)=>i);
 await ctx.onmessage({data:{id:1,type:'init',idx:g.idx,xyz:g.xyz}});
 assert.ok(reply.result);
 const options={deep:true,deepStrength:1,fillSensitivity:3,maxMove:1,current:faces.map(()=>2),original:new Uint32Array(2)};
 await ctx.onmessage({data:{id:2,type:'preview',faces,options}});
 assert.match(reply.error,/Farbbelege/);
 options.original=faces.map(()=>5);
 await ctx.onmessage({data:{id:3,type:'preview',faces,options}});
 assert.ok(reply.result?.stats.depth.moved>0,reply.error);
 await ctx.onmessage({data:{id:4,type:'preview',faces,options:{...options,contour:true}}});
 assert.ok(reply.result?.stats.depth.contour,reply.error);
});
test('Stationary witnesses and prior changes retain every corner, including their color parents',()=>{
 const g=fixture({skew:.38}),plan=planFor(g),opt=options(plan);
 const r=D.apply(g,plan,opt);
 const f=r.fit.patch.parents[0],locked=S.tri(g,f);
 const protectedResult=D.apply(g,plan,opt,undefined,new Set([f]));
 assert.ok(protectedResult.fit.vertices.every(v=>!locked.includes(v)));
 assert.ok(!protectedResult.fit.patch?.parents.includes(f));
 assert.ok(!protectedResult.faces.includes(f));
 const frozen=D.apply(g,plan,opt,undefined,new Set(plan.faces));
 assert.equal(frozen.fit.vertices.length,0);
 assert.equal(frozen.stats.depth.accepted,0);
});
test('Geometry search respects the standard mode and rejects mismatched scans',()=>{
 const Auto=require('../surface-auto-v214.js'),g=fixture({damage:false});
 const standard={deep:false,fillSensitivity:3,maxMove:1,toolStrengths:{fill:1,reconstruct:1,smooth:0,remove:0}};
 const plan=Auto.scan(g,standard);
 assert.equal(plan.depth,undefined);assert.equal(plan.contourSites.length,0);
 const colors={current:plan.faces.map(()=>1),original:plan.faces.map(()=>2)};
 assert.throws(()=>Auto.repair(g,plan,{...standard,...colors,deep:true}),/Reparaturmodus/);
 const result=Auto.repair(g,plan,{...standard,...colors});
 assert.equal(result.stats.depth,undefined);
});

test('A partial arc improves the damaged wall while leaving the aperture, end rings and previous result intact',()=>{
 const g=fixture({opening:true,turn:true,skew:.38,neighbor:true});
 const plan=planFor(g),opt=options(plan);
 const before=D.apply(g,{...plan,arcs:[]},opt).fit;
 const result=D.apply(g,plan,opt),{fit}=result;
 assert.ok(result.stats.depth.arcPoints>0);
 assert.equal(fit.vertices.length,before.vertices.length+result.stats.depth.arcPoints);
 assert.deepEqual(fit.vertices.subarray(0,before.vertices.length),before.vertices);
 assert.deepEqual(fit.positions.subarray(0,before.positions.length),before.positions);
 assert.deepEqual(fit.patch,before.patch);
 assert.equal(new Set(fit.vertices).size,fit.vertices.length);
 const aperture=new Set([33*N+24,33*N+25,34*N+24,34*N+25]);
 const added=fit.vertices.subarray(before.vertices.length);
 for(const [i,v] of added.entries()){
  assert.ok(v<N*M&&!aperture.has(v));
  assert.ok(plan.tracks.every(t=>!t.model.ends.has(v)));
  const at=before.positions.length+3*i;
  const delta=S.norm(S.add(Array.from(fit.positions.subarray(at,at+3)),S.point(g,v),-1));
  assert.ok(delta>0&&delta<=.028*Math.max(...plan.arcs.map(a=>a.F.r)));
 }
 // Model the worker's marked color lookup with the new fans excluded.
 const skip=new Set();
 for(const v of added)for(const f of g.inc.subarray(g.offsets[v],g.offsets[v+1]))skip.add(f);
 const masked={...plan,faces:plan.faces.filter(f=>!skip.has(f))};
 const partial=D.apply(g,masked,options(masked));
 assert.ok(partial.faces.every(f=>!skip.has(f)));
 assert.ok(added.every(v=>!partial.fit.vertices.includes(v)));
 for(const key of ['original','current']){
  const blocked=D.apply(g,plan,{...opt,[key]:plan.faces.map(f=>skip.has(f)?0xffffffff:13)});
  assert.ok(added.every(v=>!blocked.fit.vertices.includes(v)));
 }
});

test('Transition search refuses truncated walks, missing witnesses and a clean curved wall',()=>{
 const Arc=require('../surface-arc-v214');
 const g=fixture({opening:true,turn:true,skew:.38,neighbor:true}),plan=planFor(g);
 const {model,F}=plan.arcs[0],side=S.dot(F.n,model.F.n)<0?-1:1;
 const b={walk:0,limited:false};
 assert.equal(Arc.follow(g,model,side,b),null);assert.ok(b.limited);
 assert.equal(Arc.follow(g,{...model,cuts:model.cuts.slice(0,7)},side,{walk:5000}),null);
 const full=()=>({reasons:{},left:200000,walk:1000000,arcWalk:1000000});
 const round=(p,d,s)=>S.add(p,d,s).map(Math.fround);
 let hits=0;
 const candidates=(mesh,arc,permit,budget,wall)=>Arc.propose(mesh,arc,permit,new Set(),options(plan),budget,wall,round);
 const permit=v=>v%N>=16&&v%N<=30&&Math.abs(Math.floor(v/N)-33)<=4;
 const exhausted=full();exhausted.arcWalk=0;
 assert.equal(candidates(g,plan.arcs[0],permit,exhausted,()=>0),null);
 assert.ok(exhausted.limited);
 const missing=candidates(g,plan.arcs[0],permit,full(),()=>{hits++;return -1;});
 assert.ok(hits>0);assert.equal(missing.moves.size,0);
 // Isolate witness reservation from ray casting. Even when the ray
 // callback returns a face, a moving witness cannot justify a lift.
 const movable=candidates(g,plan.arcs[0],permit,full(),()=>0);
 assert.ok(movable.moves.size>0);
 const conflict=candidates(g,plan.arcs[0],permit,full(),(mesh,v)=>mesh.inc[mesh.offsets[v]]);
 assert.equal(conflict.moves.size,0);
 const clean=fixture({damage:false,opening:true,turn:true,skew:.38,neighbor:true});
 const trial=candidates(clean,plan.arcs[0],permit,full(),()=>0);
 assert.equal(trial.moves.size,0);
});

test('Contour band stays on the marked curved oval and corrects signed errors towards the clean reference',()=>{
 const g=fixture({neighbor:true,spikes:true}),clean=fixture({damage:false,neighbor:true});
 const mark=Uint32Array.from({length:2*(M-1)*N},(_,i)=>i)
  .filter(f=>Math.floor(f/2)%N<30&&Math.floor(f/2)%N>18&&f>2*19*N&&f<2*52*N);
 const full=D.band(g,mark),plan=planFor(g,full);
 assert.ok(full.length>mark.length&&mark.every(f=>full.includes(f)));
 assert.ok(full.every(f=>f<2*(M-1)*N));
 const opt={...options(plan),contour:true},pos=new Map([...plan.faces].map((f,i)=>[f,i]));
 const base=D.apply(g,plan,opt),count=base.fit.vertices.length;
 function run(strength,extra={},locked=new Set(),fixed=new Set()){
  const out=D.polish(g,plan,{...opt,deepStrength:strength,...extra},base,locked,fixed,pos,null);
  assert.deepEqual(out.fit.positions.subarray(0,3*count),base.fit.positions);
  assert.equal(new Set(out.fit.vertices).size,out.fit.vertices.length);
  assert.ok(out.faces.every(f=>full.includes(f)));
  return out.fit;
 }
 const fullFit=run(1),stats={...fullFit.stats.depth.contour};
 assert.ok(stats.up&&stats.down&&stats.sections);
 const length=fit=>{
  let d=0;
  for(let i=count;i<fit.vertices.length;i++){
   const v=fit.vertices[i],p=S.point(g,v),q=fit.positions.subarray(i*3,i*3+3),goal=S.point(clean,v);
   assert.ok(S.norm(S.add(goal,q,-1))<S.norm(S.add(goal,p,-1)));
   d+=S.norm(S.add(q,p,-1));
  }
  return d;
 };
 const strong=length(fullFit),weak=length(run(.25));
 assert.ok(weak>0&&weak<strong);
 assert.equal(run(1,{contour:false}),base.fit);
 for(const key of ['original','current'])assert.equal(run(1,{[key]:plan.faces.map((f,i)=>i)}),base.fit);
 assert.equal(run(1,{},new Set(g.idx)),base.fit);
 assert.equal(run(1,{},new Set(),new Set(full)),base.fit);
});

test('A curved oval must not be shaved beside a unilateral depression',()=>{
 const g=fixture({neighbor:true});
 const mark=Uint32Array.from({length:2*(M-1)*N},(_,i)=>i)
  .filter(f=>Math.floor(f/2)%N<30&&Math.floor(f/2)%N>18&&f>2*19*N&&f<2*52*N);
 const plan=planFor(g,D.band(g,mark)),opt={...options(plan),contour:true};
 const base=D.apply(g,plan,opt),pos=new Map([...plan.faces].map((f,i)=>[f,i]));
 const out=D.polish(g,plan,opt,base,new Set(),new Set(),pos,null);
 assert.equal(out.stats.depth.contour.down,0);
});

test('The free surface pass levels a local peak or pit without moving the rectangular rim or the rear sheet',()=>{
 const n=15,m=n*n,center=(m-1)/2;
 function run(height,open=false,steep=false){
  const xyz=[],idx=[];
  for(let i=0;i<m;i++){
   const radius=Math.abs(i-center);
   const lip=steep?(radius===1?-.14:radius===n?.14:0):0;
   xyz.push(i%n,Math.floor(i/n),i===center?height:lip);
  }
  for(let i=0;i<m;i++)xyz.push(i%n,Math.floor(i/n),-3);
  for(let i=0;i<m-n;i++)if(i%n<n-1){
   for(const [a,b,c] of [[i,i+1,i+n+1],[i,i+n+1,i+n]]){
    idx.push(a,b,c);if(!open)idx.push(m+a,m+c,m+b);
   }
  }
  if(!open)for(let i=0;i<n-1;i++)for(const [a,b] of [[i,i+1],[n*i+n-1,n*i+2*n-1],[m-1-i,m-2-i],[n*i+n,n*i]]){
   idx.push(b,a,m+a,b,m+a,m+b);
  }
  const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
  const faces=Uint32Array.from({length:g.faces},(_,i)=>i);
  const plan={tracks:[],arcs:[],faces,stats:{reasons:{}}};
  const opt={...options(plan),contour:true},base=D.apply(g,plan,opt);
  const pos=new Map([...faces].map(f=>[f,f]));
  // Hold the uneven lip fixed so the floor alone is eligible.
  const fixed=new Set(steep?faces.filter(f=>!g.idx.subarray(3*f,3*f+3).includes(center)):[]);
  const fit=D.polish(g,plan,opt,base,new Set(),fixed,pos,faces).fit;
  assert.ok(fit.vertices.every(v=>v<n*(n-1)&&v>=n&&v%n>0&&v%n<n-1));
  return fit;
 }
 for(const h of [-.23,.23]){
  const fit=run(h),i=fit.vertices.indexOf(center);
  assert.ok(i>=0);
  assert.ok(Math.abs(fit.positions[3*i+2])<Math.abs(h));
  assert.equal(run(h,true).vertices.length,0);
 }
 assert.equal(run(0).vertices.length,0);
 const deep=run(-.3,false,true);
 assert.ok(deep.stats.depth.contour.floors>0&&deep.vertices.includes(center));
 assert.ok(!run(-.3,true,true).vertices.includes(center));
});
