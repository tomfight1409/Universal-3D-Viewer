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
let display=new Map(), compared=false, activeJob=null, serial=0, worker=null, workerGroup=null, pending=null;
function status(message,state=''){
  el('Status').dataset.state=state;
  el('Status').textContent=message;
  host.announce(message);
  if(state==='ready'||state==='error')revealPreviewResult(state==='ready');
}
function revealPreviewResult(ready){
  const dock=document.getElementById('dockScroll'),view=dock.getBoundingClientRect();
  const button=el(simple()?'EasyRepair':'Preview').getBoundingClientRect();
  if(!view.height||button.bottom<=view.top||button.top>=view.bottom)return;
  const note=el('Status').getBoundingClientRect();
  const end=ready&&!simple()?el('Apply').getBoundingClientRect().bottom:note.bottom;
  // Keep the result and its next action in the tool viewport. For a long
  // multi-object report reveal its beginning and leave the rest scrollable.
  const shift=Math.min(end-view.bottom+4,note.top-view.top);
  if(shift>0)dock.scrollTop+=shift;
}
function dropWorker(){
  worker?.terminate();worker=null;workerGroup=null;
  if(pending){pending.reject(Error('Berechnung abgebrochen.'));pending=null;}
}
function request(type,payload,transfer=[]){
  if(!worker||pending)throw Error('Reparaturworker nicht bereit.');
  return new Promise((resolve,reject)=>{
    const id=++serial;pending={id,resolve,reject};
    try{worker.postMessage({id,type,...payload},transfer);}catch(e){pending=null;reject(e);}
  });
}
async function groupWorker(g,token){
  if(workerGroup===g&&worker)return;
  dropWorker();worker=new Worker('./surface-worker-v214.js?v=214r6');const w=worker;
  w.onerror=e=>{if(worker===w){const p=pending;pending=null;dropWorker();p?.reject(Error(e.message||'Reparaturworker fehlgeschlagen.'));}};
  w.onmessageerror=()=>w.onerror({message:'Antwort des Reparaturworkers unlesbar.'});
  w.onmessage=({data})=>{
    if(worker!==w||!pending||pending.id!==data.id)return;
    if(data.progress!==undefined){
      const stage=simple()?(activeJob?.simpleRepair?'Vertiefungen prüfen':'Markierung vorbereiten'):data.stage;
      status(stage+' · '+Math.round(data.progress*100)+' %','working');return;
    }
    const p=pending;pending=null;
    if(data.error)p.reject(Object.assign(Error(data.error),{retryAtDefault:data.retryAtDefault===true}));
    else p.resolve(data.result);
  };
  const top=g.top;
  const r=await request('init',top?{xyz:top.xyz,idx:top.idx}:{positions:g.chunks.map(c=>c.p)});
  check(token);if(!top)g.top={xyz:r.xyz,idx:r.idx,degenerate:r.degenerate??0};workerGroup=g;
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
  el('Select').textContent=simple()?(marking?'Markieren beenden':'Markieren'):(marking?'Navigieren':'Bereich markieren');
  el('EasyRepair').disabled=unavailable||!n;
  el('EasyRepair').textContent=activeJob?.simpleRepair?'Wird repariert …':'Reparieren';
  el('EasyRepair').setAttribute('aria-busy',String(!!activeJob?.simpleRepair));
  el('EasyUndo').hidden=!host.canUndoRepair();
  el('EasyUndo').disabled=unavailable;
  el('Select').setAttribute('aria-pressed',String(marking));
  el('Cancel').hidden=!activeJob||activeJob.kind==='commit';
  for(const field of el('Controls').querySelectorAll('input,select'))field.disabled=!!activeJob||host.locked;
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
  el('Status').textContent=simple()?'Am Modell die Stelle markieren, die du reparieren möchtest.':'Bereich markieren oder Modell untersuchen.';
}
function scopeChanged(){
  if(host.restriction()&&(selection.size||display.size||marking||activeJob)){
    reset();status('Reparaturauswahl nach Änderung des Sicht- oder Schutzbereichs verworfen.');
  }
}
function check(token){
  if(!token||token.cancelled||activeJob!==token||token.epoch!==host.epoch||host.restriction())throw Error('Bearbeitung abgebrochen oder Modellstand geändert.');
}
async function run(action,kind){
  if(activeJob||host.locked||host.restriction()||!host.triangles){status(host.restriction()||'Modell oder Werkzeug noch nicht bereit.');return;}
  const token={epoch:host.epoch,kind,simpleRepair:kind==='repair'};activeJob=token;
  if(kind==='preview'){
    previewFailed=false;proposal=null;
    status('Vorschau für '+count(tally())+' ausgewählte Dreiecke wird berechnet …','working');
  }
  if(token.simpleRepair)status('Markierten Bereich prüfen …','working');
  host.setBusy(true);
  try{
    if(kind==='preview'||token.simpleRepair)await host.next();
    check(token);await host.readback();check(token);await action(token);
  }
  catch(e){
    if(token.epoch!==host.epoch&&!e.repairRecovery)return;
    const failed=kind==='preview'&&!token.cancelled;
    if(failed)previewFailed=true;
    status(failed?'Keine Vorschau. '+e.message:e.message,failed||token.simpleRepair?'error':'');
    if(!proposal&&!host.restriction())try{markers();}catch(_){clearDisplay();}
  }
  finally{activeJob=null;host.setBusy(false);refresh();}
}
function settings(){
  return {tool:el('Tool').value,strength:number('Strength')/100,maxMove:number('Shift'),targetSize:number('Size'),
    sensitivity:number('Detection')/100,wallLimit:number('WallLimit'),edgeProtection:el('Edge').checked,
    formProtection:el('Form').checked,colorProtection:el('Color').checked,wallProtection:el('Wall').checked};
}
el('EasySensitivity').oninput=()=>{el('EasyValue').textContent=number('EasySensitivity')+' %';};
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
  const brushRadius=s.simple?28:number('Radius'),radius=brushRadius*(detail?.4:1);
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
  const req=strip?{type:'tubeStrip',path}:lasso?{type:'lasso',faces:allowed}:{type:'select',allowed,mode,surfaceView,sensitivity:s.simple ? 0.55 : number('Sensitivity')/100,
    radius:host.pixelSize()*(pathLength+brushRadius)*(detail?2.5:1)};
  if(s.simple){
    req.footprint=brushFootprint(px,s,g,brushRadius,projection);
    req.previousFaces=selection.get(g);
  }
  const result=await request(req.type,{...req,seed:seed.local},s.simple?[req.footprint.front.ids.buffer]:[]);check(token);
  const ids=new Set(selection.get(g)||[]);
  const subtract=!s.simple&&el('Subtract').getAttribute('aria-pressed')==='true';
  for(const f of result.faces)if(subtract)ids.delete(f);else ids.add(f);
  if(ids.size>100000)throw Error('Maximal 100.000 ausgewählte Dreiecke pro Objekt.');
  const sorted=Uint32Array.from(ids).sort();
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
  status(s.simple?(result.faces.length?'Bereich markiert. Weiter markieren oder „Reparieren“ drücken.':'Keine Oberfläche getroffen. Die Stelle direkt am Modell antippen.'):count(result.faces.length)+' Dreiecke getroffen · '+count(tally())+' ausgewählt.');
}
const canvas=host.canvas,stage=canvas.parentElement;
const xy=(e,r)=>[e.clientX-r.left,e.clientY-r.top];
const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
function endGesture(){gesture=null;el('Path').replaceChildren();}
function drawPath(s){
  const svg=el('Path'),p=document.createElementNS('http://www.w3.org/2000/svg','polyline');
  svg.setAttribute('viewBox','0 0 '+s.rect.width+' '+s.rect.height);
  p.setAttribute('points',s.points.map(p=>p.join(',')).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke','#31e3c1');
  p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-width',s.simple?56:['lasso','strip'].includes(s.mode)?2:Math.max(3,Number(el('Radius').value)*(s.mode==='detail'?.8:2)));
  p.setAttribute('opacity','.45');svg.replaceChildren(p);
}
stage.addEventListener('pointerdown',e=>{
  if(gesture){host.resumeNavigation(gesture);endGesture();return;}
  if(!marking||host.locked||host.restriction()||e.target!==canvas||e.button!==0||e.shiftKey||!e.isPrimary)return;
  const mode=simple()?'brush':el('Mode').value;
  if(!host.chunks.length){run(async token=>{check(token);status('Netz bereit. Bereich auf der Oberfläche markieren.');});return;}
  if(mode!=='lasso'&&!host.pickFace(e.clientX,e.clientY))return;
  stop(e);const r=canvas.getBoundingClientRect();
  gesture={id:e.pointerId,mode,simple:simple(),rect:{width:r.width,height:r.height,left:r.left,top:r.top},points:[xy(e,r)],view:host.strokeViewKey()};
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
  const boxes=[],idx=g.top.idx,xyz=g.top.xyz,move=new Map(),add=new Map(),removed=new Set(fit.patch?.replace);
  fit.vertices.forEach((v,n)=>move.set(v,fit.positions.subarray(3*n,3*n+3)));
  if(fit.patch)fit.patch.parents.forEach((f,n)=>{if(!add.has(f))add.set(f,[]);add.get(f).push(n*9);});
  for(const f of faces){
    const ids=idx.subarray(3*f,3*f+3);if(!removed.has(f)&&!add.has(f)&&!ids.some(v=>move.has(v)))continue;
    const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    const point=(p,i)=>{for(let k=0;k<3;k++){b[k]=Math.min(b[k],p[i+k]);b[3+k]=Math.max(b[3+k],p[i+k]);}};
    for(const v of ids){point(xyz,3*v);if(move.has(v))point(move.get(v),0);}
    for(const i of add.get(f)||[])for(let k=0;k<9;k+=3)point(fit.patch.positions,i+k);
    boxes.push(...b);
  }
  return Float32Array.from(boxes);
}
async function buildPlan(token,options){
  marking=false;proposal=null;compared=false;clearDisplay();
  const rows=new Map(),descriptions=[],regions=[];
  let unchangedGroups=0,maxDisplacement=0,roundPatches=0,usedDefaultSensitivity=false;
  const unchangedReasons=new Set();
  for(const [g,faces] of selection){
    await groupWorker(g,token);const color=SurfaceRows214.colors(g,faces,host.core);
    if(!options.colorProtection)color.lockedVertices=new Uint32Array();
    const fit=await request('preview',{faces,options:{...options,...color,pockets:options.restoreRounding?pockets.get(g):undefined}});check(token);
    if(!fit.vertices.length&&!fit.patch?.parents.length){
      if(!token.simpleRepair)throw Error(g.label+' · '+fit.reason);
      unchangedReasons.add(fit.reasonCode);
      unchangedGroups++;continue;
    }
    if(host.groups.length>1)regions.push({g,boxes:sweptBoxes(g,faces,fit)});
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
  // An overlap between the swept envelopes of two simultaneous group edits is ambiguous.
  const bounds=regions.map(({boxes:b})=>{
    const v=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let i=0;i<b.length;i+=6)for(let k=0;k<3;k++){v[k]=Math.min(v[k],b[i+k]);v[k+3]=Math.max(v[k+3],b[i+3+k]);}return v;
  });
  for(let i=0;i<bounds.length;i++)for(let j=0;j<i;j++)if([0,1,2].every(k=>bounds[i][k]<=bounds[j][k+3]&&bounds[j][k]<=bounds[i][k+3]))throw Object.assign(Error('Arbeitsräume überlappen sich. Objekte einzeln prüfen.'),{retryAtDefault:true});
  for(const {g,boxes} of regions)for(const other of host.groups)if(g!==other){
    await groupWorker(other,token);const r=await request('obstacles',{boxes});check(token);
    if(r.blocked)throw Object.assign(Error('Ein Nachbarobjekt liegt im Arbeitsraum. Bereich verkleinern.'),{retryAtDefault:true});
  }
  if(!rows.size){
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
    const detail=unchangedReasons.size===1?reasons[reason]:null;
    throw Error((detail||'Für diese Markierung ließ sich keine sichere Füllung berechnen.')+' Das Modell ist unverändert.');
  }
  check(token);return {rows,descriptions,unchangedGroups,maxDisplacement,roundPatches,usedDefaultSensitivity,epoch:token.epoch,revision:host.revision};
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
  await host.commit(rows,plan.epoch,plan.revision);
}
el('Apply').onclick=()=>{
  const plan=proposal;if(!plan||plan.epoch!==host.epoch||plan.revision!==host.revision)return;
  run(async token=>{
    await commitPlan(token,plan);
    status('Lokale Reparatur übernommen und gesichert. „Vor Reparatur zurück“ stellt den Ausgangsstand wieder her.');
  },'commit');
};
el('EasyRepair').onclick=()=>run(async token=>{
  const options={tool:'fill',restoreRounding:true,strength:.85,maxMove:1,edgeProtection:true,formProtection:true,
    colorProtection:true,wallProtection:true,fillSensitivity:number('EasySensitivity')/100};
  let plan,usedDefault=false;
  try{plan=await buildPlan(token,options);}catch(error){
    check(token);
    if(options.fillSensitivity<=1||!error.retryAtDefault)throw error;
    plan=await buildPlan(token,{...options,fillSensitivity:1});
    usedDefault=true;
  }
  await commitPlan(token,plan);
  const partial=plan.unchangedGroups?' Einzelne markierte Objekte ergaben keine sichere Änderung.':'';
  const action=plan.roundPatches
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
