/* The editor remains the owner of model epochs, GPU objects and backup transactions. */
window.mountSurfaceRepair214=function(host){
'use strict';
const el=name=>document.getElementById('surface'+name);
const simple=()=>document.body.classList.contains('simple-mode');
const count=n=>n.toLocaleString('de-DE'), number=id=>{
  const field=el(id), value=field.valueAsNumber;
  if(!field.checkValidity()||!Number.isFinite(value)) throw Error('Ungültiger Wert für '+field.closest('label').textContent.trim()+'.');
  return value;
};
let selection=new Map(), zoneMaps=new Map(), reports=[], proposal=null, gesture=null, marking=false;
const pockets=new Map();
let previewFailed=false;
let display=new Map(), compared=false, activeJob=null, serial=0, worker=null, workerGroup=null, workerBounds=null, pending=null;
function status(message,state=''){
  el('Status').dataset.state=state;
  el('Status').textContent=message;
  host.announce(message);
  if(state==='ready'||state==='error')revealPreviewResult(state==='ready');
}
function revealPreviewResult(ready){
  const dock=document.getElementById('dockScroll'),view=dock.getBoundingClientRect();
  const button=el(simple()?(activeJob?.wholeModel?'EasyAll':'EasyRepair'):'Preview').getBoundingClientRect();
  if(!view.height||button.bottom<=view.top||button.top>=view.bottom)return;
  const note=el('Status').getBoundingClientRect();
  const end=ready&&!simple()?el('Apply').getBoundingClientRect().bottom:note.bottom;
  // Keep the result and its next action in the tool viewport. For a long
  // multi-object report reveal its beginning and leave the rest scrollable.
  const shift=Math.min(end-view.bottom+4,note.top-view.top);
  if(shift>0)dock.scrollTop+=shift;
}
function dropWorker(){
  worker?.terminate();worker=null;workerGroup=null;workerBounds=null;
  if(pending){pending.reject(Error('Berechnung abgebrochen.'));pending=null;}
}
function request(type,payload,transfer=[]){
  if(!worker||pending)throw Error('Reparaturworker nicht bereit.');
  return new Promise((resolve,reject)=>{
    const id=++serial;pending={id,type,resolve,reject};
    try{worker.postMessage({id,type,...payload},transfer);}catch(e){pending=null;reject(e);}
  });
}
async function groupWorker(g,token){
  if(workerGroup===g&&worker)return;
  dropWorker();worker=new Worker('./surface-worker-v214.js?v=214r26');const w=worker;
  w.onerror=e=>{if(worker===w){const p=pending;pending=null;dropWorker();p?.reject(Error(e.message||'Reparaturworker fehlgeschlagen.'));}};
  w.onmessageerror=()=>w.onerror({message:'Antwort des Reparaturworkers unlesbar.'});
  w.onmessage=({data})=>{
    if(worker!==w||!pending||pending.id!==data.id)return;
    if(data.progress!==undefined){
      if(activeJob?.wholeModel){
        const detail=data.stage&&['scanModel','autoModel'].includes(pending.type)?activeJob.part+' · '+data.stage:activeJob.stage;
        status(detail+' · '+Math.round(Math.max(0,Math.min(1,data.progress))*100)+' %','working');return;
      }
      const stage=simple()?(activeJob?.simpleRepair?'Markierung prüfen':'Markierung vorbereiten'):data.stage;
      status(stage+' · '+Math.round(data.progress*100)+' %','working');return;
    }
    const p=pending;pending=null;
    if(data.error)p.reject(Object.assign(Error(data.error),{retryAtDefault:data.retryAtDefault===true}));
    else p.resolve(data.result);
  };
  const top=g.top;
  const r=await request('init',top?{xyz:top.xyz,idx:top.idx}:{positions:g.chunks.map(c=>c.p)});
  check(token);if(!top)g.top={xyz:r.xyz,idx:r.idx,degenerate:r.degenerate??0};workerGroup=g;workerBounds=r.bounds;
}
function clearDisplay(){
  for(const m of display.values()) host.freeMesh(m);
  display.clear();host.redraw();
}
function showRows(rows){
  clearDisplay();
  try{
    for(const [chunk,row] of rows)display.set(chunk,host.makeMesh(chunk,row));
    host.displayCheck();
    display=new Map([...display].map(([chunk,m])=>[chunk.m,m]));
  }catch(e){clearDisplay();throw e;}
  host.redraw();
}
function markers(){
  const tint=new Map();
  function paint(g,ids,color){
    let block=0;
    for(const f of ids){
      while(block<g.chunks.length-1 && g.chunks[block].local+g.chunks[block].n<=f)block++;
      const c=g.chunks[block];if(f<c.local)throw Error('Unsortierte Markierung.');
      if(!tint.has(c))tint.set(c,{p:c.p,c:c.c.slice()});
      host.core.flatColor(tint.get(c).c,9*(f-c.local),color);
    }
  }
  for(const [g,zones] of zoneMaps){
    paint(g,zones.fixed,simple()?0x00d7b4:0xffbf47);paint(g,zones.transition,simple()?0x00d7b4:0x2698ce);paint(g,zones.inner,0x00d7b4);
  }
  for(const {g,kinds} of reports)for(const k of kinds)if(k.show)paint(g,k.faces,parseInt(k.color.replace('#',''),16));
  showRows(tint);
}
function tally(){let n=0;for(const ids of selection.values())n+=ids.length;return n;}
function refresh(){
  const unavailable=!host.triangles||!!host.restriction()||host.locked||!!activeJob, n=tally();
  for(const id of ['Select','Analyze'])el(id).disabled=unavailable;
  const preparing=activeJob?.kind==='preview';
  el('Preview').disabled=unavailable||!n;
  el('Preview').textContent=preparing?'Wird berechnet …':previewFailed?'Vorschau erneut versuchen':'Vorschau';
  el('Preview').setAttribute('aria-busy',String(preparing));
  el('Apply').disabled=unavailable||!proposal;
  el('Discard').disabled=unavailable||(!proposal&&!n&&!reports.length);
  el('Compare').disabled=unavailable||!proposal;
  el('Compare').textContent=compared?'Nachher anzeigen':'Vorher anzeigen';
  el('Clear').disabled=unavailable||!n;
  el('Clear').classList.toggle('has-selection',!!n);
  el('Clear').textContent=simple()?'Markierung löschen':'Auswahl leeren';
  el('Select').textContent=simple()?'Markieren':(marking?'Navigieren':'Bereich markieren');
  const noTools=el('Method').value==='standard'&&Object.values(levelFields).every(id=>Number(el(id).value)===0);
  el('EasyRepair').disabled=unavailable||!n||noTools;
  el('EasyRepair').textContent=activeJob?.simpleRepair?'Wird repariert …':'Reparieren';
  el('EasyRepair').setAttribute('aria-busy',String(!!activeJob?.simpleRepair));
  el('EasyAll').disabled=unavailable||noTools;
  el('EasyAll').setAttribute('aria-busy',String(!!activeJob?.wholeModel));
  el('EasyUndo').hidden=!host.canUndoRepair();
  el('EasyUndo').disabled=unavailable;
  el('Select').setAttribute('aria-pressed',String(marking));
  el('Cancel').hidden=!activeJob||activeJob.kind==='commit';
  for(const field of el('Controls').querySelectorAll('input,select'))field.disabled=!!activeJob||host.locked;
  refreshRanges();
  el('Subtract').disabled=unavailable;
  el('Count').textContent=count(n)+' Dreiecke ausgewählt'+(n?' · innen türkis, Übergang blau, fixierter Rand gelb':'');
}
function invalidate(){
  previewFailed=false;proposal=null;compared=false;clearDisplay();
  if(reports.length){reports=[];el('Report').replaceChildren();}
  refresh();
}
function clearMarks(){
  selection.clear();zoneMaps.clear();pockets.clear();marking=false;gesture=null;el('Path').replaceChildren();
  el('Subtract').setAttribute('aria-pressed','false');invalidate();
}
function reset(){
  if(activeJob)activeJob.cancelled=true;
  dropWorker();clearMarks();
  el('Status').dataset.state='';
  el('Status').textContent=simple()?'Eine Stelle markieren oder das gesamte Modell reparieren.':'Bereich markieren oder Modell untersuchen.';
}
function scopeChanged(){
  if(host.restriction()&&(selection.size||display.size||marking||activeJob)){
    reset();status('Reparaturauswahl nach Änderung des Sicht- oder Schutzbereichs verworfen.');
  }
}
function check(token){
  if(!token||token.cancelled||activeJob!==token||token.epoch!==host.epoch||host.restriction())throw Error('Bearbeitung abgebrochen oder Modellstand geändert.');
  if(token.wholeModel&&token.hasRevision&&token.revision!==host.revision)throw Error('Modellstand während der Prüfung geändert. Erneut starten.');
}
async function run(action,kind){
  if(activeJob||host.locked||host.restriction()||!host.triangles){status(host.restriction()||'Modell oder Werkzeug noch nicht bereit.');return;}
  const token={epoch:host.epoch,kind,simpleRepair:kind==='repair',wholeModel:kind==='all'};activeJob=token;
  if(kind==='preview'){
    previewFailed=false;proposal=null;
    status('Vorschau für '+count(tally())+' ausgewählte Dreiecke wird berechnet …','working');
  }
  if(token.simpleRepair)status('Markierten Bereich prüfen …','working');
  if(token.wholeModel)status('Gesamtes Modell wird vorbereitet …','working');
  host.setBusy(true);
  try{
    if(kind==='preview'||token.simpleRepair||token.wholeModel)await host.next();
    check(token);
    token.started=performance.now();
    await host.readback(token.wholeModel?(done,total)=>{
      check(token);status('Originalgeometrie einlesen · '+Math.round(100*done/total)+' %','working');
    }:undefined);check(token);
    if(token.wholeModel){token.revision=host.revision;token.hasRevision=true;}
    await action(token);
  }
  catch(e){
    if(token.epoch!==host.epoch&&!e.repairRecovery)return;
    const failed=kind==='preview'&&!token.cancelled;
    const cancelled=token.cancelled&&!e.repairRecovery;
    if(failed)previewFailed=true;
    status(cancelled?'Berechnung abgebrochen.':failed?'Keine Vorschau. '+e.message:e.message,
      !cancelled&&(failed||token.simpleRepair||token.wholeModel||e.repairRecovery)?'error':'');
    if(!proposal&&!host.restriction())try{markers();}catch(_){clearDisplay();}
  }
  finally{if(token.wholeModel)dropWorker();activeJob=null;host.setBusy(false);refresh();}
}
function settings(){
  if(!number('Strength')&&!['hole','tube-band'].includes(el('Tool').value))throw Error('Die Stärke des gewählten Werkzeugs ist aus.');
  return {tool:el('Tool').value,strength:number('Strength')/100,maxMove:number('Shift'),targetSize:number('Size'),
    sensitivity:number('Detection')/100,wallLimit:number('WallLimit'),edgeProtection:el('Edge').checked,
    formProtection:el('Form').checked,colorProtection:el('Color').checked,wallProtection:el('Wall').checked};
}
el('EasySensitivity').oninput=()=>{el('EasyValue').textContent=number('EasySensitivity')+' %';};
el('Method').onchange=()=>{
  const deep=el('Method').value==='deep';
  const contour=el('Method').value==='contour';
  el('DeepSettings').hidden=!deep;el('Levels').hidden=deep||contour;
  el('ContourSettings').hidden=!contour;el('EasyRange').hidden=contour;
  el('ContourDetails').hidden=true;optionsChanged();refresh();
};
el('RepairExcess').onchange=optionsChanged;
el('ContourStrength').oninput=()=>{
  el('ContourValue').textContent=number('ContourStrength')+' %';optionsChanged();
};
el('DeepStrength').oninput=()=>{
  el('DeepValue').textContent=number('DeepStrength')+' %';optionsChanged();
};
el('FillHeight').oninput=()=>{
  el('FillHeightValue').textContent=number('FillHeight')+' %';optionsChanged();
};
const craterFilter=RepairWidth214.mount('surfaceCrater'),grooveFilter=RepairWidth214.mount('surfaceGroove');
function refreshRanges(){
  for(const control of [craterFilter,grooveFilter])control.refresh(host.epoch,host.mmPerUnit,!!activeJob||host.locked);
}
refreshRanges();
const levelFields={smooth:'LevelSmooth',fill:'LevelFill',remove:'LevelRemove',reconstruct:'LevelReconstruct'};
function toolStrengths(){
  return Object.fromEntries(Object.entries(levelFields).map(([name,id])=>[name,number(id)/100]));
}
function levelLabel(n){return n===0?'Aus':(n<=25?'Wenig':n<=50?'Mittel':n<=75?'Grob':'Sehr grob')+' · '+n+' %';}
for(const id of Object.values(levelFields)){
  const field=el(id),update=()=>{const text=levelLabel(number(id));el(id+'Value').textContent=text;field.setAttribute('aria-valuetext',text);optionsChanged();refresh();
    if(Object.values(levelFields).every(k=>Number(el(k).value)===0))status('Alle Reparaturstärken sind aus.');
    else if(el('Status').textContent==='Alle Reparaturstärken sind aus.')status('Werkzeuge eingestellt.');};
  field.addEventListener('input',update);field.addEventListener('change',update);
}
el('Strength').addEventListener('input',()=>{el('StrengthValue').textContent=number('Strength')+' %';});
function optionsChanged(){if(!proposal&&!previewFailed)return;invalidate();try{markers();}catch(e){status(e.message);}status('Einstellung geändert. Vorschau erneut berechnen.');}
el('Tool').addEventListener('change',()=>{if(el('Tool').value==='tube-band')el('Mode').value='strip';});
for(const id of ['Tool','Strength','Shift','Size','Detection','WallLimit','Edge','Form','Color','Wall']){
  el(id).addEventListener('input',optionsChanged);
  el(id).addEventListener('change',optionsChanged);
}
el('Select').onclick=()=>{
  if(!marking){
    host.prepareInput();if(proposal){invalidate();markers();}
    if(!host.chunks.length){run(async token=>{check(token);marking=true;status('Über die gewünschte Stelle streichen oder sie antippen.');});return;}
    marking=true;
  }
  else marking=false;
  refresh();status(marking?'Auf der Oberfläche zeichnen. Hintergrund oder zweite Berührung zum Navigieren.':'Kamera frei beweglich. Die Auswahl bleibt am Modell.');
};
el('Subtract').onclick=()=>{const b=el('Subtract');b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true'));};
el('Clear').onclick=el('Discard').onclick=()=>{clearMarks();dropWorker();status('Markierung gelöscht.');};
el('Cancel').onclick=()=>{if(activeJob&&activeJob.kind!=='commit'){activeJob.cancelled=true;dropWorker();status('Berechnung abgebrochen.');}};
el('Compare').onclick=()=>{compared=!compared;host.redraw();refresh();};
function brushFootprint(px,s,g,radius,projection){
  // The color picker has finished reading the RGBA bytes. Reuse its bounded
  // buffer for local face IDs and transfer ownership to the selection worker.
  const rgba=px.data,ids=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.byteLength/4);
  let chunk=null;
  for(let i=0;i<ids.length;i++){
    const k=4*i,id=65536*rgba[k]+256*rgba[k+1]+rgba[k+2]-1;
    if(id<0){ids[i]=0xffffffff;continue;}
    if(!chunk||id<chunk.base||id>=chunk.base+chunk.n)chunk=host.findFace(id)?.chunk;
    ids[i]=chunk?.group===g?chunk.local+id-chunk.base:0xffffffff;
  }
  return {...projection,matrix:px.pickMatrix,width:s.rect.width,height:s.rect.height,points:s.points,radius,
    front:{width:px.w,height:px.h,fullWidth:px.fullWidth,fullHeight:px.fullHeight,x:px.x0,y:px.y0,ids}};
}
async function selectedStroke(s,token){
  if(s.view!==host.strokeViewKey())throw Error('Ansicht während der Auswahl geändert.');
  const mode=s.mode,lasso=mode==='lasso',strip=mode==='strip',detail=mode==='detail';
  const radius=s.radius;
  const surfaceView=s.simple?host.surfaceView():undefined;
  const projection=s.simple?host.surfaceProjection():null;
  const px=host.captureStroke({...s,radius:lasso||strip?1:radius,detail,gaps:false,erase:false});
  const first=px.points[0];
  let seed=host.findFace(host.detail.idAt(px.data,px.w,px.h,...first)),hits;
  if(lasso){
    if(px.points.length<3)throw Error('Geschlossene Kontur aufziehen.');
    hits=host.polygon.pixelIds(px.data,px.w,px.h,px.points);
    if(!seed||!hits.size)throw Error('Das Lasso auf der gewünschten Oberfläche beginnen.');
    hits.add(seed.chunk.base+seed.t);
  }else if(!seed) throw Error('Pinsel auf der Oberfläche beginnen.');
  const g=seed?.group;if(!g)throw Error('Keine sichtbare Fläche getroffen.');
  let allowed;
  if(!lasso&&!strip&&mode!=='smart'){
    const result=await host.detail.collectDetail(px.data,px.w,px.h,px.points,px.r,id=>{
      const h=host.findFace(id);return h?.group===g?{g,t:h.local}:null;
    },()=>false,()=>{},host.next);
    allowed=Uint32Array.from(result.get(g)||[]);
  }else if(lasso){
    const local=[];for(const id of hits){const h=host.findFace(id);if(h?.group===g)local.push(h.local);}
    allowed=Uint32Array.from(local);
  }
  await groupWorker(g,token);check(token);
  const pathLength=s.points.reduce((n,p,i)=>i?n+Math.hypot(p[0]-s.points[i-1][0],p[1]-s.points[i-1][1]):0,0);
  let path;
  if(strip){
    const touched=[];
    for(const p of px.points){
      const h=host.findFace(host.detail.idAt(px.data,px.w,px.h,...p));
      if(h?.group!==g)throw Error('Den gesamten Strich auf demselben Rohr führen.');
      if(h.local!==touched.at(-1))touched.push(h.local);
    }
    path=Uint32Array.from(touched);
  }
  // The worker scales detail reach by 0.4. Keep the full length of a dragged stroke.
  const reach=host.pixelSize()*(pathLength+(s.simple?radius:s.baseRadius));
  const req=strip?{type:'tubeStrip',path}:lasso?{type:'lasso',faces:allowed}:{type:'select',allowed,mode,surfaceView,sensitivity:s.sensitivity,
    radius:detail?reach/.4:reach};
  if(s.simple){
    req.footprint=brushFootprint(px,s,g,radius,projection);
    req.previousFaces=selection.get(g);
  }
  const result=await request(req.type,{...req,seed:seed.local},s.simple?[req.footprint.front.ids.buffer]:[]);check(token);
  const ids=new Set(selection.get(g)||[]);
  const subtract=!s.simple&&el('Subtract').getAttribute('aria-pressed')==='true';
  for(const f of result.faces)if(subtract)ids.delete(f);else ids.add(f);
  if(ids.size>100000)throw Error('Maximal 100.000 ausgewählte Dreiecke pro Objekt.');
  const directCount=ids.size;
  let sorted=Uint32Array.from(ids).sort();
  if(s.simple&&result.faces.length&&el('Method').value==='contour'){
    const band=await request('contourBand',{faces:result.faces,options:{deep:true}});check(token);
    for(const f of band.faces)ids.add(f);
    if(ids.size<=100000)sorted=Uint32Array.from(ids).sort();
  }
  const expanded=sorted.length>directCount;
  const zones=sorted.length?await request('zones',{faces:sorted}):null;check(token);
  if(zones){
    selection.set(g,sorted);zoneMaps.set(g,zones);
    // Keep the visibility evidence with the confirmed selection, even after
    // orbiting. Subtraction drops incomplete pockets. Bound storage by the
    // size of the selected mesh even when the same place is painted twice.
    const candidates=[...(pockets.get(g)||[]),...(result.pockets||[])].sort((a,b)=>b.faces.length-a.faces.length);
    const retained=[],claimed=new Set();
    for(const pocket of candidates){
      if(!pocket.faces.length||!pocket.faces.every(f=>ids.has(f)&&!claimed.has(f)))continue;
      retained.push(pocket);for(const f of pocket.faces)claimed.add(f);
    }
    pockets.set(g,retained);
  }else{selection.delete(g);zoneMaps.delete(g);pockets.delete(g);}
  invalidate();markers();
  status(expanded?'Markierung auf der Rückseite ergänzt. Rundum prüfen und „Reparieren“ drücken.':s.simple?(result.faces.length?'Bereich markiert. Weiter markieren oder „Reparieren“ drücken.':'Keine Oberfläche getroffen. Die Stelle direkt am Modell antippen.'):count(result.faces.length)+' Dreiecke getroffen · '+count(tally())+' ausgewählt.');
}
const canvas=host.canvas,stage=canvas.parentElement;
const xy=(e,r)=>[e.clientX-r.left,e.clientY-r.top];
const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
function endGesture(){gesture=null;el('Path').replaceChildren();}
function drawPath(s){
  const svg=el('Path'),p=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  svg.setAttribute('viewBox','0 0 '+s.rect.width+' '+s.rect.height);
  p.setAttribute('points',s.points.map(p=>p.join(',')).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke','#31e3c1');
  p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-width',['lasso','strip'].includes(s.mode)?2:Math.max(3,2*s.radius));
  p.setAttribute('opacity','.45');svg.replaceChildren(p);
}
stage.addEventListener('pointerdown',e=>{
  if(gesture){host.resumeNavigation(gesture);endGesture();return;}
  if(!marking||host.locked||host.restriction()||e.target!==canvas||e.button!==0||e.shiftKey||!e.isPrimary)return;
  const easy=simple(),mode=easy?'detail':el('Mode').value;
  if(!host.chunks.length){run(async token=>{check(token);status('Netz bereit. Bereich auf der Oberfläche markieren.');});return;}
  if(mode!=='lasso'&&!host.pickFace(e.clientX,e.clientY))return;
  stop(e);const r=canvas.getBoundingClientRect();
  const baseRadius=easy?28:number('Radius'),level=el('Method').value==='contour'?3:number('EasySensitivity')/100;
  // 100% keeps the original angle tolerance. Higher levels can follow
  // steeper hit faces within the same visible, connected detail stroke.
  const sensitivity=easy ? .55*Math.min(1,level)+.225*Math.max(0,level-1) : number('Sensitivity')/100;
  gesture={id:e.pointerId,mode,simple:easy,sensitivity,baseRadius,radius:mode==='detail'?baseRadius*.4:baseRadius,rect:{width:r.width,height:r.height,left:r.left,top:r.top},points:[xy(e,r)],view:host.strokeViewKey()};
  canvas.setPointerCapture(e.pointerId);drawPath(gesture);
},true);
stage.addEventListener('pointermove',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;stop(e);
  const p=xy(e,gesture.rect),last=gesture.points.at(-1);
  if(Math.hypot(p[0]-last[0],p[1]-last[1])<2)return;
  if(gesture.points.length>=1200){endGesture();status('Strich zu lang. Kürzeren Bereich wählen.');return;}
  gesture.points.push(p);drawPath(gesture);
},true);
stage.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;stop(e);const s=gesture;endGesture();run(t=>selectedStroke(s,t));
},true);
for(const event of ['pointercancel','lostpointercapture'])stage.addEventListener(event,e=>{if(gesture?.id===e.pointerId)endGesture();},true);
function reportView(){
  const target=el('Report');target.replaceChildren();
  for(const rec of reports){
    const summary=document.createElement('p');summary.textContent=rec.g.label+' · '+count(rec.examined)+' Dreiecke geprüft';
    target.appendChild(summary);
    for(const k of rec.kinds){
      if(!k.count)continue;
      const label=document.createElement('label'),box=document.createElement('input'),swatch=document.createElement('span');
      box.type='checkbox';box.checked=k.show;swatch.textContent=' ● ';swatch.style.color=k.color;
      const ext=k.bounds.slice(3).map((v,i)=>Number((v-k.bounds[i]).toPrecision(3))).join(' × ');
      label.append(box,swatch,k.label+' · '+count(k.regions)+' Bereiche · '+count(k.count)+' Dreiecke · '+ext+' Modelleinheiten');
      box.onchange=()=>{if(proposal){box.checked=k.show;return;}k.show=box.checked;try{markers();}catch(e){status(e.message);}};target.appendChild(label);
      if(k.regionBounds?.length){
        const detail=document.createElement('details'),head=document.createElement('summary');
        head.textContent='Lage und Größe der Bereiche ('+k.regionBounds.length+' von '+count(k.regions)+')';
        detail.appendChild(head);
        for(const [index,r] of k.regionBounds.entries()){
          const b=r.bounds,lo=b.slice(0,3).map(v=>Number(v.toPrecision(4))).join(', '),hi=b.slice(3).map(v=>Number(v.toPrecision(4))).join(', ');
          const row=document.createElement('div');row.textContent=(index+1)+'. '+count(r.count)+' Dreiecke · ('+lo+') bis ('+hi+')';detail.appendChild(row);
        }
        target.appendChild(detail);
      }
    }
    const note=document.createElement('p');note.className='toolhint';note.textContent=rec.warnings.join(' ');target.appendChild(note);
  }
}
el('Analyze').onclick=()=>run(async token=>{
  previewFailed=false;proposal=null;compared=false;clearDisplay();const nextReports=[];
  for(const g of selection.size?selection.keys():host.groups){
    await groupWorker(g,token);
    const r=await request('analyze',{faces:selection.get(g),options:{sensitivity:number('Detection')/100,wallLimit:number('WallLimit')}});
    check(token);for(const k of r.kinds)k.show=!!k.count;
    nextReports.push({...r,g});
  }
  reports=nextReports;reportView();markers();status(tally()?'Analyse abgeschlossen. Für die markierten Dreiecke jetzt „Vorschau“ wählen.':'Analyse abgeschlossen. Für eine Reparatur zuerst einen Bereich markieren.');
});
function sweptBoxes(g,faces,fit){
  const strict=new Set(fit.featureVertices||[]);
  const boxes=[],idx=g.top.idx,xyz=g.top.xyz,move=new Map(),add=new Map(),removed=new Set(fit.patch?.replace);
  fit.vertices.forEach((v,n)=>move.set(v,fit.positions.subarray(3*n,3*n+3)));
  if(fit.patch)fit.patch.parents.forEach((f,n)=>{if(!add.has(f))add.set(f,[]);add.get(f).push(n*9);});
  for(const f of faces){
    const ids=idx.subarray(3*f,3*f+3);if(!removed.has(f)&&!add.has(f)&&!ids.some(v=>move.has(v)))continue;
    const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    const point=(p,i)=>{for(let k=0;k<3;k++){b[k]=Math.min(b[k],p[i+k]);b[3+k]=Math.max(b[3+k],p[i+k]);}};
    const strictFace=ids.some(v=>strict.has(v));
    for(const v of ids){
      point(xyz,3*v);
      const q=move.get(v);if(!q)continue;
      point(q,0);
      if(strictFace)point(q.map((x,k)=>xyz[3*v+k]+4.01*(x-xyz[3*v+k])),0);
    }
    for(const i of add.get(f)||[])for(let k=0;k<9;k+=3)point(fit.patch.positions,i+k);
    boxes.push(...b);
  }
  // Some folded floor faces have no child of their own. Protect the entire
  // old-to-new pocket volume against other object groups, including an
  // isolated strut that would lie between the floor and the cap.
  if(fit.pocketBounds)for(const value of fit.pocketBounds)boxes.push(value);
  return Float32Array.from(boxes);
}
function envelope(boxes){
  const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for(let i=0;i<boxes.length;i+=6)for(let k=0;k<3;k++){
    b[k]=Math.min(b[k],boxes[i+k]);b[k+3]=Math.max(b[k+3],boxes[i+k+3]);
  }
  return b;
}
function boxContact(a,i,b,j){
  for(let k=0;k<3;k++)if(a[i+k]>b[j+k+3]||b[j+k]>a[i+k+3])return false;
  return true;
}
async function safeRegions(token,regions,groupBounds){
  const blocked=new Set();
  for(const [index,other] of host.groups.entries()){
    const bounds=groupBounds.get(other);
    const nearby=regions.filter(r=>r.g!==other&&!blocked.has(r)&&(!bounds||boxContact(r.bounds,0,bounds,0)));
    if(!nearby.length)continue;
    if(token.wholeModel){
      token.stage='Abstände zu Objekt '+count(index+1)+' von '+count(host.groups.length)+' prüfen';status(token.stage,'working');
    }
    await groupWorker(other,token);check(token);
    for(const r of nearby){
      try{
        if(r.boxes.length>960000)throw Object.assign(Error('Prüflimit für Nachbargruppen erreicht.'),{retryAtDefault:true});
        const found=await request('obstacles',{boxes:r.boxes});check(token);
        if(found.blocked)throw Object.assign(Error('Ein Nachbarobjekt liegt im Arbeitsraum. Bereich verkleinern.'),{retryAtDefault:true});
      }catch(err){
        check(token);
        if(!token.wholeModel||!err.retryAtDefault)throw err;
        blocked.add(r);
      }
    }
  }
  // Each candidate left here clears even those original neighbors that will
  // stay put. Apply only mutually disjoint edits from this checked subset.
  const kept=[];
  for(const r of regions){
    if(blocked.has(r))continue;
    let contact=false;
    for(const prior of kept){
      if(!boxContact(prior.bounds,0,r.bounds,0))continue;
      const result=await request('sweptContact',{first:prior.boxes,second:r.boxes});check(token);
      if(result.blocked){contact=true;break;}
    }
    if(contact){
      if(!token.wholeModel)throw Object.assign(Error('Arbeitsräume überlappen sich. Objekte einzeln prüfen.'),{retryAtDefault:true});
      blocked.add(r);
    }else kept.push(r);
  }
  return blocked;
}
async function buildPlan(token,options){
  marking=false;proposal=null;compared=false;clearDisplay();
  const rows=new Map(),descriptions=[],regions=[],groupBounds=new Map();
  let unchangedGroups=0,maxDisplacement=0,roundPatches=0,usedDefaultSensitivity=false;
  const scanReport={groups:0,faces:0,limited:0,blocked:0,moved:0,pockets:0,grooves:0,opposite:0,fields:0,contours:0,contourReasons:{},smoothed:0,removed:0};
  scanReport.times={prepareMs:performance.now()-token.started};
  const addTime=(k,v)=>{scanReport.times[k]=(scanReport.times[k]||0)+(v||0);};
  function trackChecks(stats){
    scanReport.grooveFiltered=(scanReport.grooveFiltered||0)+(stats.grooveFiltered||0);
    scanReport.grooveSections=(scanReport.grooveSections||0)+(stats.grooveSections||0);
    if(!stats.depth)return;
    const d=stats.depth;
    for(const k of ['attempts','detected','rejected','basinTried'])scanReport[k]=(scanReport[k]||0)+(d[k]||0);
    for(const [k,v] of Object.entries(d.reasons))scanReport.contourReasons[k]=(scanReport.contourReasons[k]||0)+v;
    for(const k of ['sectionMs','fitMs','collisionMs','remeshMs','basinMs'])addTime(k,d[k]);
    if(d.closure){
      addTime('closureMs',(d.closure.ms||0)+d.closure.searchMs);
      scanReport.closureChecked=(scanReport.closureChecked||0)+d.closure.checked;
      scanReport.filtered=(scanReport.filtered||0)+d.closure.filtered;
    }
    if(d.height){
      addTime('heightMs',d.height.ms);
      scanReport.heightChecked=(scanReport.heightChecked||0)+d.height.examined;
      scanReport.filtered=(scanReport.filtered||0)+d.height.filtered;
    }
    if(d.envelope){
      addTime('envelopeMs',(d.envelope.ms||0)+d.envelope.searchMs);
      scanReport.envelopeChecked=(scanReport.envelopeChecked||0)+d.envelope.examined;
    }
    if(d.forms){
      addTime('formMs',d.forms.formMs+d.forms.formSearchMs);
      scanReport.formChecked=(scanReport.formChecked||0)+d.forms.examined;
    }
    for(const k of ['searchMs','standardMs'])addTime(k,stats[k]);
  }
  function record(fit){
    const d=fit.stats.depth;
    if(d){
      for(const k of ['accepted','flipped','second','moved','arcs','arcPoints','basins','basinSource','basinNew'])scanReport['deep'+k]=(scanReport['deep'+k]||0)+(d[k]||0);
      if(d.solid)scanReport.solids=(scanReport.solids||0)+d.solid.length;
      if(d.throat)scanReport.throat=(scanReport.throat||0)+d.throat.accepted;
      if(d.fair)scanReport.fair=(scanReport.fair||0)+d.fair.raised;
      if(d.freeform)scanReport.freeform=(scanReport.freeform||0)+d.freeform.accepted;
      if(d.joint)scanReport.jointRaised=(scanReport.jointRaised||0)+d.joint.raised;
      if(d.contour?.rejected)scanReport.profileRejected=true;
      if(d.contour)for(const k of ['up','down','sections','free'])scanReport['profile'+k]=(scanReport['profile'+k]||0)+d.contour[k];
      if(d.forms)for(const k of ['accepted','plane','curved','edge','excess','source','children','cuts','flips']){
        scanReport['form'+k]=(scanReport['form'+k]||0)+d.forms[k];
      }
      if(d.envelope)for(const k of ['accepted','refined','source','children']){
        scanReport['envelope'+k]=(scanReport['envelope'+k]||0)+d.envelope[k];
      }
      if(d.closure)scanReport.closed=(scanReport.closed||0)+d.closure.accepted;
      if(d.height)scanReport.heightAccepted=(scanReport.heightAccepted||0)+d.height.accepted;
      scanReport.maxShift=Math.max(scanReport.maxShift||0,d.maxShift);
    }
    scanReport.maxMove=Math.max(scanReport.maxMove||0,fit.stats.maxDisplacement||0);
    scanReport.moved+=fit.vertices.length;
    scanReport.pockets+=fit.stats.pocketPatches||0;scanReport.grooves+=fit.stats.groovePatches||0;
    scanReport.opposite+=fit.stats.oppositeFlanks||0;scanReport.fields+=fit.stats.fieldPatches||0;scanReport.contours+=fit.stats.contourPatches||0;
    scanReport.smoothed+=fit.stats.smoothed||0;scanReport.removed+=fit.stats.removed||0;
  }
  const unchangedReasons=new Set();
  const work=token.wholeModel?host.groups.map(g=>[g,null]):selection;
  for(const [g,marked] of work){
    let faces=marked,fit;
    const prepareStart=performance.now();
    if(token.wholeModel){
      const part='Objekt '+count(scanReport.groups+1)+' von '+count(host.groups.length);
      token.part=part;
      token.stage=part+' · Netz vorbereiten';status(token.stage,'working');
      await groupWorker(g,token);check(token);
      groupBounds.set(g,workerBounds);
      addTime('prepareMs',performance.now()-prepareStart);
      token.stage=part+' · Oberfläche untersuchen';status(token.stage,'working');
      const scan=await request('scanModel',{options});check(token);
      scanReport.groups++;scanReport.faces+=scan.stats.scannedFaces;
      if(scan.stats.limited)scanReport.limited++;
      if(!scan.faces.length){trackChecks(scan.stats);unchangedGroups++;continue;}
      const color=SurfaceRows214.colors(g,scan.faces,host.core);
      token.stage=part+' · Vertiefungen und Abstände prüfen';status(token.stage,'working');
      const result=await request('autoModel',{scanId:scan.id,options:{...options,...color}},
        [color.current.buffer,color.original.buffer,color.lockedVertices.buffer]);check(token);
      faces=result.faces;fit=result.fit;
      for(const [k,v] of Object.entries(result.stats.contourReasons||{}))scanReport.contourReasons[k]=(scanReport.contourReasons[k]||0)+v;
      if(result.stats.limited&&!scan.stats.limited)scanReport.limited++;
    }else{
      await groupWorker(g,token);groupBounds.set(g,workerBounds);
      addTime('prepareMs',performance.now()-prepareStart);
      const color=SurfaceRows214.colors(g,faces,host.core);
      if(!options.colorProtection)color.lockedVertices=new Uint32Array();
      fit=await request('preview',{faces,options:{...options,...color,pockets:options.restoreRounding?pockets.get(g):undefined}});check(token);
    }
    trackChecks(fit.stats);
    if(!token.wholeModel&&fit.stats.limited)scanReport.limited++;
    if(!fit.vertices.length&&!fit.patch?.parents.length){
      if(!token.simpleRepair&&!token.wholeModel)throw Error(g.label+' · '+fit.reason);
      unchangedReasons.add(fit.reasonCode);
      unchangedGroups++;continue;
    }
    if(host.groups.length>1){
      if(options.wallProtection&&['remove','smooth'].includes(options.tool))fit.featureVertices=fit.vertices;
      const boxes=sweptBoxes(g,faces,fit);regions.push({g,boxes,bounds:envelope(boxes),fit,faces});
      if(token.wholeModel)continue;
    }
    if(token.wholeModel||token.simpleRepair)record(fit);
    for(const [c,row] of SurfaceRows214.materialize(g,faces,fit))rows.set(c,row);
    if(fit.stats?.usedDefaultSensitivity)usedDefaultSensitivity=true;
    const shift=fit.stats?.maxDisplacement||0;
    roundPatches+=fit.stats?.roundPatches||0;
    maxDisplacement=Math.max(maxDisplacement,shift);
    const changes=[];
    if(fit.vertices.length)changes.push(count(fit.vertices.length)+' Punkte verschoben');
    if(shift)changes.push('max. '+host.formatDistance(shift));
    if(fit.stats?.localFixedVertices)changes.push('Weitere Vertiefungen einzeln mit ihrem Rand markieren, sodass der Kraterboden türkis ist.');
    if(fit.patch)changes.push(count(fit.patch.replace?.length||0)+' Dreiecke ersetzt, '+count(fit.patch.parents.length)+' neu');
    if(Number.isFinite(fit.stats?.maxGaugeChange))changes.push('größte gemessene Querschnittsänderung '+(fit.stats.maxGaugeChange*100).toLocaleString('de-DE',{maximumFractionDigits:2})+' %');
    descriptions.push([g.label,fit.shape,...changes].join(' · '));
  }
  const blocked=await safeRegions(token,regions,groupBounds);
  if(token.wholeModel){
    scanReport.blocked=blocked.size;
    for(const region of regions){
      if(blocked.has(region))continue;
      const {g,faces,fit}=region;
      for(const [c,row] of SurfaceRows214.materialize(g,faces,fit))rows.set(c,row);
      record(fit);
    }
  }
  if(options.deep)depthReport(scanReport,false);
  if(!rows.size&&!token.wholeModel){
    if(options.contour)throw Error('Die Form ist hier zu unsicher. „Gesamtes Modell reparieren“ prüft auch die Umgebung.');
    if(options.deep)throw Error('Keine sicher auffüllbare Rohrfläche in der Markierung. Einzelheiten im Prüfbericht.');
    if(!token.simpleRepair)throw Error('Keine Änderung in der Auswahl.');
    const reasons={
      fixed:'Alle Punkte in der Markierung liegen an einem geschützten Rand.',
      sensitivity:'Für diese flachen Vertiefungen ist eine höhere Empfindlichkeit nötig.',
      budget:'Die Prüfung konnte diese Markierung nicht vollständig auswerten.',
      protection:'Die vorgeschlagene Füllung würde die geschützte Form verändern.',
      reference:'Die ursprüngliche Form lässt sich an dieser Stelle nicht zuverlässig bestimmen.',
      noDeficit:'Hier ließ sich keine Vertiefung zum Auffüllen bestätigen.'
    };
    const [reason]=unchangedReasons;
    if(options.toolStrengths&&(options.toolStrengths.smooth||options.toolStrengths.remove)){
      throw Error('In der Markierung wurde keine sichere Änderung für die gewählten Werkzeuge gefunden. Das Modell ist unverändert.');
    }
    const detail=unchangedReasons.size===1?reasons[reason]:null;
    throw Error((detail||'Für diese Markierung ließ sich keine sichere Füllung berechnen.')+' Das Modell ist unverändert.');
  }
  check(token);return {rows,descriptions,unchangedGroups,maxDisplacement,roundPatches,usedDefaultSensitivity,scanReport,epoch:token.epoch,revision:host.revision};
}
el('Preview').onclick=()=>run(async token=>{
  const plan=await buildPlan(token,settings());
  check(token);showRows(plan.rows);proposal=plan;
  status('Vorschau bereit. Mit „Vorher anzeigen“ vergleichen oder „Übernehmen“ wählen.\n'+plan.descriptions.join('\n'),'ready');
},'preview');
async function commitPlan(token,plan){
  check(token);
  token.kind='commit';refresh();dropWorker();
  status('Ausgangsstand und Reparatur werden gesichert …','working');
  const rows=host.chunks.map(c=>plan.rows.get(c)||{p:c.p,c:c.c,original:c.original,part:c.group.part,label:c.group.label}).filter(r=>r.p.length);
  const timing=await host.commit(rows,plan.epoch,plan.revision);
  if(plan.scanReport.attempts!==undefined){
    Object.assign(plan.scanReport.times,timing);
    depthReport(plan.scanReport,true);
  }
}
el('Apply').onclick=()=>{
  const plan=proposal;if(!plan||plan.epoch!==host.epoch||plan.revision!==host.revision)return;
  run(async token=>{
    await commitPlan(token,plan);
    status('Lokale Reparatur übernommen und gesichert. „Vor Reparatur zurück“ stellt den Ausgangsstand wieder her.');
  },'commit');
};
function simpleOptions(){
  const contour=el('Method').value==='contour',deep=contour||el('Method').value==='deep';
  const levels=deep?{fill:1,reconstruct:1,smooth:0,remove:0}:toolStrengths();
  if(!Object.values(levels).some(v=>v>0))throw Error('Alle Reparaturstärken sind aus. Zum Reparieren mindestens einen Regler erhöhen.');
  return {deep,contour,repairExcess:contour||deep&&el('RepairExcess').checked,
    deepStrength:number(contour?'ContourStrength':'DeepStrength')/100,toolStrengths:levels,tool:'fill',restoreRounding:true,strength:.85,maxMove:1,edgeProtection:true,formProtection:true,
    colorProtection:true,wallProtection:true,fillSensitivity:contour?3:number('EasySensitivity')/100};
}
const reasonLabels={
  axis:'Rohrachse unklar',shape:'Kein sicherer Außenquerschnitt',short:'Zu wenige verbundene Schnitte',
  open:'Offener oder uneindeutiger Rand',branch:'Verzweigung oder möglicher Durchgang',
  transition:'Wechsel der Form',fold:'Mehrdeutige Innenkontur',ambiguous:'Schnitt trifft einen Eckpunkt',
  regular:'Regelmäßige Form oder zu geringe Faltung',fit:'Referenzflächen weichen ab',span:'Lokale Suchgrenze',
  protected:'Rand, Farbnaht oder frühere Reparatur geschützt',boundary:'Zu wenig markierte Fläche',
  wall:'Rückwand oder Abstand unsicher',contact:'Netzprüfung fehlgeschlagen',conflict:'Überlappende Reparatur',
  deficit:'Keine bestätigte Vertiefung',limit:'Verschiebungsgrenze',sites:'Lokale Ansätze',charts:'Flächenprüfungen',
  designed:'Gleichmäßiger Boden oder regelmäßiges Detail',ridge:'Kantenverlauf mehrdeutig',
  rise:'Rundung am Rand unklar',samples:'Zu wenig Randflächen',projection:'Rand überlappt in der Projektion',
  candidates:'Vorschläge',reservedFan:'Belegte Nachbarschaft',reference:'Unklare Referenz',
  regularOrChannel:'Regelmäßige Mulde oder Kanal',crossSections:'Querschnitte unvollständig',
  diskOrColorOrSeam:'Rand, Farbe oder Netz ungeeignet',rearWall:'Rückwand unklar',contactOrSweep:'Möglicher Kontakt',
  supportConflict:'Stützfläche belegt',pointConflict:'Punkt bereits bearbeitet',patchConflict:'Ersatzfläche belegt',
  validated:'Flächen einzeln geprüft',accepted:'Flächen bestätigt',budget:'Prüfgrenze erreicht'
};
function depthReport(r,saved){
  const n=k=>count(r[k]||0),lines=[];
  if(r.attempts!==undefined){
    const changes=saved?'Gesichert':'Geprüft';
    lines.push(n('detected')+(r.detected===1?' zusammenhängender Rohrabschnitt erkannt':' zusammenhängende Rohrabschnitte erkannt'),
      changes+' · '+n('deepaccepted')+(r.deepaccepted===1?' Abschnitt mit ':' Abschnitte mit ')+n('deepmoved')+' angehobenen Punkten',
      n('deeparcPoints')+' davon auf '+n('deeparcs')+(r.deeparcs===1?' Teilbogen':' Teilbögen'),
      n('deepflipped')+(saved?' Dreiecke neu vernetzt':' Dreiecke zur Neuvernetzung vorgesehen'),
      n('deepsecond')+' Punkte im zweiten Füllschritt',
      'Größter Hub im Tiefenmodus '+host.formatDistance(r.maxShift||0),
      'Gesamtmaximum einschließlich Standard-Reparatur '+host.formatDistance(r.maxMove||0),
      count((r.detected||0)-(r.deepaccepted||0))+' Abschnitte ausgelassen',
      count((r.contourReasons.open||0)+(r.contourReasons.branch||0))+' Prüfstopps an möglichen Öffnungen',
      r.limited?'Prüfgrenze erreicht':'Innerhalb der Prüfgrenzen');
    if(r.profileup!==undefined)lines.push('Konturkorrektur · '+n('profileup')+' Punkte angehoben, '+n('profiledown')+' abgesenkt, davon '+n('profilefree')+' an freien Flächen');
    if(r.profileRejected)lines.push('Ein Konturschritt wurde bei der Sicherheitsprüfung verworfen.');
    if(r.basinTried)lines.push('Tiefe Mulden · '+n('deepbasins')+(saved?' repariert bei ':' vorgesehen bei ')+n('basinTried')+' geprüften Randvarianten',
      n('deepbasinSource')+' alte und '+n('deepbasinNew')+' neue Dreiecke · '+(saved?'Ersatz gesichert':'Ersatz geplant'));
    if(r.formChecked!==undefined){
      lines.push('Formerkennung · '+n('formChecked')+' Ansatzpunkte geprüft',
        (saved?'Neu aufgebaut':'Vorgesehen')+' · '+n('formplane')+' ebene, '+n('formcurved')+' gekrümmte Bereiche, '+n('formedge')+' Kanten',
        'Davon '+n('formexcess')+' mit Abtrag · '+n('formsource')+' alte und '+n('formchildren')+' neue Dreiecke');
    }
    if(r.envelopeChecked!==undefined){
      lines.push('Außenkontur · '+n('envelopeChecked')+' Randvarianten geprüft',
        n('envelopeaccepted')+(saved?' Bereiche aufgefüllt':' Bereiche vorgesehen')+' · davon '+n('enveloperefined')+' nachgebessert');
    }
    if(r.closureChecked!==undefined){
      lines.push('Tiefe Krater · '+n('closureChecked')+' Randvarianten geprüft · '+n('closed')+(saved?' geschlossen':' zum Schließen vorgesehen'));
    }
    if(r.heightChecked!==undefined)lines.push('Restmulden · '+n('heightChecked')+' Randvarianten geprüft · '+n('heightAccepted')+(saved?' zusätzlich gefüllt':' zum Auffüllen vorgesehen'));
    if(r.solids)lines.push(n('solids')+' Abschnitte als Vollkörper rekonstruiert');
    if(r.throat)lines.push(n('throat')+(r.throat===1?' tiefe Tasche am Anschluss geschlossen':' tiefe Taschen an Anschlüssen geschlossen'));
    if(r.fair)lines.push(n('fair')+(r.fair===1?' Punkt in einer kleinen Delle angehoben':' Punkte in kleinen Dellen angehoben'));
    if(r.freeform)lines.push(n('freeform')+' Vertiefungen aus der umgebenden Kontur rekonstruiert');
    if(r.jointRaised)lines.push(n('jointRaised')+' Punkte an breiten Anschlüssen angehoben');
    if(r.blocked)lines.push(n('blocked')+' Objekte wegen Nachbarabstand ausgelassen');
  }
  for(const [k,v] of Object.entries(r.contourReasons))if(v)lines.push(count(v)+' × '+(reasonLabels[k]||'Weitere Prüfung'));
  if(r.attempts!==undefined)for(const [k,label] of Object.entries({prepareMs:'Vorbereitung',searchMs:'Schadenssuche',standardMs:'Standardprüfung und Reparatur',sectionMs:'Querschnitte',fitMs:'Kontur und Zuordnung',remeshMs:'Neuvernetzung',collisionMs:'Netz- und Kontaktprüfung',basinMs:'Tiefe Mulden',formMs:'Weitere Formen',envelopeMs:'Außenkontur',closureMs:'Kraterverschluss',heightMs:'Restmulden',saveMs:'Projektsicherung',renderMs:'Grafikübernahme'})){
    if(Number.isFinite(r.times[k]))lines.push(label+' · '+(r.times[k]/1000).toLocaleString('de-DE',{maximumFractionDigits:3})+' s');
  }
  el('ContourReport').textContent=lines.join('\n');el('ContourDetails').hidden=!lines.length;
}
el('EasyAll').onclick=()=>run(async token=>{
  el('ContourDetails').hidden=true;el('ContourReport').textContent='';
  const options=simpleOptions();
  if(options.contour){options.fillHeight=1;options.solid=true;}
  else if(options.deep){
    options.fillHeight=number('FillHeight')/100;
    options.craterRange=craterFilter.read('Kratergröße');
    options.grooveRange=grooveFilter.read('Rinnenbreite');
  }
  const width=options.grooveRange,craterLabel=RepairWidth214.label;
  const plan=await buildPlan(token,options),scan=plan.scanReport,range=options.craterRange;
  const summary=count(scan.faces)+' Dreiecke in '+count(scan.groups)+(scan.groups===1?' Objekt':' Objekten')+' untersucht.'+
    (options.fillHeight&&!options.contour?' Füllhöhe für Restmulden '+Math.round(options.fillHeight*100)+' %.'+
      (!scan.heightAccepted?' Keine zusätzliche Mulde bei dieser Höhe freigegeben.':''):'')+
    (range?' Tiefe Krater von '+craterLabel(range.min)+' bis '+craterLabel(range.max)+' · '+count(scan.filtered||0)+' wegen Größe ausgelassen.':'')+
    (width?' Rinnenbreite von '+craterLabel(width.min)+' bis '+craterLabel(width.max)+' · '+count(scan.grooveFiltered)+' von '+count(scan.grooveSections)+' Abschnitten ausgelassen.':'');
  depthReport(scan,false);
  const limit=(scan.limited?' Prüfgrenze bei '+count(scan.limited)+(scan.limited===1?' Objekt':' Objekten')+' erreicht. Weitere Stellen können bestehen bleiben.':'')+
    (scan.blocked?' '+count(scan.blocked)+(scan.blocked===1?' Objekt wegen möglicher Berührung ausgelassen.':' Objekte wegen möglicher Berührung ausgelassen.'):'');
  if(!plan.rows.size){
    if(tally())markers();
    status(summary+' Keine sichere Änderung gefunden.'+limit,'ready');return;
  }
  await commitPlan(token,plan);
  if(options.contour){
    const detail=scan.solids?count(scan.solids)+(scan.solids===1?' Abschnitt':' Abschnitte')+' als Vollkörper neu aufgebaut. ':scan.freeform||scan.fair?'':'Kein Vollkörper aufgebaut. Bei vorreparierten Modellen möglichst die Originaldatei verwenden. ';
    const free=scan.freeform?count(scan.freeform)+(scan.freeform===1?' tiefe Mulde aufgefüllt. ':' tiefe Mulden aufgefüllt. '):'';
    const deep=scan.throat?count(scan.throat)+(scan.throat===1?' tiefe Tasche am Anschluss geschlossen. ':' tiefe Taschen an Anschlüssen geschlossen. '):'';
    const joints=scan.jointRaised?count(scan.jointRaised)+(scan.jointRaised===1?' Punkt am Anschluss angehoben. ':' Punkte an Anschlüssen angehoben. '):'';
    status(summary+' '+detail+free+deep+joints+count(scan.moved)+' Punkte bewegt, davon '+count(scan.removed)+' abgesenkt. Details im Prüfbericht.'+limit+' Rückgängig ist möglich.','ready');return;
  }
  const changes=[];
  const filled=scan.moved-scan.smoothed-scan.removed;
  if(filled)changes.push(count(filled)+(filled===1?' Punkt angehoben':' Punkte angehoben'));
  if(scan.deepaccepted)changes.push(count(scan.deepaccepted)+(scan.deepaccepted===1?' Rohrabschnitt':' Rohrabschnitte')+' bearbeitet, '+count(scan.deepflipped)+' Dreiecke neu vernetzt');
  else if(scan.attempts!==undefined)changes.push('keine zusätzliche Rohrkorrektur');
  if(scan.deepbasins)changes.push(count(scan.deepbasins)+(scan.deepbasins===1?' tiefe Mulde':' tiefe Mulden')+' neu aufgebaut');
  if(scan.formaccepted)changes.push(count(scan.formaccepted)+(scan.formaccepted===1?' weitere Stelle':' weitere Stellen')+' rekonstruiert'+(scan.formexcess?' (davon '+count(scan.formexcess)+' mit Abtrag)':''));
  if(scan.envelopeaccepted)changes.push('Außenkontur an '+count(scan.envelopeaccepted)+(scan.envelopeaccepted===1?' Stelle':' Stellen')+' ergänzt');
  if(scan.closed)changes.push(count(scan.closed)+(scan.closed===1?' tiefer Krater geschlossen':' tiefe Krater geschlossen'));
  if(scan.heightAccepted)changes.push(count(scan.heightAccepted)+(scan.heightAccepted===1?' weitere Mulde':' weitere Mulden')+' aufgefüllt');
  if(scan.smoothed)changes.push(count(scan.smoothed)+(scan.smoothed===1?' Punkt geglättet':' Punkte geglättet'));
  if(scan.removed)changes.push(count(scan.removed)+(scan.removed===1?' Punkt abgetragen':' Punkte abgetragen'));
  if(scan.pockets)changes.push(count(scan.pockets)+(scan.pockets===1?' Kratertasche rekonstruiert':' Kratertaschen rekonstruiert'));
  if(scan.opposite)changes.push(count(scan.opposite)+(scan.opposite===1?' gegenüberliegende Rinnenflanke rekonstruiert':' gegenüberliegende Rinnenflanken rekonstruiert'));
  if(scan.fields)changes.push('in '+count(scan.fields)+(scan.fields===1?' weiterer Vertiefung':' weiteren Vertiefungen')+' Material ergänzt');
  if(scan.contours)changes.push(count(scan.contours)+' zusätzliche Konturfläche(n) bestätigt');
  const adjacent=scan.grooves-scan.opposite;
  const grooves=adjacent?' '+count(adjacent)+(adjacent===1?' angrenzende Rinnenflanke angehoben.':' angrenzende Rinnenflanken angehoben.'):'';
  status(summary+' '+changes.join(', ')+' und gesichert.'+grooves+limit+' Mit „Rückgängig“ kommst du zum Ausgangsstand.','ready');
},'all');
el('EasyRepair').onclick=()=>run(async token=>{
  el('ContourDetails').hidden=true;
  const options=simpleOptions();
  let plan,usedDefault=false;
  try{plan=await buildPlan(token,options);}catch(error){
    check(token);
    if(options.fillSensitivity<=1||!error.retryAtDefault)throw error;
    plan=await buildPlan(token,{...options,fillSensitivity:1});
    usedDefault=true;
  }
  await commitPlan(token,plan);
  if(options.deep){
    const scan=plan.scanReport;
    if(options.contour){
      status('Markierung gesichert. '+count(scan.moved)+' Punkte bewegt, davon '+count(scan.removed)+' abgesenkt.'+(scan.limited?' Prüfgrenze erreicht.':'')+' Rückgängig ist möglich.','ready');return;
    }
    status(count(scan.deepaccepted)+(scan.deepaccepted===1?' Rohrabschnitt':' Rohrabschnitte')+' gesichert. '+count(scan.deepflipped)+' Dreiecke neu vernetzt. Größter Hub '+host.formatDistance(scan.maxShift)+'.'+(scan.limited?' Prüfgrenze erreicht.':'')+' Rückgängig ist möglich.','ready');return;
  }
  const partial=plan.unchangedGroups?' Einzelne markierte Objekte ergaben keine sichere Änderung.':'';
  const features=plan.scanReport.smoothed+plan.scanReport.removed;
  const summary=[];
  if(plan.scanReport.smoothed)summary.push(count(plan.scanReport.smoothed)+' geglättet');
  if(plan.scanReport.removed)summary.push(count(plan.scanReport.removed)+' abgetragen');
  const action=features?'Markierung repariert und gesichert ('+summary.join(', ')+').':plan.roundPatches
    ? 'Rundung an '+count(plan.roundPatches)+(plan.roundPatches===1?' Stelle':' Stellen')+' aufgefüllt und gesichert.'
    : 'Lokal aufgefüllt und gesichert. Größte Anhebung '+host.formatDistance(plan.maxDisplacement)+'.';
  const level=usedDefault||plan.usedDefaultSensitivity?' Für die geschützte Fläche wurden 100 % verwendet.':'';
  status(action+level+partial+' Mit „Rückgängig“ kommst du zum Ausgangsstand.','ready');
},'repair');
el('EasyUndo').onclick=async()=>{
  if(activeJob||host.locked||!host.canUndoRepair())return;
  const message=await host.undoRepair();
  if(message)status(message);
};
function modeChanged(){
  marking=false;endGesture();invalidate();
  if(selection.size)markers();
  if(document.getElementById('repairPanel').open){
    status(tally()?'Die Markierung bleibt erhalten.':simple()?'Am Modell die Stelle markieren, die du reparieren möchtest.':'Bereich markieren oder Modell untersuchen.');
  }
}
// The preview is draw-only. Restore the source view before entering an editing tool.
document.addEventListener('click',e=>{
  if(!marking&&!display.size&&!proposal)return;
  const control=e.target.closest('button,input,select');
  if(!control||el('Controls').contains(control)||control.closest('#repairPanel')&&control.id==='repairUndo')return;
  if(control.closest('#paintPanel,#autoPanel,#geoPanel,#photoPanel,#hidePanel,#sectionPanel,#repairPanel,#exportPanel')||
    ['paint3','measure2','section2','simpleExport','hideOpen','hideQuick','openSection','colors'].includes(control.id)){
    if(activeJob)return;
    clearMarks();dropWorker();status('Lokale Werkzeugansicht beendet.');
  }
},true);
function takeSelection(input,finish){
  run(async token=>{
    const incoming=new Map(),layers=new Map();
    for(const [g,ids] of input){
      if(!host.groups.includes(g)||ids.length>100000)throw Error('Kleinere aktuelle Formauswahl wählen (max. 100.000 Dreiecke pro Objekt).');
      const faces=Uint32Array.from(ids).sort();
      await groupWorker(g,token);layers.set(g,await request('zones',{faces}));check(token);
      incoming.set(g,faces);
    }
    finish();selection=incoming;zoneMaps=layers;pockets.clear();marking=false;invalidate();markers();
    status(count(tally())+' Dreiecke aus der geometrischen Formauswahl übernommen. Vorschau berechnen oder Auswahl mit Pinsel und Lasso anpassen.');
  });
}
return {takeSelection,hasWork:()=>!!proposal||!!tally(),displayMesh:m=>compared?null:display.get(m),reset,refresh,invalidate,scopeChanged,modeChanged};
};
