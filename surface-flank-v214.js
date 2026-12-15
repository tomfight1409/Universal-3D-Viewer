/* A separate, closed recessed disk beside an independently verified pocket. */
(function(root){
'use strict';
const Round=root.SurfaceRound214||(typeof require==='function'&&require('./surface-round-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const {automaticContext,sectorLift,boundaryDisk,triangulate,valid,checkedAutomaticPatch,patchContinuity}=Round.flankGeometry;
const ids=(g,f)=>g.idx.subarray(3*f,3*f+3);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const normal=(g,f)=>g.normals.subarray(3*f,3*f+3);
const unit=a=>{const length=Math.hypot(...a)||1;return a.map(x=>x/length);};
function grow(g,front,seen){
 const next=[];
 for(const f of front)for(let k=0;k<3;k++){
  const h=g.neighbors[3*f+k];if(h>=0&&!seen.has(h)){seen.add(h);next.push(h);}
 }
 return next;
}
function region(g,pocket){
 if(!pocket?.faces?.length)return new Uint32Array();
 const seen=new Set(pocket.faces);let front=pocket.faces;
 for(let ring=0;ring<22;ring++){
  const next=grow(g,front,seen);
  if(seen.size>2800){for(const f of next)seen.delete(f);break;}
  if(!next.length)break;front=next;
 }
 return Uint32Array.from(seen).sort();
}
function seeds(g,ctx,blocked){
 const list=[];
 for(const v of ctx.hits.keys()){
  if(ctx.fixed.has(v)||ctx.locked.has(v))continue;
  const fan=g.inc.subarray(g.offsets[v],g.offsets[v+1]);
  if(fan.length<3||fan.length>18||fan.some(f=>blocked.has(f)))continue;
  const n=[0,0,0],others=new Set();
  for(const f of fan){for(let k=0;k<3;k++)n[k]+=normal(g,f)[k]*g.areas[f];for(const w of ids(g,f))if(w!==v)others.add(w);}
  const axis=unit(n),o=ctx.point(v),dist=[];
  if(fan.some(f=>dot(normal(g,f),axis)<.1))continue;
  let slope=0;
  for(const w of others){
   const q=ctx.point(w),d=q.map((x,k)=>x-o[k]),length=Math.hypot(...d);
   if(!length)continue;dist.push(length);slope+=dot(d,axis)/length;
  }
  slope/=dist.length;
  if(slope<.10)continue;
  const pitch=dist.sort((a,b)=>a-b)[dist.length>>1];
  list.push({v,fan,pitch,rank:slope*pitch});
 }
 return list.sort((a,b)=>b.rank-a.rank||a.v-b.v);
}
// Verify the signed shoulder on faces that will actually survive. Opposite
// angular sectors were excluded from each of the two training fits.
function stationaryShoulders(set,{chart,ref,samples},unavailable){
 const anchors=[];
 for(let side=0;side<2;side++){
  const c=ref.models[1-side],seen=new Map();
  for(const s of samples){
   if(set.has(s.f)||unavailable?.has(s.f)||s.sector%2!==side)continue;
   const [x,y,z]=s.p;
   const residual=Math.abs(dotBasis(c,x,y)-z);
   if(residual>.055)continue;
   const du=c[1]+2*c[3]*x+c[4]*y,dv=c[2]+c[4]*x+2*c[5]*y;
   const expected=unit(chart.n.map((v,k)=>v-du*chart.u[k]-dv*chart.v[k]));
   const alignment=dot(s.n,expected);
   if(alignment<=.82)continue;
   const error=residual/.055+(1-alignment)/.18,previous=seen.get(s.sector);
   if(!previous||error<previous.error)seen.set(s.sector,{error,f:s.f});
  }
  if(seen.size<5||new Set([...seen.keys()].map(i=>i>>2)).size<4)return null;
  for(const s of seen.values())anchors.push(s.f);
 }
 return anchors;
}
function suitableDisk(g,set,geometry,ctx,opt,blocked){
 const {chart}=geometry,first=ctx.selected.get(set.values().next().value);
 const original=opt.original[first],current=opt.current[first];
 if(original===0xffffffff||current===0xffffffff)return null;
 let area=0,reverse=0;
 for(const f of set){
  const i=ctx.selected.get(f);
  if(blocked.has(f)||!ctx.allowed.has(f)||opt.original[i]!==original||opt.current[i]!==current)return null;
  area+=g.areas[f];if(dot(normal(g,f),chart.n)<-.1)reverse+=g.areas[f];
 }
 if(reverse<.035*area)return null;
 const disk=boundaryDisk(g,set);if(!disk)return null;
 const rim=new Set(disk.ring);
 let signal=0;
 for(const v of disk.vertices){
  if(!rim.has(v)&&(ctx.locked.has(v)||ctx.fixed.has(v)))return null;
  const p=chart.p2(v),[x,y]=p;
  if(Math.hypot(x,y)>1.16)return null;
  if(!rim.has(v)&&geometry.ref.models.every(c=>dotBasis(c,x,y)-p[2]>2*geometry.ref.error))signal++;
 }
 if(signal<3)return null;
 const shoulders=stationaryShoulders(set,geometry,opt.unavailableSupportFaces);
 return shoulders?{...disk,set,rim,uv:disk.ring.map(chart.p2),folded:true,shoulders}:null;
}
function dotBasis(c,x,y){return c[0]+c[1]*x+c[2]*y+c[3]*x*x+c[4]*x*y+c[5]*y*y;}
// Direct evidence of a nearby fold prioritizes additional, wider shoulder
// charts. The face fan alone may lie entirely on the bottom of a depression.
function nearFold(g,seed,ctx){
 const n=[0,0,0],seen=new Set(seed.fan);
 for(const f of seed.fan)for(let k=0;k<3;k++)n[k]+=g.normals[3*f+k]*g.areas[f];
 const axis=unit(n);let front=seed.fan,fold=false;
 for(let ring=0;ring<2;ring++){
  front=grow(g,front,seen);
  for(const f of front){
   if(!ctx.allowed.has(f))return false;
   if(dot(normal(g,f),axis)<-.10)fold=true;
  }
 }
 return fold;
}
function* proposals(g,faces,opt,priorFit,additional){
 const pocket=opt.pockets?.[0],strength=opt.toolStrengths?.reconstruct??1;
 if(!pocket?.faces?.length||!(strength>0)||!faces?.length)return null;
 // Only geometry-derived hinge classifications are shared across overlapping
 // search regions. Never cache color, lock, shoulder or contact decisions.
 const work=opt.flankBudget||{};
 if(work.mesh!==g){work.testedFloors=undefined;work.additionalCharts=0;}
 if(!work.hinges||work.hinges.size>32000||work.mesh!==g){work.hinges=new Map();work.mesh=g;}
 if(additional&&work.additionalCharts>=16000){work.limited=true;return;}
 const ctx=automaticContext(g,faces,opt,work.hinges);if(!ctx)return null;
 ctx.maxMove=opt.maxMove;
 const blocked=new Set(pocket.faces);
 if(additional){
  for(const f of faces)if(opt.unavailableSupportFaces?.has(f)||opt.protectedFaces?.has(f))blocked.add(f);
 }
 for(const f of priorFit?.patch?.replace||[])blocked.add(f);
 let candidates=seeds(g,ctx,blocked);
 const best=[],rank=(a,b)=>b.merit-a.merit||a.score-b.score;
 let counter='charts',limit=36000,sizes=[6.3,4];
 if(additional){
  counter='additionalCharts';limit=16000;sizes=[9.2,12.4];
  if(!work.testedFloors)work.testedFloors=new Set();
  candidates=candidates.filter(seed=>!work.testedFloors.has(seed.v)&&nearFold(g,seed,ctx));
 }else if(candidates.length>84)work.limited=true;
 const minSignal=.035+.012*(3-(opt.fillSensitivity??1));
 for(const seed of additional?candidates:candidates.slice(0,84)){
  if(additional)work.testedFloors.add(seed.v);
  for(const scale of sizes){
   if((work[counter]||0)>=limit){work.limited=true;break;}
   work[counter]=(work[counter]||0)+1;
   const evidence={};
   if(!sectorLift(g,seed.v,seed.pitch,ctx,scale,minSignal,evidence))continue;
   for(const start of seed.fan){
    const set=new Set([start]);let frontier=[start];
    for(let rings=1;rings<=(additional?10:7);rings++){
     frontier=grow(g,frontier,set);
     if(set.size>140||frontier.some(f=>blocked.has(f)||!ctx.allowed.has(f)))break;
     if(rings<4||set.size<20)continue;
     const disk=suitableDisk(g,set,evidence,ctx,opt,blocked);if(!disk)continue;
     // Keep the entire footprint until all local comparisons finish.
     disk.set=new Set(set);
     if(additional)disk.riseReserve=.22;
     const patch=triangulate(evidence.chart,evidence.ref,disk,ctx,opt);
     if(!patch)continue;
     const score=patchContinuity(g,patch,true);if(!Number.isFinite(score))continue;
     const supportedArea=[...set].reduce((sum,f)=>sum+g.areas[f],0);
     best.push({patch,score,ref:evidence.ref,shoulders:disk.shoulders,merit:patch.deepest*supportedArea/(1+score/55)});
     best.sort(rank);
     if(best.length>12){best.pop();work.limited=true;}
    }
   }
  }
  if(ctx.probes<=0||ctx.work<=0||ctx.audit<=0||work[counter]>=limit){work.limited=true;break;}
 }
 const budget={walk:180000,rays:{left:3000000}};
 for(const {patch,shoulders,ref} of best){
  if(additional&&[...patch.set].some(f=>opt.unavailableSupportFaces?.has(f)||opt.protectedFaces?.has(f)))continue;
  const witnesses=new Set(shoulders);
  if(!Foot.verifySupportedDisk(g,[...patch.set],faces,patch.chart.n,budget,witnesses))continue;
  if(opt.unavailableSupportFaces&&[...witnesses].some(f=>opt.unavailableSupportFaces.has(f)))continue;
  if(!valid(g,patch,ctx))continue;
  try{
   const result=checkedAutomaticPatch(g,faces,opt,ctx,patch);
   if(result){
    if(opt.deep&&opt.grooveRange){
     const groove=root.SurfaceGroove214||(typeof require==='function'&&require('./surface-groove-v214.js'));
     result.grooveWidth=groove.width(g,patch,ref);
    }
    result.stats.flankPatches=1;
    result.supportFaces=Uint32Array.from(witnesses).sort();
    yield result;
    if(!additional)return;
   }
  }catch(error){if(!error.pocketValidation)throw error;if(/limit|budget/i.test(error.message))work.limited=true;}
 }
 if(ctx.contact.left<=0||budget.rays.left<=0||budget.walk<=0||ctx.audit<=0)work.limited=true;
 return null;
}
function rebuildOppositeFlank(g,faces,opt={},priorFit=null){
 return proposals(g,faces,opt,priorFit,false).next().value||null;
}
// All proposals are validated on the original mesh. The caller arbitrates
// overlap and reserves both displaced faces and stationary witnesses between yields.
function additionalFits(g,faces,opt={}){
 return proposals(g,faces,opt,null,true);
}
const api={region,rebuildOppositeFlank,additionalFits};root.SurfaceFlank214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
