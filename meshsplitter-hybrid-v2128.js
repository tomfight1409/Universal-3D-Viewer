/* Viewer adapter for compiled original MeshSplitter 1d01328.
 * No RGB input. Full original only within resource budget; exact indexed shells for large nets.
 * Restricted scopes use compact viewer engine; no remeshing or color edits.
 */
(function(root){
'use strict';
const maxFaces=400000,maxVertices=300000;
function withinBudget(n,v,limit=maxFaces){return n>0&&n<=Math.min(maxFaces,limit)&&v<=maxVertices&&v<=Math.max(1,limit)*1.5;}
function collectShell(nb,seed,limit,oversized=null){
 const n=nb.length/3,seen=new Uint8Array(n),q=new Uint32Array(Math.min(n,limit+1));
 if(!Number.isInteger(seed)||seed<0||seed>=n)throw Error('Ungültiger Startindex.');
 if(oversized?.[seed])return null;
 let head=0,end=1;q[0]=seed;seen[seed]=1;
 const tooLarge=()=>{if(oversized)for(let i=0;i<end;i++)oversized[q[i]]=1;return null;};
 while(head<end){let t=q[head++];for(let j=0;j<3;j++){let v=nb[t*3+j];if(v<0||seen[v])continue;if(oversized?.[v]||end===q.length)return tooLarge();seen[v]=1;q[end++]=v;if(end>limit)return tooLarge();}}
 return q.slice(0,end).sort();
}
function compact(xyz,idx,faces,scale,limit=maxVertices){
 const remap=new Map(),vertices=[],out=new Uint32Array(faces.length*3);let i=0;
 for(const t of faces)for(let k=0;k<3;k++){
  const v=idx[t*3+k];let u=remap.get(v);
  if(u===undefined){u=vertices.length/3;if(u>=limit)return null;remap.set(v,u);vertices.push(xyz[v*3]*scale,xyz[v*3+1]*scale,xyz[v*3+2]*scale);}
  out[i++]=u;
 }
 return {positions:Float32Array.from(vertices),indices:out,faceCount:faces.length};
}
function full(xyz,idx,scale){
 let p=xyz;if(scale!==1){p=xyz.slice();for(let i=0;i<p.length;i++)p[i]*=scale;}
 return {positions:p,indices:idx,faceCount:idx.length/3};
}
function validate(xyz,idx){
 if(!(xyz instanceof Float32Array)||!(idx instanceof Uint32Array)||!xyz.length||xyz.length%3||!idx.length||idx.length%3)throw Error('Ungültige Modellgeometrie.');
 for(const v of xyz)if(!Number.isFinite(v))throw Error('Ungültige Modellkoordinate.');
 for(const i of idx)if(i>=xyz.length/3)throw Error('Ungültiger Vertexindex.');
}
function indexOf(ids,t){let l=0,h=ids.length-1;while(l<=h){let m=(l+h)>>>1;if(ids[m]===t)return m;if(ids[m]<t)l=m+1;else h=m-1;}return -1;}
function create(xyz,idx,progress=()=>{},limit=maxFaces){
 validate(xyz,idx);const n=idx.length/3,vertexCount=xyz.length/3;limit=Math.max(1,Math.min(maxFaces,Number.isFinite(limit)?Math.floor(limit):maxFaces));
 let nb=null,old=null,original=null,scaleKey=null,oversized=null;
 function originalFor(seed,scale){
  if(original&&scaleKey===scale&&(!original.faces||indexOf(original.faces,seed)>=0))return original;
  original=null;scaleKey=scale;let faces=null,mesh;
  if(withinBudget(n,vertexCount,limit))mesh=full(xyz,idx,scale);
  else{
   if(!nb){progress('Zusammenhängende Bauteile',.05);nb=root.MeshShape2125.shellGraph(xyz,idx);}
   if(!oversized)oversized=new Uint8Array(n);
   faces=collectShell(nb,seed,limit,oversized);
   if(!faces)return null;
   mesh=compact(xyz,idx,faces,scale,Math.min(maxVertices,Math.floor(limit*1.5)));
   if(!mesh||!withinBudget(mesh.faceCount,mesh.positions.length/3,limit))return null;
  }
  // Release the compact multi-level cache before the original's seven geometry states.
  old=null;
  progress('MeshSplitter · Kantennetz',.15);let adj=root.MeshSplitterOriginal.buildAdjacency(mesh);
  progress('MeshSplitter · Formanalyse',.35);let analysis=root.MeshSplitterOriginal.prepareShapeAnalysis(mesh,adj);
  original={mesh,adj,analysis,faces};progress('MeshSplitter · bereit',1);return original;
 }
 function compactFor(seed,opt,reason){
  original=null;scaleKey=null;
  if(!old){nb=null;old=root.MeshShape2125.prepare(xyz,idx,progress);nb=old.nb;}
  const result=root.MeshShape2125.candidates(old,seed,{blocked:opt.blocked,planeTolerance:opt.planeTolerance});
  const r=!opt.blocked&&opt.preferBoundary!==false?root.MeshBoundaryRank2126.rank(old.xyz,old.idx,old.nb,old.normal,result.list,result.index,seed):{index:result.index,changed:false};
  const v=!opt.blocked&&opt.preferBoundary!==false?root.MeshBoundarySmooth2127.variant(old.xyz,old.idx,old.nb,old.normal,result.list,r.index,seed):{list:result.list,index:r.index};
  return {...result,...v,engine:'compact',boundaryRanked:r.changed,reason:reason+(r.changed?' · Kantentreue Startstufe':''),...(opt.thickness?{thicknessReason:'Dickenanalyse nur auf kleinen, unbeschränkten Originalschalen'}:{})};
 }
 function select(seed,opt={}){
  if(!Number.isInteger(seed)||seed<0||seed>=n)throw Error('Ungültiger Startindex.');
  if(opt.blocked?.[seed])return {list:[],index:0,engine:'compact',reason:'Startfläche geschützt'};
  if(opt.blocked)return compactFor(seed,opt,'Schnitt-/Sichtschutz');
  let scale=opt.mmScale??1;if(!Number.isFinite(scale)||scale<=0)return compactFor(seed,opt,'Maßstab nicht verfügbar');
  let o;try{o=originalFor(seed,scale);}catch(err){return compactFor(seed,opt,'Originalkern nicht verfügbar: '+err.message);}
  if(!o)return compactFor(seed,opt,'Bauteil über Speichergrenze');
  try{
   const local=o.faces?indexOf(o.faces,seed):seed;
   if(local<0)throw Error('Startfläche nicht im Bauteil.');
   progress('MeshSplitter · Formkandidaten',.75);
   const candidates=root.MeshSplitterOriginal.areaCandidates(o.adj,o.mesh,o.analysis,null,[],local,{});
   let index=root.MeshSplitterOriginal.areaZeroIndex(candidates,n);
   const list=candidates.map(c=>({kind:c.kind,level:c.level,label:c.label,bridged:c.bridged===true,ids:o.faces?Uint32Array.from(c.faceIds,t=>o.faces[t]):c.faceIds.slice()}));
   if(index<0||!list.length)return compactFor(seed,opt,'Keine Originalkandidaten');
   // The original stabilizes seeds near creases; if it chose a region not containing the clicked face,
   // prefer an existing seed-containing candidate. Never alter original geometry or candidate IDs.
   if(indexOf(list[index].ids,seed)<0){let best=-1,delta=Infinity;for(let i=0;i<list.length;i++)if(indexOf(list[i].ids,seed)>=0&&Math.abs(i-index)<delta){best=i;delta=Math.abs(i-index);}if(best<0)return compactFor(seed,opt,'Originalauswahl ohne Startfläche');index=best;}
   const ranked=opt.preferBoundary!==false&&!o.adj.nonManifoldEdges?root.MeshBoundaryRank2126.rank(o.mesh.positions,o.mesh.indices,o.adj.neighbors,o.adj.normals,candidates.map(c=>({...c,ids:c.faceIds})),index,local):{index,changed:false};
   index=ranked.index;
   const localList=candidates.map(c=>({kind:c.kind,level:c.level,label:c.label,bridged:c.bridged===true,ids:c.faceIds}));
   let localV={list:localList,index};
   if(opt.preferBoundary!==false&&!o.adj.nonManifoldEdges){
    localV=root.MeshBoundarySmooth2127.variant(o.mesh.positions,o.mesh.indices,o.adj.neighbors,o.adj.normals,localList,index,local);
   }
   if(opt.thickness){
    if(o.adj.nonManifoldEdges) localV.thicknessReason='Nichtmannigfaltiges Netz';
    else {
     progress('Lokale Dickenanalyse',.82);
     const t=root.MeshThickness2128.variant(o.mesh.positions,o.mesh.indices,o.adj.neighbors,o.adj.normals,localV.list,localV.index,local);
     let boundarySmooth=localV.boundarySmooth;
     if(boundarySmooth&&Number.isInteger(t.insertAt)){
      const shift=i=>i+(i>=t.insertAt?1:0);
      boundarySmooth={...boundarySmooth,index:shift(boundarySmooth.index),baseIndex:shift(boundarySmooth.baseIndex)};
     }
     localV={...localV,...t,boundarySmooth};
    }
   }
   const v={...localV,list:localV.list.map(c=>({...c,ids:o.faces?Uint32Array.from(c.ids,t=>o.faces[t]):c.ids.slice()}))};
   progress('MeshSplitter · Auswahl bereit',1);
   return {...v,shellCount:o.faces?.length??candidates.find(c=>c.kind==='shell')?.faceCount??n,engine:o.faces?'original-shell':'original',boundaryRanked:ranked.changed,reason:(o.faces?'Kompaktes zusammenhängendes Bauteil':'Originalkern ohne Farblabels')+(ranked.changed?' · Kantentreue Startstufe':'')};
  }catch(err){return compactFor(seed,opt,'Originalauswahl nicht verfügbar: '+err.message);}
 }
 return {select,stats:{faces:n,vertices:vertexCount,originalLimit:limit}};
}
root.MeshSplitterHybrid2128={create,collectShell,compact,withinBudget,indexOf};
})(globalThis);
