/* Identify the least-perimeter cut between a folded seed and its local surroundings. */
(function(root){
'use strict';
const empty=()=>new Uint32Array();
const MAX_FACES=3600,MAX_STEPS=1500000;
function enclose(g,seeds,rings=16,status){
 let steps=0;
 const recordFaces=count=>{if(status)status.faces=(status.faces||0)+count;};
 const recordSteps=()=>{if(status)status.steps=(status.steps||0)+steps;};
 const limited=()=>{if(status)status.limited=true;recordSteps();return empty();};
 if(!seeds?.length||seeds.length>640||!Number.isInteger(rings)||rings<2||rings>24)return empty();
 const faces=[],distance=[],index=new Map();
 function add(f,layer){index.set(f,faces.length);faces.push(f);distance.push(layer);}
 for(const f of seeds){
  if(!Number.isInteger(f)||f<0||f>=g.faces||index.has(f))return empty();
  add(f,0);
 }
 for(let i=0;i<faces.length&&distance[i]<rings;i++){
  const f=faces[i];
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];
   if(h>=0&&!index.has(h)){
    if(faces.length>=MAX_FACES){recordFaces(faces.length);return limited();}
    add(h,distance[i]+1);
   }
  }
 }
 recordFaces(faces.length);
 if(distance[distance.length-1]!==rings)return empty();
 const count=faces.length,source=count,sink=count+1,head=new Int32Array(count+2).fill(-1);
 // Three undirected neighbors and at most one terminal per face. Each arc
 // has its reverse at index XOR 1 in the residual network.
 const to=new Int32Array(5*count+2),next=new Int32Array(to.length),capacity=new Float64Array(to.length);
 let arcs=0,totalLength=0;
 function arc(a,b,weight){to[arcs]=b;capacity[arcs]=weight;next[arcs]=head[a];head[a]=arcs++;}
 function link(a,b,weight,reverse){arc(a,b,weight);arc(b,a,reverse);}
 for(let i=0;i<count;i++){
  const f=faces[i];let open=false;
  for(let k=0;k<3;k++){
   const h=g.neighbors[3*f+k];if(h<0){open=true;continue;}
   const j=index.get(h);if(j===undefined||j<=i)continue;
   const a=3*g.idx[3*f+k],b=3*g.idx[3*f+(k+1)%3];
   const length=Math.hypot(g.xyz[a]-g.xyz[b],g.xyz[a+1]-g.xyz[b+1],g.xyz[a+2]-g.xyz[b+2]);
   if(!(length>0&&Number.isFinite(length)))return empty();
   link(i,j,length,length);totalLength+=length;
  }
  if(open&&distance[i]===0)return empty();
  if(distance[i]===0)link(source,i,Infinity,0);
  else if(open||distance[i]===rings)link(i,sink,Infinity,0);
 }
 const tolerance=totalLength*Number.EPSILON,level=new Int32Array(count+2),queue=new Int32Array(level.length);
 const current=new Int32Array(level.length),path=new Int32Array(level.length);
 // Dinic's blocking flow on a bounded dual graph. Use an explicit stack
 // because a narrow, folded region may have a long augmenting path on Safari.
 function layers(){
  level.fill(-1);level[source]=0;queue[0]=source;let end=1;
  for(let i=0;i<end;i++){
   const a=queue[i];
   for(let e=head[a];e>=0;e=next[e]){
    if(++steps>MAX_STEPS)return false;
    const b=to[e];
    if(capacity[e]<=tolerance||level[b]>=0)continue;
    level[b]=level[a]+1;queue[end++]=b;
   }
  }
  return level[sink]>=0;
 }
 while(layers()){
  current.set(head);let depth=0,at=source;
  for(;;){
   if(++steps>MAX_STEPS)return limited();
   if(at===sink){
    let delta=Infinity;
    for(let i=0;i<depth;i++)delta=Math.min(delta,capacity[path[i]]);
    for(let i=0;i<depth;i++){const e=path[i];capacity[e]-=delta;capacity[e^1]+=delta;}
    at=source;depth=0;continue;
   }
   let e=current[at];
   while(e>=0&&(capacity[e]<=tolerance||level[to[e]]!==level[at]+1))e=next[e];
   current[at]=e;
   if(e>=0){path[depth++]=e;at=to[e];continue;}
   level[at]=-1;
   if(!depth)break;
   const previous=path[--depth];at=to[previous^1];current[at]=next[previous];
  }
 }
 if(steps>MAX_STEPS)return limited();
 // Only the source-reachable part of the final residual network is returned.
 // It is a candidate. The caller must independently verify a blind disk,
 // a stable surrounding surface, material continuity and collision clearance.
 recordSteps();
 return Uint32Array.from(faces.filter((f,i)=>level[i]>=0)).sort();
}
const api={enclose};root.SurfaceNeck214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
