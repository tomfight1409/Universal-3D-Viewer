/* A worker owns one revision of one group. Cancel by terminating it. */
'use strict';
importScripts('./surface-spatial-v214.js','./surface-analysis-v214.js?v=214r4');
let mesh=null;
self.onmessage=async({data:m})=>{
  const id=m.id,progress=(progress,stage)=>self.postMessage({id,progress,stage});
  try{
    let result;
    if(m.type==='init'){
      mesh=null;
      let source=m;
      if(m.positions){
        const valid=Array.isArray(m.positions)&&m.positions.every(p=>p instanceof Float32Array&&p.length%9===0);
        if(!valid||m.positions.reduce((s,p)=>s+p.length,0)>36000000)throw Error('Positionsblöcke ungültig oder zu groß für die lokale Indexierung.');
        if(!self.PaintCore)importScripts('./editor-core.js');
        source=await PaintCore.indexGroup(m.positions.map(p=>({p})),f=>progress(.25*f,'Originalpunkte indizieren'),()=>Promise.resolve());
      }
      mesh=SurfaceAnalysis214.build(source,(f,stage)=>progress(m.positions ? .25+.75*f : f,stage));
      result={faces:mesh.faces,vertices:mesh.vertices,bounds:mesh.bounds};
      if(m.positions){result.idx=mesh.idx;result.xyz=mesh.xyz;result.degenerate=source.degenerate;}
    }else{
      if(!mesh)throw Error('Analysegruppe wurde noch nicht vorbereitet.');
      switch(m.type){
        case 'analyze':result=SurfaceAnalysis214.analyze(mesh,m.faces,m.options,progress);break;
        case 'select':result=SurfaceAnalysis214.select(mesh,m);break;
        case 'tubeStrip':result=SurfaceAnalysis214.tubeStrip(mesh,m);break;
        case 'lasso':result=SurfaceAnalysis214.lasso(mesh,m);break;
        case 'zones':result=SurfaceAnalysis214.zones(mesh,m.faces);break;
        case 'obstacles':{
          const {boxes}=m,budget={left:3000000};
          if(!(boxes instanceof Float32Array)||boxes.length%6||boxes.length>960000)throw Error('Ungültiger Prüfumfang für Nachbargruppen.');
          let blocked=false;
          for(let i=0;i<boxes.length&&!blocked;i+=6){
            const b=boxes.subarray(i,i+6);
            if(!b.every(Number.isFinite)||b[0]>b[3]||b[1]>b[4]||b[2]>b[5])throw Error('Ungültiger Prüfraum.');
            const complete=SurfaceSpatial214.queryGroup(mesh,b,()=>{blocked=true;return false;},budget);
            if(!complete)throw Error('Prüflimit für Nachbargruppen erreicht.');
          }
          result={blocked};break;
        }
        case 'preview':
          if(['reconstruct','tube','tube-band','hole'].includes(m.options?.tool)&&!self.SurfaceRemesh214)importScripts('./surface-remesh-v214.js');
          progress(.1,'Solloberfläche anpassen');
          if(m.options?.tool==='tube-band'){
            if(!self.SurfaceFit214)importScripts('./surface-fit-v214.js?v=214r4');
            if(!self.SurfaceTubeBand214)importScripts('./surface-tube-band-v214.js');
            result=SurfaceTubeBand214.rebuild(mesh,m.faces,m.options);
          }else if(m.options?.tool==='hole'){
            result=SurfaceRemesh214.hole(mesh,m.faces,m.options);
          }else{
            if(!self.SurfaceFit214)importScripts('./surface-fit-v214.js?v=214r4');
            result=SurfaceFit214.preview(mesh,m.faces,m.options,(fraction,stage)=>progress(.1+.6*fraction,stage));
            if(result.stats.angleRejected&&m.options.tool!=='fill')throw Error(result.reason);
            if(['reconstruct','tube'].includes(m.options?.tool)){
              if(result.stats.uncertainPatches>0)throw Error('Mindestens eine Teilfläche hat keine sichere Sollform. Auswahl eingrenzen.');
              if(result.stats.uncertainPatches===0&&result.shape!=='unbestimmt'){
                progress(.75,'Lokale Neuvernetzung');
                result.patch=SurfaceRemesh214.refine(mesh,m.faces,result,m.options);
              }
            }
          }
          progress(1,'Vorschau vorbereitet');
          break;
        default:throw Error('Unbekannte Analyseoperation.');
      }
    }
    self.postMessage({id,result});
  }catch(err){
    self.postMessage({id,error:err?.message||String(err)});
  }
};
