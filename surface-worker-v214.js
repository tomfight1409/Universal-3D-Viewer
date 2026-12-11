/* A worker owns one revision of one group. Cancel by terminating it. */
'use strict';
importScripts('./surface-spatial-v214.js?v=214r8','./surface-footprint-v214.js?v=214r8','./surface-analysis-v214.js?v=214r8');
let mesh=null,scan=null,scanId=0;
self.onmessage=async({data:m})=>{
  const id=m.id,progress=(progress,stage)=>self.postMessage({id,progress,stage});
  let checkingFineGeometry=false;
  try{
    let result;
    if(m.type==='init'){
      mesh=null;scan=null;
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
        case 'scanModel':{
          scan=null;
          if(!self.SurfaceFit214)importScripts('./surface-fit-v214.js?v=214r8');
          if(!self.SurfaceNeck214)importScripts('./surface-neck-v214.js?v=214r8');
          if(!self.SurfacePockets214)importScripts('./surface-pockets-v214.js?v=214r8');
          if(!self.SurfaceAuto214)importScripts('./surface-auto-v214.js?v=214r8');
          scan=SurfaceAuto214.scan(mesh,m.options,progress);
          result={id:++scanId,faces:scan.faces,stats:scan.stats};break;
        }
        case 'autoModel':{
          if(!scan||m.scanId!==scanId)throw Error('Die Modellsuche ist nicht mehr aktuell.');
          const current=scan;scan=null;
          if(current.pockets.length&&!self.SurfaceRemesh214)importScripts('./surface-remesh-v214.js?v=214r8');
          if(current.pockets.length&&!self.SurfaceRound214)importScripts('./surface-round-v214.js?v=214r8');
          result=SurfaceAuto214.repair(mesh,current,m.options,progress);break;
        }
        case 'analyze':result=SurfaceAnalysis214.analyze(mesh,m.faces,m.options,progress);break;
        case 'select':result=SurfaceAnalysis214.select(mesh,m);break;
        case 'tubeStrip':result=SurfaceAnalysis214.tubeStrip(mesh,m);break;
        case 'lasso':result=SurfaceAnalysis214.lasso(mesh,m);break;
        case 'zones':result=SurfaceAnalysis214.zones(mesh,m.faces);break;
        case 'sweptContact':
          result={blocked:SurfaceSpatial214.sweptContact(m.first,m.second)};break;
        case 'obstacles':{
          const {boxes}=m,budget={left:3000000};
          if(!(boxes instanceof Float32Array)||boxes.length%6||boxes.length>960000)throw Error('Ungültiger Prüfumfang für Nachbargruppen.');
          let blocked=false;
          for(let i=0;i<boxes.length&&!blocked;i+=6){
            const b=boxes.subarray(i,i+6);
            if(!b.every(Number.isFinite)||b[0]>b[3]||b[1]>b[4]||b[2]>b[5])throw Error('Ungültiger Prüfraum.');
            const complete=SurfaceSpatial214.queryGroup(mesh,b,()=>{blocked=true;return false;},budget);
            if(!complete)throw Object.assign(Error('Prüflimit für Nachbargruppen erreicht.'),{retryAtDefault:true});
          }
          result={blocked};break;
        }
        case 'preview':
          if((m.options?.restoreRounding||['reconstruct','tube','tube-band','hole'].includes(m.options?.tool))&&!self.SurfaceRemesh214)importScripts('./surface-remesh-v214.js?v=214r8');
          progress(.1,'Solloberfläche anpassen');
          if(m.options?.tool==='tube-band'){
            if(!self.SurfaceFit214)importScripts('./surface-fit-v214.js?v=214r8');
            if(!self.SurfaceTubeBand214)importScripts('./surface-tube-band-v214.js?v=214r8');
            result=SurfaceTubeBand214.rebuild(mesh,m.faces,m.options);
          }else if(m.options?.tool==='hole'){
            result=SurfaceRemesh214.hole(mesh,m.faces,m.options);
          }else{
            if(!self.SurfaceFit214)importScripts('./surface-fit-v214.js?v=214r8');
            if(m.options?.tool==='fill'&&m.options.restoreRounding){
              if(!self.SurfaceRound214)importScripts('./surface-round-v214.js?v=214r8');
              progress(.16,'Rundung an der gesunden Umgebung messen');
              checkingFineGeometry=m.options.fillSensitivity>1&&m.options.fillSensitivity<=3;
              result=SurfaceRound214.rebuild(mesh,m.faces,{...m.options,strength:1});
              // At 100% a selection without a rounded patch uses the point
              // filler. A newly detected small patch must not displace that
              // existing repair of a larger depression.
              if(checkingFineGeometry&&result?.patch&&result.stats.baselineRoundPatches===0){
                const baseline=SurfaceFit214.preview(mesh,m.faces,{...m.options,fillSensitivity:1});
                if(baseline.vertices.length){baseline.stats.usedDefaultSensitivity=true;result=baseline;}
              }
              if(result?.patch){
                progress(.75,'Anschluss und Abstände der neuen Oberfläche prüfen');
                SurfaceRemesh214.validateReplacement(mesh,m.faces,result,m.options);
              }
            }
            if(!result)result=SurfaceFit214.preview(mesh,m.faces,m.options,(fraction,stage)=>progress(.2+.5*fraction,stage));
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
    self.postMessage({id,error:err?.message||String(err),retryAtDefault:err?.retryAtDefault===true||checkingFineGeometry&&err?.name==='Error'});
  }
};
