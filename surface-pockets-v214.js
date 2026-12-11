/* Detect closed, self-occluding depressions in an indexed group. */
(function(root){
'use strict';
const Neck=root.SurfaceNeck214||(typeof require==='function'&&require('./surface-neck-v214.js'));
const Foot=root.SurfaceFootprint214||(typeof require==='function'&&require('./surface-footprint-v214.js'));
const unit=a=>{const s=Math.hypot(...a);return a.map(x=>x/s);};
const projected=(g,f,d)=>g.normals[3*f]*d[0]+g.normals[3*f+1]*d[1]+g.normals[3*f+2]*d[2];
const SEED_FACES=640,PER_DIRECTION=1024,MAX_CANDIDATES=8192,MAX_REGION=6000;
const MAX_STORED_FACES=160000,MAX_FLOW_STEPS=640000000,MAX_RAY_VISITS=180000000;
const directions=[];
for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
 const normal=[0,0,0];normal[axis]=sign;directions.push(normal);
}
for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])directions.push(unit([x,y,z]));

function characterize(g,q,size,normal){
 let rough=0,fold=0,inward=0,edges=0,total=0,projectedArea=0;
 const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity],idx=g.idx,n=g.normals,p=g.xyz;
 for(let j=0;j<size;j++){
  const f=q[j],a=3*f;total+=g.areas[f];projectedArea-=g.areas[f]*projected(g,f,normal);
  for(let k=0;k<3;k++){
   const h=g.neighbors[a+k];if(h<0)return null;
   const v=3*idx[a+k];for(let i=0;i<3;i++){bounds[i]=Math.min(bounds[i],p[v+i]);bounds[i+3]=Math.max(bounds[i+3],p[v+i]);}
   if(h<f||projected(g,h,normal)>=0)continue;
   edges++;const b=3*h,c=n[a]*n[b]+n[a+1]*n[b+1]+n[a+2]*n[b+2];
   if(c<.73)rough++;if(c<.43)fold++;
   if(c<.8){const w=3*idx[a+(k+2)%3];if((p[w]-p[v])*n[b]+(p[w+1]-p[v+1])*n[b+1]+(p[w+2]-p[v+2])*n[b+2]>0)inward++;}
  }
 }
 if(rough<.16*edges||fold<.047*edges||inward<.084*edges||!edges)return null;
 const widths=[0,1,2].map(k=>bounds[k+3]-bounds[k]),span=Math.hypot(...widths);
 if(!span||projectedArea<.038*span*span||projectedArea>.69*span*span)return null;
 let tile=0;
 for(let k=0;k<3;k++){
  const center=bounds[k]+widths[k]*.5,size=g.bounds[k+3]-g.bounds[k]||1;
  tile=tile*4+Math.min(3,Math.max(0,Math.floor(4*(center-g.bounds[k])/size)));
 }
 // Keep one face ID and re-create this exact connected component only when
 // needed, so fourteen directional passes never retain fourteen mesh copies.
 return {first:q[0],size,normal,tile,rank:Math.sqrt(size)*Math.sqrt(rough/edges*inward/edges)*projectedArea/total};
}
const byRank=(a,b)=>b.rank-a.rank||a.first-b.first;
function stratified(list,limit){
 if(list.length<=limit)return list;
 const tiles=new Map();
 for(const item of list){if(!tiles.has(item.tile))tiles.set(item.tile,[]);tiles.get(item.tile).push(item);}
 let active=[...tiles].sort((a,b)=>a[0]-b[0]).map(pair=>pair[1].sort(byRank));
 const kept=[];
 for(let n=0;active.length;n++){
  const more=[];for(const row of active){kept.push(row[n]);if(kept.length===limit)return kept;if(n+1<row.length)more.push(row);}
  active=more;
 }
 return kept;
}
function seeds(g,stats,progress){
 const visited=new Uint8Array(g.faces),q=new Uint32Array(g.faces),found=[];
 for(let i=0;i<directions.length;i++){
  let local=[];const d=directions[i];progress(.29*i/directions.length,'Originalflächen auf gefaltete Innenwände prüfen');
  for(let f=0;f<g.faces;f++)visited[f]=projected(g,f,d)>=0;
  for(let f=0;f<g.faces;f++)if(!visited[f]){
   q[0]=f;visited[f]=1;let end=1;
   for(let j=0;j<end;j++)for(let k=0;k<3;k++){
    const other=g.neighbors[3*q[j]+k];if(other>=0&&!visited[other]){visited[other]=1;q[end++]=other;}
   }
   if(end<8||end>SEED_FACES)continue;
   const seed=characterize(g,q,end,d);
   if(seed){
    stats.candidateSeeds++;local.push(seed);
    if(local.length>=2*PER_DIRECTION)local=stratified(local,PER_DIRECTION);
   }
  }
  found.push(...stratified(local,PER_DIRECTION));
 }
 const retained=stratified(found,MAX_CANDIDATES).sort(byRank);
 stats.skippedSeeds=stats.candidateSeeds-retained.length;
 return retained;
}
function component(g,seed){
 const q=new Uint32Array(seed.size),seen=new Set([seed.first]);q[0]=seed.first;let end=1;
 for(let j=0;j<end;j++)for(let k=0;k<3;k++){
  const h=g.neighbors[3*q[j]+k];
  if(h>=0&&!seen.has(h)&&projected(g,h,seed.normal)<0){seen.add(h);q[end++]=h;}
 }
 return q;
}
function region(g,faces,layers){
 const visited=new Set(faces);let fringe=[...faces];
 for(let i=0;i<layers;i++){
  const next=[];for(const f of fringe)for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h>=0&&!visited.has(h)){visited.add(h);next.push(h);}
  }
  if(visited.size>MAX_REGION)return null;
  fringe=next;
 }
 return Uint32Array.from(visited).sort();
}
function find(g,options={},progress=()=>{}){
 const sensitivity=options.fillSensitivity??1;
 if(!Number.isFinite(sensitivity)||sensitivity<0||sensitivity>3)throw Error('Ungültige Taschenempfindlichkeit.');
 // At full sensitivity the independent signed height test still has the
 // same noise floor as the explicit local tool. Never relax topology or rear support.
 const minDepth=.018+.016*(3-sensitivity);
 const stats={scannedFaces:g.faces,directions:directions.length,candidateSeeds:0,examinedSeeds:0,skippedSeeds:0,
  localLimits:0,storedRegionFaces:0,flowSteps:0,rayVisits:0,confirmedPockets:0,limited:false};
 const candidates=seeds(g,stats,progress),pockets=[],used=new Set();
 for(const seed of candidates){
  if(stats.rayVisits>=MAX_RAY_VISITS||stats.flowSteps>=MAX_FLOW_STEPS){
   stats.skippedSeeds+=candidates.length-stats.examinedSeeds;break;
  }
  if(stats.examinedSeeds%16===0)progress(.3+.69*stats.examinedSeeds/Math.max(1,candidates.length),'Taschenkragen und tragende Rückwand prüfen');
  stats.examinedSeeds++;
  const core=component(g,seed);if(core.some(f=>used.has(f)))continue;
  const status={},faces=Neck.enclose(g,core,16,status);
  stats.flowSteps+=status.steps||0;if(status.limited){stats.localLimits++;continue;}
  if(faces.length<16||faces.length>1200||faces.some(f=>used.has(f)))continue;
  const area=region(g,faces,8);if(!area){stats.localLimits++;continue;}
  const rays=Math.min(4000000,MAX_RAY_VISITS-stats.rayVisits),budget={walk:180000,rays:{left:rays}};
  const valid=Foot.verifyBlindDisk(g,faces,area,seed.normal,budget,minDepth);
  stats.rayVisits+=rays-Math.max(0,budget.rays.left);
  if(budget.walk<0||budget.rays.left<0){stats.localLimits++;continue;}
  if(!valid)continue;
  if(stats.storedRegionFaces+area.length>MAX_STORED_FACES){stats.localLimits++;continue;}
  pockets.push({faces,normal:seed.normal,region:area});
  stats.storedRegionFaces+=area.length;for(const f of faces)used.add(f);
 }
 stats.confirmedPockets=pockets.length;
 stats.limited=stats.localLimits>0||stats.skippedSeeds>0;
 const all=new Set();for(const p of pockets)for(const f of p.region)all.add(f);
 progress(1,'Kamerafreie Taschenprüfung abgeschlossen');
 return {pockets,faces:Uint32Array.from(all).sort(),stats};
}
const api={find};root.SurfacePockets214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
