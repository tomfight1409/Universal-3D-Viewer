/* V2.1: lazy GPU readback, face picking, editing and export. */
(function(){
'use strict';
const C=window.PaintCore;
if(!C){say('Farbeditor konnte nicht geladen werden. Webseite neu laden.',true);return;}
let enabled=false,busy=false,edited=false,sample=false,chunks=null,groups=null,history=[],redo=[],historyBytes=0,epoch=0,tap=null,sourceWarnings=[];
let residualGraphCache=null,colorGpuBroken=false;

let localSurface=null;
const PB=window.ProjectBackup2135;
let backup=null,backupRows=[],backupListSerial=0,backupFile=null,backupTask=false,backupListMessage='';
function backupNew(){
 return {id:PB?.id()||'',revision:0,saved:-1,initialized:false,saving:false,dirty:new Set(),index:null,created:Date.now(),at:0,error:'',message:''};
}
function backupTime(t){return new Date(t).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'medium'});}
function backupUnsaved(){return edited&&(!backup||backup.saved!==backup.revision||backup.saving);}
function backupUI(){
 const s=backup,locked=busy||!!stroke||backupTask,sel=$('backupSelect'),has=!!sel.value;
 $('backupNow').disabled=locked||!tri||!PB||!!s?.saving;
 $('backupPrepareFile').disabled=locked||!tri||!PB;
 $('backupRestore').disabled=locked||!!s?.saving||!has||!PB;
 $('backupDelete').disabled=locked||!!s?.saving||!has||sel.value===s?.id||!PB;
 $('backupRefresh').disabled=backupTask||!PB;
 $('backupOpenFile').disabled=locked||!!s?.saving||!PB;
 let message=!PB?'Sicherungsmodul fehlt. 3MF-Export weiterhin verfügbar.':!s||!tri?'Modell öffnen oder lokale Sicherung wiederherstellen.':s.saving?'Lokale Sicherung läuft …':s.error?'Sicherung fehlgeschlagen: '+s.error+'. Projektdatei erzeugen oder erneut versuchen.':s.at?(s.saved===s.revision?'Lokal gesichert / wiederhergestellt: ':'Letzte lokale Sicherung: ')+backupTime(s.at):s.message||'Noch nicht lokal gesichert. Erste Farbänderung startet die automatische Sicherung.';
 if(s?.error&&s.at)message+=' Letzter erfolgreicher Stand: '+backupTime(s.at);
 $('backupStatus').textContent=message;
 $('backupIndicator').textContent=!PB||s?.error?'Sicherung: Fehler':s?.saving?'Sicherung läuft …':s?.at&&s.saved===s.revision?'Gesichert '+new Date(s.at).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}):tri?'Sicherung: offen':'Projektsicherung';
 $('backupListStatus').textContent=backupListMessage||(!backupRows.length?'Keine lokale Sicherung vorhanden.':backupRows.length+' lokale Sicherung(en).');
}
function backupClearFile(){
 if(backupFile)URL.revokeObjectURL(backupFile.url);backupFile=null;
 $('backupFileReady').hidden=true;$('backupDownload').removeAttribute('href');$('backupShare').hidden=true;
 $('backupFileStatus').textContent='Projektdatei erzeugen und anschließend in Dateien sichern.';
}
function backupClear(){
 backup=null;backupClearFile();
}
function backupMeta(s){
 return {version:1,id:s.id,name:$('name').textContent||'Modell',units:lastUnits,triangles:tri,count:chunks.length,revision:s.revision,created:s.created,updated:Date.now(),warn:[...sourceWarnings],originalPalette:[...exportOriginalPalette],paintUnit:$('paintUnit').value};
}
function backupRow(c,i,copy){
 return {i,p:c.p,original:c.original,c:copy?c.c.slice():c.c,part:c.group.part,label:c.group.label};
}
async function refreshBackupList(prefer='',notice=''){
 if(!PB)return;
 const serial=++backupListSerial;
 try{
  let rows=await PB.list();if(serial!==backupListSerial)return;
  backupRows=rows;backupListMessage=notice;let sel=$('backupSelect'),old=prefer||sel.value;
  sel.replaceChildren(new Option(rows.length?'Sicherung auswählen':'Keine Sicherungen',''));
  for(const m of rows)sel.add(new Option(m.name+' · '+backupTime(m.updated)+' · '+m.triangles.toLocaleString('de-DE')+' Dreiecke',m.id));
  sel.value=rows.some(m=>m.id===old)?old:rows[0]?.id||'';
 }catch(err){if(serial!==backupListSerial)return;backupListMessage='Lokale Sicherungen nicht lesbar: '+err.message;}
 backupUI();
}
function startBackup(){
 const s=backup;if(!s||!chunks)return;
 if(s.saving)return s.pendingWrite;
 s.pendingWrite=writeBackup(s);
 return s.pendingWrite;
}
async function writeBackup(s){
 if(!PB?.saveCurrent){s.error='Sicherungsmodul fehlt oder ist veraltet. Viewer neu laden.';backupUI();return;}
 if(s.initialized&&s.saved===s.revision)return;
 let ids=[],success=false;
 s.saving=true;s.error='';backupUI();repairUI();
 try{
  const meta=await PB.saveCurrent(s.id,()=>{
   if(backup!==s||!chunks)throw Error('Modell während Sicherung gewechselt.');
   const initial=!s.initialized;
   ids=initial?chunks.map((_,i)=>i):[...s.dirty];
   const meta=backupMeta(s),rows=ids.map(i=>backupRow(chunks[i],i,false));
   for(const i of ids)s.dirty.delete(i);
   return {meta,rows,initial};
  });
  s.initialized=true;s.saved=meta.revision;s.at=meta.updated;success=true;
 }catch(err){for(const i of ids)s.dirty.add(i);s.error=err.message||String(err);}
 finally{
  s.saving=false;
  if(backup===s){
   backupUI();repairUI();
   if(success){refreshBackupList(s.id);if(s.saved!==s.revision)startBackup();}
  }
 }
}
function noteBackup(op){
 try{
  if(!backup)backup=backupNew();
  backupClearFile();
  if(!backup.index)backup.index=new Map(chunks.map((c,i)=>[c,i]));
  for(const {c} of op.edits){let i=backup.index.get(c);if(i===undefined)throw Error('Farbblock nicht zugeordnet');backup.dirty.add(i);}
  backup.revision++;
  startBackup();
 }catch(err){if(backup){backup.revision++;backup.error=err.message;backupUI();}}
}
async function backupNow(){
 if(busy||stroke||backupTask||!tri||!PB||backup?.saving)return;
 busy=true;backupTask=true;ui();let e=epoch;
 try{await readback();isAlive(e);if(!backup)backup=backupNew();startBackup();}
 catch(err){if(backup)backup.error=err.message;else backupListMessage=err.message;}
 finally{busy=false;backupTask=false;ui();}
}
async function backupPrepareFile(){
 if(busy||stroke||backupTask||!tri||!PB)return;
 busy=true;backupTask=true;ui();let e=epoch;
 try{
  await readback();isAlive(e);if(!backup)backup=backupNew();
  backupClearFile();$('backupFileStatus').textContent='Projektdatei wird vorbereitet …';
  const blob=PB.pack(backupMeta(backup),chunks.map((c,i)=>backupRow(c,i,false)));
  const name=($('name').textContent.replace(/\.[^.]+$/,'')||'Modell')+'_Projekt.u3dv',url=URL.createObjectURL(blob);
  backupFile={blob,url,name};let a=$('backupDownload');a.href=url;a.download=name;
  $('backupFileReady').hidden=false;
  let share=false;try{share=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[new File([blob],name,{type:'application/octet-stream'})]});}catch(_){}
  $('backupShare').hidden=!share;
  $('backupFileStatus').textContent='Projektdatei bereit · '+(blob.size/1048576).toFixed(1)+' MiB. Jetzt herunterladen oder in Dateien sichern. Erst nach tatsächlichem Speichern liegt eine externe Kopie vor.';
 }catch(err){$('backupFileStatus').textContent='Projektdatei fehlgeschlagen: '+err.message;}
 finally{busy=false;backupTask=false;ui();}
}
function backupShare(){
 const f=backupFile;if(!f)return;
 try{navigator.share({files:[new File([f.blob],f.name,{type:'application/octet-stream'})],title:f.name}).then(()=>$('backupFileStatus').textContent='An Teilen-Menü übergeben. Bitte Speicherort prüfen.').catch(err=>{if(err.name!=='AbortError')$('backupFileStatus').textContent='Teilen fehlgeschlagen: '+err.message+' · Download weiterhin verfügbar.';});}catch(err){$('backupFileStatus').textContent='Teilen fehlgeschlagen: '+err.message;}
}
function hydrateProject(r){
 if(r.chunks.length!==meshes.length)throw Error('Projekt-Grafikblöcke stimmen nicht überein.');
 let arr=[],map=new Map();
 for(let i=0;i<r.chunks.length;i++){
  const rc=r.chunks[i],m=meshes[i];
  if(m.n!==rc.p.length/3||m.part!==rc.part)throw Error('Projekt-Blockreihenfolge stimmt nicht.');
  let g=map.get(m.part);if(!g){g={part:m.part,label:rc.label,chunks:[],count:0,top:null};map.set(m.part,g);}
  let c={p:rc.p,c:rc.c,original:rc.original,m,base:m.faceBase,n:m.n/3,group:g,local:g.count};
  g.count+=c.n;g.chunks.push(c);arr.push(c);
 }
 chunks=arr;groups=[...map.values()];
 const meta=r.projectMeta;
 if(Array.isArray(meta.originalPalette))exportOriginalPalette=meta.originalPalette.filter(k=>Number.isInteger(k)&&k>=0&&k<=0xffffff);
 if(['millimeter','centimeter','meter','inch'].includes(meta.paintUnit))$('paintUnit').value=meta.paintUnit;
 backup=backupNew();
 if(r.restoredLocal){backup.at=Number(meta.updated)||0;backup.saved=0;backup.message='Lokaler Farbstand wiederhergestellt. Neue Änderungen werden in einer eigenen Sicherung gespeichert.';}
 else backup.message='Projektdatei wiederhergestellt. Erste Änderung startet lokale Sicherung.';
 enabled=true;edited=false;showPaintColors();showPanel('paintPanel',true);
 status3('Projekt wiederhergestellt · '+tri.toLocaleString('de-DE')+' Dreiecke. Farbwerte und Originalfarben geladen.');
}
async function restoreBackup(loader,local){
 if(!PB||backupTask||!canLeave())return;
 if(!gl||!prog||gl.isContextLost()){backupListMessage='3D-Grafik nicht verfügbar.';backupUI();return;}
 backupTask=true;busy=true;ui();
 $('backupListStatus').textContent='Projekt wird geprüft und geöffnet …';
 try{
  const r=await loader();r.restoredLocal=local;
  stopImport();requestedSlot=null;activeSlot='Project';compareCamera=null;compareFiles={A:null,B:null};compareMeta={A:null,B:null};
  resetMeasure();hiddenParts.clear();partInfo.clear();filterMode=0;clipAxis=-1;explodeAmount=0;
  $('name').textContent=r.projectMeta.name;$('size').textContent='Projektdatei / lokaler Stand';
  receive(r);backupListMessage='';$('backupPanel').open=true;dockOpen('backupPanel');
 }catch(err){backupListMessage='Wiederherstellung fehlgeschlagen: '+err.message;}
 finally{backupTask=false;busy=false;ui();}
}
function openProjectFile(file){return restoreBackup(()=>PB.unpack(file),false);}
async function deleteBackup(){
 const id=$('backupSelect').value;
 if(!id||id===backup?.id||backupTask||busy||backup?.saving||!PB)return;
 if(!confirm('Diese lokale Sicherung dauerhaft löschen? Heruntergeladene Projektdateien bleiben erhalten.'))return;
 backupTask=true;backupUI();
 try{await PB.remove(id);await refreshBackupList();}
 catch(err){backupListMessage='Löschen fehlgeschlagen: '+err.message;}
 finally{backupTask=false;backupUI();}
}
$('backupOpen').onclick=()=>{$('backupPanel').open=true;dockOpen('backupPanel');refreshBackupList();};
$('backupNow').onclick=backupNow;$('backupPrepareFile').onclick=backupPrepareFile;$('backupShare').onclick=backupShare;
$('backupRestore').onclick=()=>{const id=$('backupSelect').value;if(id)restoreBackup(()=>PB.load(id),true);};
$('backupDelete').onclick=deleteBackup;$('backupRefresh').onclick=()=>refreshBackupList();
$('backupSelect').onchange=backupUI;
$('backupOpenFile').onclick=()=>{if(!$('backupOpenFile').disabled)$('projectFile').click();};
$('projectFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openProjectFile(f);};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&backupUnsaved()&&!backup?.saving)startBackup();});

const budget=48*1024*1024, next=()=>new Promise(r=>setTimeout(r,0));

const A=window.AutoColor;
let autoProposal=null,autoDisplayed=new Set(),autoLocked=new Set(),autoProtection=new Map(),autoProtectionVisible=false;
const autoIds=['autoMode','autoSeedMode','autoRemoveSeed','autoClearSeeds','autoReach','autoFour','autoP1','autoP2','autoP3','autoP4','autoSpots','autoEdges','autoGeometry','autoPalette','autoStrength','autoProtectMode','autoClearProtect','autoShowProtect','autoAnalyze'];

const D=window.ColorAdvanced;

const M=window.MagneticColor;
let magPoints=[],magPick='';
const magIds=['autoMagA','autoMagB','autoMagPickA','autoMagPickB','autoMagWidth','autoMagAngle','autoMagLocal','autoMagPoint','autoMagClear','autoMagRadius'];
function magInfo(message=''){let count=magPoints.length;$('autoMagInfo').textContent=message||(count?count+' Bereichspunkte markiert.':'Noch keine Bereichspunkte.');dirty=true;}
function magUI(){let mode=$('autoMode').value==='magnetic',off=busy||!enabled||!tri||!!autoProposal||geoEnabled||photoMode()||!!photoProposal||!M,local=$('autoMagLocal').checked;$('autoMagPanel').hidden=!mode;for(let id of magIds)$(id).disabled=off||!mode;for(let id of ['autoMagPoint','autoMagRadius'])$(id).disabled=off||!mode||!local;$('autoMagClear').disabled=off||!mode||!magPoints.length;
 for(let [id,v] of [['autoMagPickA','a'],['autoMagPickB','b'],['autoMagPoint','point']])$(id).setAttribute('aria-pressed',String(magPick===v));if(mode){for(let id of ['autoSpots','autoEdges','autoGeometry','autoPalette','autoFour','autoP1','autoP2','autoP3','autoP4'])$(id).disabled=true;}if(mode&&!M)magInfo('Magnetisches Korrekturmodul fehlt. Webseite neu laden.');}
function magToggle(v){if(busy||autoProposal||geoEnabled||!tri||$('autoMode').value!=='magnetic')return;magPick=magPick===v?'':v;sample=false;$('autoSeedMode').checked=false;$('autoProtectMode').value='off';magInfo(magPick==='point'?'Betroffene Stelle am Modell antippen.':magPick==='a'||magPick==='b'?'Fläche mit gewünschter exakter Modellfarbe antippen.':'Auswahlmodus beendet.');ui();}
function magHit(hit){let k=C.faceKey(hit.chunk.c,hit.t);if(magPick==='a'||magPick==='b'){if(!C.sameFlat(hit.chunk.c,hit.t*9,k)){magInfo('Dreieck hat gemischte Vertexfarben. Andere Fläche wählen.');return;}$(magPick==='a'?'autoMagA':'autoMagB').value='#'+C.hex(k);magPick='';magInfo('Modellfarbe #'+C.hex(k)+' aufgenommen.');return;}
 let j=hit.t*9,p=hit.chunk.p,pt=[(p[j]+p[j+3]+p[j+6])/3,(p[j+1]+p[j+4]+p[j+7])/3,(p[j+2]+p[j+5]+p[j+8])/3];if(magPoints.length>=32){magInfo('Maximal 32 Bereichspunkte. Punkte löschen.');return;}if(!magPoints.some(x=>x.g===hit.group&&x.t===hit.local))magPoints.push({g:hit.group,t:hit.local,pt,k:0xffd24b});magPick='';magInfo();}
$('autoMagPickA').onclick=()=>magToggle('a');$('autoMagPickB').onclick=()=>magToggle('b');$('autoMagPoint').onclick=()=>magToggle('point');
$('autoMagClear').onclick=()=>{magPoints=[];magPick='';magInfo();ui();};$('autoMagLocal').onchange=()=>{if(!$('autoMagLocal').checked){magPick='';magInfo('Globale Vorschau: alle Grenzen zwischen diesen beiden Farben können betroffen sein.');}else magInfo();ui();};
for(let id of ['autoMagWidth','autoMagRadius'])$(id).oninput=e=>{$(id+'Text').textContent=Number(e.target.value).toLocaleString('de-DE')+' %';dirty=true;};
$('autoPanel').addEventListener('toggle',()=>{if(!$('autoPanel').open){magPick='';magUI();}});
function magReset(){magPoints=[];magPick='';magInfo();}

const G=window.GeoSelect,B=window.PartBoundary;
let geoEnabled=false,geoMasks=new Map(),geoGraphCache=null,geoPoly=[],geoDrawing=false,geoStroke=null,geoPhotoToken=0;

const S=window.SymmetryColor;
let symAdded=new Map();
const symIds=['symAxis','symSide','symOffset','symMode','symTol','symNormal'];
function symStatus(s){$('symStatus').textContent=s;}
function symBase(){let base=new Map();for(let [g,mask] of geoMasks){let a=mask.slice(),added=symAdded.get(g);if(added)for(let i=0;i<a.length;i++)if(added[i])a[i]=0;if(a.some(x=>x))base.set(g,a);}return base;}
function symForget(){if(symAdded.size){symAdded.clear();symStatus('Spiegelmarkierung aufgehoben; Auswahl bleibt erhalten.');}}
function symReset(){symAdded.clear();symStatus('Zuerst eine Fläche auf einer Seite geometrisch oder per Lasso auswählen.');}
function symUI(){let active=geoEnabled&&enabled&&!!tri&&!busy&&!autoProposal&&!!S;for(let id of symIds)$(id).disabled=!active;$('symRun').disabled=!active||!geoPending()||geoDrawing;$('symRemove').disabled=!active||!symAdded.size;$('symTolRead').textContent=Number($('symTol').value).toLocaleString('de-DE')+' %';if(tri){let axis=Number($('symAxis').value),span=Math.max(...lastDims),p=center[axis]+span*Number($('symOffset').value)/100;$('symPlaneRead').textContent=['X','Y','Z'][axis]+' = '+fmt2(p)+' '+unit2(lastUnits)+' · Toleranz '+fmt2(span*Number($('symTol').value)/100)+' '+unit2(lastUnits);}else $('symPlaneRead').textContent='–';if(!S)symStatus('Symmetriemodul fehlt. Webseite neu laden.');}
async function symRun(){if(hideOnly){symStatus('Spiegelung erst außerhalb der Ausblendauswahl.');return;}if(visibilityScope()){symStatus('Spiegelung erst ohne Sichtbegrenzung.');return;}if(busy||!geoEnabled||!geoPending()||!S||geoDrawing)return;busy=true;ui();try{let axis=Number($('symAxis').value),span=Math.max(...lastDims),offset=Number($('symOffset').value);if(!Number.isFinite(offset)||Math.abs(offset)>50)throw Error('Ebenenversatz zwischen −50 und 50 % eingeben.');let plane=center[axis]+span*offset/100,tolerance=span*Number($('symTol').value)/100,base=symBase(),gs=[],refs=[];geoGraphCache=null;
 for(let g of groups){if(hiddenParts.has(g.part))continue;let top=await topology(g);gs.push({xyz:top.xyz,idx:top.idx,mask:base.get(g),blocked:geoBlock(g)});refs.push(g);}
 if(!gs.length)throw Error('Keine eingeblendeten Objektgruppen.');let result=await S.match(gs,{axis,plane,tolerance,normalAngle:Number($('symNormal').value),side:Number($('symSide').value),reciprocal:$('symMode').value==='strict'},x=>symStatus('Gegenseite suchen · '+Math.round(x*100)+' %'),next);
 let added=new Map(),combined=new Map(base),newCount=0;for(let j=0;j<refs.length;j++){let g=refs[j],mask=result.masks[j],old=base.get(g);for(let i=0;i<mask.length;i++)if(old?.[i])mask[i]=0;let count=0;for(let v of mask)count+=v;if(count){added.set(g,mask);combined.set(g,G.merge(old,mask,'add'));newCount+=count;}}
 geoMasks=combined;symAdded=added;$('geoView').value='marked';geoPreview();geoSummary('Spiegelung: '+newCount.toLocaleString('de-DE')+' neu markierte Zieldreiecke (violett).');symStatus('Ausgangsseite: '+(result.side<0?'−':'+')+' · '+result.sourceCount.toLocaleString('de-DE')+' Ausgangsdreiecke\n'+result.matchedSource.toLocaleString('de-DE')+' mit Zuordnung · '+result.unmatched.toLocaleString('de-DE')+' ohne Zuordnung\n'+newCount.toLocaleString('de-DE')+' neue Zieldreiecke · '+result.blocked.toLocaleString('de-DE')+' geschützte Zielkandidaten · '+result.ambiguous.toLocaleString('de-DE')+' mehrdeutige Zielkandidaten\n'+result.nearPlane.toLocaleString('de-DE')+' Ausgangsdreiecke nahe Ebene/degeneriert, '+result.otherSide.toLocaleString('de-DE')+' auf anderer Ausgangsseite, '+result.nonMutual.toLocaleString('de-DE')+' nicht gegenseitige Zielkandidaten ausgelassen.\n'+(newCount?'Violette Bereiche prüfen. „Auswahl einfärben“ übernimmt beide Seiten.':'Keine neue Gegenseite gefunden. Ebene, Richtung oder Toleranz prüfen.'));
 }catch(e){symStatus('Spiegelung fehlgeschlagen: '+e.message);}finally{busy=false;ui();}}
function symRemove(){if(busy||!symAdded.size)return;try{geoMasks=symBase();symAdded.clear();geoPreview();geoSummary();symStatus('Nur gespiegelte Auswahl entfernt. Ursprüngliche Auswahl erhalten.');ui();}catch(e){symStatus(e.message);}}
$('symRun').onclick=symRun;$('symRemove').onclick=symRemove;for(let id of symIds)$(id).oninput=symUI;


const SB=window.StrokeBrush;
let stroke=null,strokePointers=new Map(),strokeGraphCache=null;
const strokeIds=['strokeAction','strokeRadius','strokeGapFill','strokeMirror','strokeAxis','strokeOffset','strokeTol'];
function strokeStatus(s){$('strokeStatus').textContent=s;$('status').textContent=s;}
function detailMode(){return $('paintMode').value==='detail';}
function strokeMode(){return ['stroke','eraser','detail'].includes($('paintMode').value);}
function strokeActive(){return !sectionPicking&&!!SB&&enabled&&!geoEnabled&&!autoProposal&&!photoProposal&&!!tri&&strokeMode()&&!sample&&!magPick&&!$('autoSeedMode').checked&&$('autoProtectMode').value==='off';}
function strokeUI(){let mode=strokeMode(),active=strokeActive()&&!busy&&!stroke;$('strokePanel').hidden=!mode||geoEnabled;for(let id of strokeIds)$(id).disabled=!active;$('strokeMirrorOptions').hidden=!$('strokeMirror').checked;$('strokeRadiusRead').textContent=$('strokeRadius').value+' px';$('strokeGapFill').disabled=!active||$('paintMode').value==='eraser'||detailMode();if(detailMode()){$('paintAngle').disabled=true;$('paintProtect').disabled=true;$('strokeMirror').disabled=true;for(const id of ['strokeAxis','strokeOffset','strokeTol'])$(id).disabled=true;$('strokeMirrorOptions').hidden=true;}$('paintRadius').disabled=$('paintRadius').disabled||mode;if(mode&&!SB)strokeStatus('Pinselmodul fehlt. Webseite neu laden.');if(stroke){for(let id of ['paintColor','paintPreset','paintSample','paintMode','paintAngle','paintProtect','paintUndo','paintRedo','paintSave','geoStart'])$(id).disabled=true;}}
function strokeReset(){stroke=null;strokePointers.clear();strokeGraphCache=null;$('strokeOverlay').replaceChildren();$('strokeAction').value='draw';$('strokeMirror').checked=false;strokeStatus('Auf dem Modell malen, im Hintergrund ziehen zum Drehen.');}
function strokeDraw(){let svg=$('strokeOverlay');svg.replaceChildren();if(!stroke)return;let r=stroke.rect;svg.setAttribute('viewBox','0 0 '+r.width+' '+r.height);let p=document.createElementNS('http://www.w3.org/2000/svg','polyline');p.setAttribute('points',stroke.points.map(v=>v.join(',')).join(' '));p.setAttribute('fill','none');p.setAttribute('stroke',stroke.erase?'#e4f6ff':'#'+C.hex(stroke.k));p.setAttribute('stroke-opacity','.45');p.setAttribute('stroke-width',2*stroke.radius);p.setAttribute('stroke-linecap','round');p.setAttribute('stroke-linejoin','round');svg.append(p);let c=document.createElementNS('http://www.w3.org/2000/svg','circle'),last=stroke.points[stroke.points.length-1];c.setAttribute('cx',last[0]);c.setAttribute('cy',last[1]);c.setAttribute('r',stroke.radius);c.setAttribute('fill','none');c.setAttribute('stroke','#fff');c.setAttribute('stroke-dasharray','4 3');svg.append(c);}
function strokeCancel(message='Pinselstrich verworfen. Modellfarben unverändert.'){if(!stroke)return;stroke=null;strokeDraw();strokeStatus(message);ui();}
function strokePoint(e,r){return [e.clientX-r.left,e.clientY-r.top];}
function strokeAdd(e){if(!stroke)return;let r=canvas.getBoundingClientRect();if(Math.abs(r.width-stroke.rect.width)>.5||Math.abs(r.height-stroke.rect.height)>.5){strokeCancel('Ansicht geändert. Strich verworfen.');return;}let p=strokePoint(e,r),q=stroke.points[stroke.points.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>=2){if(stroke.points.length>=1200){strokeCancel('Strich zu lang. Bitte in kürzeren Strichen malen.');return;}stroke.points.push(p);strokeDraw();}}
function strokeSampleScale(s,w,h,maxDim){
 const sx=w/s.rect.width,sy=h/s.rect.height,r=s.radius*Math.max(sx,sy);
 let len=0;for(let i=1;i<s.points.length;i++)len+=Math.hypot((s.points[i][0]-s.points[i-1][0])*sx,(s.points[i][1]-s.points[i-1][1])*sy);
 const samples=Math.ceil(len/Math.max(1,r*.35))+3;
 const xs=s.points.map(p=>p[0]*sx),ys=s.points.map(p=>p[1]*sy),bw=Math.min(w,Math.max(...xs)-Math.min(...xs)+2*r+4),bh=Math.min(h,Math.max(...ys)-Math.min(...ys)+2*r+4);
 for(const f of [2,1.5])if(w*f<=maxDim&&h*f<=maxDim&&w*h*f*f<=8000000&&bw*bh*f*f<=4300000&&r*f<=300&&samples*Math.ceil(Math.PI*r*r*f*f)*2<=23500000)return f;
 return 1;
}
function captureStroke(s){
 if(!gl||gl.isContextLost())throw Error('Grafik nicht verfügbar.');
 dirty=true;render();const vp=gl.getParameter(gl.MAX_VIEWPORT_DIMS),max=Math.min(vp[0],vp[1],gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
 const scale=(s.detail||s.gaps)&&!s.erase&&!visibilityScope()?strokeSampleScale(s,canvas.width,canvas.height,max):1;
 if(scale>1){try{return captureStrokeAt(s,scale);}catch(err){if(gl.isContextLost())throw err;}}
 return captureStrokeAt(s,1);
}
function captureStrokeAt(s,scale){if(!gl||gl.isContextLost())throw Error('Grafik nicht verfügbar.');let rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2)*scale,w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr)),sx=w/s.rect.width,sy=h/s.rect.height,r=s.radius*Math.max(sx,sy),pts=s.points.map(p=>[Math.floor(p[0]*sx)+.5,h-Math.floor(p[1]*sy)-.5]);let x0=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[0]))-r)),x1=Math.min(w,Math.ceil(Math.max(...pts.map(p=>p[0]))+r)),y0=Math.max(0,Math.floor(Math.min(...pts.map(p=>p[1]))-r)),y1=Math.min(h,Math.ceil(Math.max(...pts.map(p=>p[1]))+r)),ww=x1-x0,hh=y1-y0;if(ww<=0||hh<=0||ww*hh>4500000)throw Error('Pinselbereich zu groß oder leer. Kürzeren Strich wählen.');let pickMatrix;let data=new Uint8Array(ww*hh*4),dither=gl.isEnabled(gl.DITHER);try{strokePickScale=scale;gl.disable(gl.DITHER);gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,ww,hh);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();if(s.simple)pickMatrix=Array.from(lastMVP);if(gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('Pinsel-Pickauflösung nicht verfügbar.');gl.readPixels(x0,y0,ww,hh,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Pinsel-Grafikpuffer konnte nicht gelesen werden.');}finally{strokePickScale=1;pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);gl.clearColor(.075,.105,.14,1);dirty=true;render();}return {data,w:ww,h:hh,r,x0,y0,fullWidth:w,fullHeight:h,pickMatrix,points:pts.map(p=>[p[0]-x0,p[1]-y0])};}
function strokeChunk(g,t){let l=0,h=g.chunks.length-1;while(l<=h){let k=(l+h)>>1,c=g.chunks[k];if(t<c.local)h=k-1;else if(t>=c.local+c.n)l=k+1;else return {c,i:t-c.local};}return null;}
async function strokeGraphData(g,angle){if(strokeGraphCache?.g===g&&strokeGraphCache.angle===angle)return strokeGraphCache.graph;strokeGraphCache=null;geoGraphCache=null;let t=await topology(g),graph=await A.graph(t,angle,C,x=>strokeStatus('Kantennetz aufbauen · '+Math.round(x*100)+' %'),next);let data={nb:graph.nb,area:graph.area};strokeGraphCache={g,angle,graph:data};return data;}
async function strokeGraph(g,angle){return (await strokeGraphData(g,angle)).nb;}
function explainStroke(pixels,s){let seen=new Set(),counts={visible:0,section:0,protected:0,same:0,allowed:0};for(let i=0;i<pixels.data.length;i+=4){let id=pixels.data[i]*65536+pixels.data[i+1]*256+pixels.data[i+2]-1;if(id<0||seen.has(id))continue;seen.add(id);let h=findFace(id);if(!h)continue;counts.visible++;if(!sectionFaceAllowed(h.chunk,h.t)){counts.section++;continue;}if(geoBlock(h.group)(h.local)){counts.protected++;continue;}if(s.erase?h.chunk.original&&h.chunk.c.subarray(h.t*9,h.t*9+9).every((v,k)=>v===h.chunk.original[h.t*9+k]):C.sameFlat(h.chunk.c,h.t*9,s.k)){counts.same++;continue;}counts.allowed++;}if(!counts.visible)return 'Keine sichtbaren Dreiecke getroffen. Pinsel auf das Modell setzen.';return 'Keine Farbe geändert. '+counts.section+' angeschnitten · '+counts.protected+' geschützt · '+counts.same+' bereits Zielfarbe · '+counts.allowed+' weitere sichtbare Kandidaten. '+(counts.section?'Schnittebene etwas verschieben. ':'')+(counts.allowed?'Pinselradius/Kantenwinkel oder Ausgangsfarbbegrenzung prüfen.':'');}
function strokeCommit(selected,s,visibleProof=null){let visible=visibilityScope()?(visibleProof||captureVisible()):null,edits=[],total=0;for(let [g,ids] of selected){let by=new Map(),blocked=geoBlock(g);for(let t of ids){let hit=strokeChunk(g,t);if(!hit||blocked(t)||!editFaceAllowed(hit.c,hit.i,visible))continue;let {c,i}=hit,j=i*9;if(s.erase){if(!c.original)throw Error('Importfarben fehlen. Modell neu laden.');let equal=true;for(let v=0;v<9;v++)if(c.c[j+v]!==c.original[j+v]){equal=false;break;}if(equal)continue;}else if(C.sameFlat(c.c,j,s.k))continue;if(!by.has(c))by.set(c,[]);by.get(c).push(i);}for(let [c,ids] of by){let ix=Uint32Array.from(ids),old=new Uint8Array(ids.length*9),after=s.erase?new Uint8Array(ids.length*9):null;for(let n=0;n<ids.length;n++){let j=ids[n]*9;old.set(c.c.subarray(j,j+9),n*9);if(after)after.set(c.original.subarray(j,j+9),n*9);}edits.push({c,ix,old,after});total+=ids.length;}}
 if(!total)return 0;let bytes=total*(s.erase?22:13);if(bytes>budget)throw Error('Strich überschreitet Undo-Speicher. Kleineren Strich wählen.');let op={edits,k:s.k,bytes,total};commitColor(op);return total;}
async function strokeFinish(s){if(busy)return;busy=true;ui();let e=epoch;try{if(explodeAmount!==0)throw Error('Explosion zuerst auf 0 % setzen.');if(autoProtectionVisible)autoRestore();let pixels=captureStroke(s),viewKey=strokeViewKey();await readback();isAlive(e);let blockers=new Map();for(let g of groups)blockers.set(g,geoBlock(g));let coverage=s.gaps&&!s.erase?new Map():null,gaps=0;let lookup=id=>{let h=findFace(id);return h?{g:h.group,t:h.local}:null;},block=(g,t)=>blockers.get(g)(t),progress=x=>strokeStatus((s.detail?'Detailpinsel':'Pinselstrich')+' auswerten · '+Math.round(x*100)+' %');let selected=s.detail?await SB.collectDetail(pixels.data,pixels.w,pixels.h,pixels.points,pixels.r,lookup,block,progress,next):await SB.collect(pixels.data,pixels.w,pixels.h,pixels.points,pixels.r,lookup,g=>strokeGraph(g,s.angle),block,(g,t)=>{let hit=strokeChunk(g,t);return hit?C.faceKey(hit.c.c,hit.i):-1;},{same:s.same,coverage},progress,next);isAlive(e);let mirrorText='';
 if(coverage&&SB.completeGaps){let span=Math.max(...lastDims);for(const [g,ids] of selected){const footprint=coverage.get(g);if(!footprint?.size)continue;let graph=await strokeGraphData(g,s.cornerGaps?180:Math.min(s.angle,45));isAlive(e);
 const isTarget=t=>{let h=strokeChunk(g,t);return !!h&&C.sameFlat(h.c.c,h.i*9,s.k);};
 let extra=SB.completeGaps(graph,ids,footprint,isTarget,blockers.get(g),{faces:64,total:Math.max(0,2048-gaps),area:span*span*.000004});
 for(const t of extra)if(!ids.has(t)){ids.add(t);gaps++;}
 if(gaps>=2048)break;}}
 if(s.mirror&&selected.size){if(visibilityScope())throw Error('Spiegelung bei ausgeblendeten Flächen nicht möglich. Strich ohne Spiegelung wiederholen.');if(!S)throw Error('Spiegelmodul fehlt.');let span=Math.max(...lastDims),refs=[],gs=[];if(!Number.isFinite(s.offset)||Math.abs(s.offset)>50)throw Error('Ungültiger Spiegelebenenversatz.');for(let g of groups){if(hiddenParts.has(g.part))continue;let top=await topology(g),ids=selected.get(g),mask=ids?new Uint8Array(g.count):null;if(mask)for(let t of ids)mask[t]=1;refs.push(g);gs.push({xyz:top.xyz,idx:top.idx,mask,blocked:blockers.get(g)});}let r=await S.match(gs,{axis:s.axis,plane:center[s.axis]+span*s.offset/100,tolerance:span*s.tolerance/100,normalAngle:35,side:0,reciprocal:true},x=>strokeStatus('Strich spiegeln · '+Math.round(x*100)+' %'),next);let added=0;for(let i=0;i<refs.length;i++){let g=refs[i],mask=r.masks[i],dest=selected.get(g);for(let t=0;t<mask.length;t++)if(mask[t]){if(!dest){dest=new Set();selected.set(g,dest);}if(!dest.has(t)){dest.add(t);added++;}}}mirrorText='\nSpiegelung: '+added.toLocaleString('de-DE')+' zusätzliche Ziele · '+r.unmatched.toLocaleString('de-DE')+' Quellen ohne Zuordnung.';}
 isAlive(e);dirty=true;render();if(viewKey!==strokeViewKey())throw Error('Ansicht oder Schnitt während der Auswertung geändert. Strich verworfen.');if(s.mirror&&visibilityScope())throw Error('Sichtbegrenzung geändert. Strich ohne Spiegelung wiederholen.');let proof=visibilityScope()?HV.visibleIDs(pixels.data,tri).mask:null;let n=strokeCommit(selected,s,proof);if(n)strokeStatus(n.toLocaleString('de-DE')+' Dreiecke '+(s.erase?'auf Importfarbe zurückgesetzt.':'eingefärbt.')+' Ein Undo-Schritt.'+(gaps?' '+gaps.toLocaleString('de-DE')+' kleine Restdreiecke geschlossen.':'')+mirrorText);else strokeStatus(explainStroke(pixels,s)+mirrorText);
 }catch(err){strokeStatus('Pinselstrich fehlgeschlagen: '+err.message);}finally{busy=false;ui();}}

const EV=window.EditVisibility;
function strokeSurfaceAt(x,y){
 if(!gl||!tri||tri>=16777215||gl.isContextLost())return false;
 dirty=true;render();let r=canvas.getBoundingClientRect(),px=Math.floor((x-r.left)/r.width*canvas.width),py=canvas.height-1-Math.floor((y-r.top)/r.height*canvas.height);
 if(px<0||py<0||px>=canvas.width||py>=canvas.height)return false;
 let data=new Uint8Array(4),dither=gl.isEnabled(gl.DITHER),scissor=gl.isEnabled(gl.SCISSOR_TEST),blend=gl.isEnabled(gl.BLEND),box=scissor?gl.getParameter(gl.SCISSOR_BOX):null;
 try{gl.disable(gl.DITHER);gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);gl.scissor(px,py,1,1);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();gl.readPixels(px,py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Grafik-Hit-Test fehlgeschlagen.');let id=data[0]*65536+data[1]*256+data[2];return id>0&&id<=tri;}
 finally{pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);if(blend)gl.enable(gl.BLEND);gl.clearColor(.075,.105,.14,1);dirty=true;render();if(scissor){gl.enable(gl.SCISSOR_TEST);gl.scissor(...box);}}
}
function strokeShouldPaint(e){if(!EV)return false;try{return EV.canPaintGesture({active:strokeActive(),mode:$('strokeAction').value,button:e.button,shift:e.shiftKey,busy,navigating:pts.size>0},()=>strokeSurfaceAt(e.clientX,e.clientY));}catch(err){strokeStatus('Oberfläche nicht prüfbar · Navigation statt Farbstrich. '+err.message);return false;}}
function sectionFaceAllowed(c,i){if(clipAxis<0||clipPart!==null&&clipPart!==c.group.part)return true;return !!EV&&explodeAmount===0&&EV.insideTriangle(c.p,i,center,radius,clipAxis,clipNormal,clipValue,clipFlip);}
function editFaceAllowed(c,i,visible){return !hiddenFace(c.group,c.local+i)&&(!visible||!!visible[c.base+i])&&sectionFaceAllowed(c,i);}
function guardHistory(op){if(!visibilityScope())return;let v=captureVisible();for(let {c,ix} of op.edits)for(let i of ix)if(!editFaceAllowed(c,i,v))throw Error('Diese Farbänderung betrifft verdeckte oder angeschnittene Flächen. Zum Rückgängigmachen/Wiederholen zuerst die betroffenen Flächen einblenden.');}
function strokeViewKey(){return JSON.stringify([az,el,dist,orth,pan,focusPoint23,focusScale23,canvas.width,canvas.height,clipAxis,clipNormal,clipValue,clipFlip,clipPart,filterMode,filterRGB,explodeAmount,hiddenFaceCount,[...hiddenParts].sort(),$('hideStrict').checked]);}

function consume(e){e.preventDefault();e.stopImmediatePropagation();}
function strokePointer(e){return {x:e.clientX,y:e.clientY,pan:false,type:e.pointerType};}
canvas.addEventListener('pointerdown',e=>{
 // The paint capture handler owns the first touch. On a second touch transfer its
 // latest coordinates to the real camera map, then let this new down bubble normally.
 if(strokePointers.size){
  if(e.pointerType==='touch'&&[...strokePointers.values()].every(p=>p.type==='touch')){
   for(const [id,p] of strokePointers)pts.set(id,{x:p.x,y:p.y,pan:false});
   strokePointers.clear();tap=null;
   strokeCancel('Zwei Finger: Farbstrich verworfen · zoomen und verschieben.');
   return;
  }
  consume(e);strokePointers.set(e.pointerId,strokePointer(e));try{canvas.setPointerCapture(e.pointerId);}catch(_){}strokeCancel('Weitere Eingabe: Farbstrich verworfen.');return;
 }
 if(pts.size||!strokeShouldPaint(e))return;
 consume(e);strokePointers.set(e.pointerId,strokePointer(e));try{canvas.setPointerCapture(e.pointerId);}catch(_){}if(explodeAmount!==0){strokeStatus('Explosion zuerst auf 0 % setzen.');return;}if(autoProtectionVisible)autoRestore();let r=canvas.getBoundingClientRect();stroke={id:e.pointerId,rect:{width:r.width,height:r.height},points:[strokePoint(e,r)],radius:Number($('strokeRadius').value),erase:$('paintMode').value==='eraser',detail:detailMode(),cornerGaps:$('paintGapCorners').checked,k:parseInt($('paintColor').value.slice(1),16),angle:Number($('paintAngle').value),same:$('paintProtect').checked,gaps:!detailMode()&&$('strokeGapFill').checked,mirror:!detailMode()&&$('strokeMirror').checked,axis:Number($('strokeAxis').value),offset:Number($('strokeOffset').value),tolerance:Number($('strokeTol').value)};strokeStatus('Strich zeichnen · loslassen zum Anwenden.');strokeDraw();ui();},{capture:true,passive:false});
canvas.addEventListener('pointermove',e=>{if(!strokePointers.has(e.pointerId))return;consume(e);strokePointers.set(e.pointerId,strokePointer(e));if(stroke?.id===e.pointerId)strokeAdd(e);},{capture:true,passive:false});
canvas.addEventListener('pointerup',e=>{if(!strokePointers.has(e.pointerId))return;consume(e);strokePointers.delete(e.pointerId);if(stroke?.id===e.pointerId){strokeAdd(e);let s=stroke;stroke=null;strokeDraw();if(s)strokeFinish(s);else ui();}},{capture:true,passive:false});
for(let evt of ['pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>{if(!strokePointers.has(e.pointerId))return;e.stopImmediatePropagation();strokePointers.delete(e.pointerId);strokeCancel();},{capture:true});
canvas.addEventListener('wheel',e=>{if(stroke){consume(e);strokeCancel('Zoom während Strich: verworfen.');}},{capture:true,passive:false});
for(let b of document.querySelectorAll('[data-view],#fit,#ortho,#section2,#clipAxis2,#clipSlide,#clipFlip,#clipReset,#clipScope,#clipDistance,#sectionYaw,#sectionYawNum,#sectionTilt,#sectionTiltNum, #sectionAngleReset,#sectionYawReset,#sectionTiltReset,#dockToggle,#dockClose,#explode2,#partsAll,#partsNone,#colorChoice,#colorMode,#paint3,#measure2,#geoStart,#autoAnalyze,#file,#fileB,#demo,#viewA,#viewB'))for(let ev of ['click','input','change'])b.addEventListener(ev,()=>strokeCancel('Ansicht oder Werkzeug geändert. Strich verworfen.'),{capture:true});
window.addEventListener('resize',()=>{if(!stroke)return;let r=canvas.getBoundingClientRect();if(Math.abs(r.width-stroke.rect.width)>.5||Math.abs(r.height-stroke.rect.height)>.5)strokeCancel('Ansicht geändert. Strich verworfen.');});
$('paintMode').onchange=()=>{smartClear(!smartMode());strokeCancel();if(smartMode()){sample=false;magPick='';$('autoSeedMode').checked=false;$('autoProtectMode').value='off';$('autoPanel').open=false;smartStatus('Automatisches Färben: Oberfläche anfahren, Mausrad für Auswahlstufe.');}if(!strokeMode())strokeGraphCache=null;if(photoProposal){$('paintMode').value='photo';photoStatus('Fotovorschau zuerst übernehmen oder verwerfen.');}else if(photoMode()){sample=false;magPick='';$('autoSeedMode').checked=false;$('autoProtectMode').value='off';}else{photoAction='';photoPending=null;}dirty=true;ui();};$('strokeAction').onchange=()=>{strokeCancel();strokeStatus($('strokeAction').value==='draw'?'Auf dem Modell malen, im Hintergrund drehen.':'Navigation aktiv: drehen und zoomen, ohne zu malen.');};$('strokeRadius').oninput=strokeUI;$('strokeMirror').onchange=()=>{strokeUI();if($('strokeMirror').checked)strokeStatus('Spiegelung aktiv: beide Seiten werden beim Loslassen bearbeitet.');};


const PP=window.PhotoProjection;
let photoImage=null,photoToken=0,photoPairs=[],photoPending=null,photoAction='',photoCal=null,photoIds=null,photoMaskPixels=null,photoProposal=null;
const photoSettings=['photoFile','photoClear','photoCamera','photoPoint','photoUndoPoint','photoResetPoints','photoFit','photoMask','photoDist','photoMargin','photoConsensus','photoPixels','photoConfirmFit',...Array.from({length:4},(_,i)=>['photoUse'+i,'photoTarget'+i,'photoSample'+i,'photoPick'+i]).flat()];
function photoMode(){return $('paintMode').value==='photo';}
function photoStatus(s){$('photoStatus').textContent=s;}
function photoUI(){let mode=photoMode(),active=mode&&enabled&&!!tri&&!busy&&!geoEnabled&&!autoProposal&&!!PP&&!stroke,locked=!!photoProposal;$('photoPanel').hidden=!mode||geoEnabled;for(let id of photoSettings)$(id).disabled=!active||locked;$('photoFile').disabled=!active||locked;$('photoPoint').disabled=!active||locked||!photoImage;$('photoFit').disabled=!active||locked||!photoImage||!!photoPending||photoPairs.length<($('photoCamera').value==='affine'?4:6);$('photoAnalyze').disabled=!active||locked||!photoCal||!photoIds||!$('photoConfirmFit').checked;$('photoView').disabled=!active||!locked;$('photoApply').disabled=!active||!locked;$('photoDiscard').disabled=!active||!locked;$('photoPoint').setAttribute('aria-pressed',String(photoAction==='model'));for(let i=0;i<4;i++)$('photoPick'+i).setAttribute('aria-pressed',String(photoAction==='sample'+i));if(mode&&!PP)photoStatus('Projektionsmodul fehlt. Webseite neu laden.');if(mode){for(let id of ['paintRadius','paintAngle','paintProtect','paintSample','geoStart','autoAnalyze'])$(id).disabled=true;}if(locked)for(let id of ['paintMode','paintColor','paintPreset','paintUndo','paintRedo','paintSave','geoStart','paintSample'])$(id).disabled=true;}
function photoInvalidate(){photoCal=null;photoIds=null;photoMaskPixels=null;$('photoConfirmFit').checked=false;$('photoFitRead').textContent='';}
function photoReset(clearImage=true){photoToken++;photoPairs=[];photoPending=null;photoAction='';photoProposal=null;photoInvalidate();if(clearImage){photoImage=null;$('photoCanvas').hidden=true;$('photoCanvas').width=$('photoCanvas').height=1;}$('photoPointRead').textContent='0 Punktpaare';$('photoPointOverlay').replaceChildren();photoStatus('Foto lokal laden. Keine Daten werden hochgeladen.');}
function photoRenderImage(){let cv=$('photoCanvas');if(!photoImage){cv.hidden=true;return;}cv.hidden=false;let ctx=cv.getContext('2d',{willReadFrequently:true});if(cv.width!==photoImage.width||cv.height!==photoImage.height){cv.width=photoImage.width;cv.height=photoImage.height;}ctx.putImageData(photoImage,0,0);let w=cv.width,h=cv.height;if($('photoMask').checked&&photoMaskPixels)ctx.putImageData(photoMaskPixels,0,0);
 const mark=(x,y,n,col)=>{ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fillStyle=col;ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.5;ctx.stroke();ctx.font='bold 14px system-ui';ctx.fillStyle='#fff';ctx.strokeStyle='#111';ctx.lineWidth=3;ctx.strokeText(String(n),x+7,y-6);ctx.fillText(String(n),x+7,y-6);};
 for(let i=0;i<photoPairs.length;i++){let p=photoPairs[i],x=(p.uv[0]+1)*w/2,y=(1-p.uv[1])*h/2;mark(x,y,i+1,'#00a994');if(photoCal){let q=PP.project(photoCal.P,p.p),xx=(q.u+1)*w/2,yy=(1-q.v)*h/2;ctx.strokeStyle='#ff394e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(xx-5,yy-5);ctx.lineTo(xx+5,yy+5);ctx.moveTo(xx-5,yy+5);ctx.lineTo(xx+5,yy-5);ctx.stroke();}}}
function photoPointsInfo(){ $('photoPointRead').textContent=photoPairs.length+' Punktpaare'+(photoPending?' · Foto-Punkt '+(photoPairs.length+1)+' fehlt':'');photoRenderImage();dirty=true;photoUI();}
function photoCanvasXY(e){let c=$('photoCanvas'),r=c.getBoundingClientRect(),s=Math.min(r.width/c.width,r.height/c.height);return [(e.clientX-r.left-(r.width-c.width*s)/2)/s,(e.clientY-r.top-(r.height-c.height*s)/2)/s];}
$('photoFile').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f||busy||photoProposal)return;photoReset();let token=++photoToken,url=URL.createObjectURL(f);try{let im=new Image();im.src=url;await im.decode();if(token!==photoToken)return;let cv=$('photoCanvas'),scale=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight));cv.width=Math.max(1,Math.round(im.naturalWidth*scale));cv.height=Math.max(1,Math.round(im.naturalHeight*scale));let ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,cv.width,cv.height);photoImage=ctx.getImageData(0,0,cv.width,cv.height);photoStatus('Foto geladen · '+cv.width+' × '+cv.height+' px. Modellpunkt setzen, dann denselben Punkt im Foto antippen.');photoPointsInfo();}catch(err){photoStatus('Foto konnte nicht geladen werden: '+err.message);}finally{URL.revokeObjectURL(url);photoUI();}};
$('photoClear').onclick=()=>{if(busy||photoProposal)return;photoReset();photoUI();};
$('photoPoint').onclick=()=>{if(busy||!photoImage||photoProposal)return;if(photoPending){photoPending=null;photoAction='';}else photoAction=photoAction==='model'?'':'model';photoStatus(photoAction==='model'?'Eindeutigen Punkt auf dem 3D-Modell antippen.':'Punktmodus beendet.');photoPointsInfo();};
$('photoUndoPoint').onclick=()=>{if(photoPending)photoPending=null;else photoPairs.pop();photoAction='';photoInvalidate();photoPointsInfo();};
$('photoResetPoints').onclick=()=>{photoPairs=[];photoPending=null;photoAction='';photoInvalidate();photoPointsInfo();};
$('photoCamera').onchange=()=>{photoInvalidate();photoRenderImage();photoUI();};
$('photoMask').onchange=photoRenderImage;$('photoConfirmFit').onchange=photoUI;
for(let id of ['photoDist','photoMargin'])$(id).oninput=e=>$(id+'Read').textContent=e.target.value;
for(let i=0;i<4;i++)$('photoPick'+i).onclick=()=>{if(!photoImage){photoStatus('Zuerst Referenzfoto öffnen.');return;}if(photoPending){photoStatus('Zuerst das aktuelle Punktpaar abschließen.');return;}photoAction='sample'+i;photoStatus('Gewünschten Farbton im Foto antippen.');photoUI();};
$('photoCanvas').onclick=e=>{if(busy||!photoMode()||!enabled||!photoImage||photoProposal)return;let [x,y]=photoCanvasXY(e),w=photoImage.width,h=photoImage.height;if(x<0||y<0||x>=w||y>=h)return;if(photoPending){photoPairs.push({p:photoPending,uv:[2*x/w-1,1-2*y/h]});photoPending=null;photoAction='';photoInvalidate();photoStatus('Punktpaar '+photoPairs.length+' gesetzt. Nächsten Modellpunkt wählen.');photoPointsInfo();return;}if(photoAction.startsWith('sample')){let k=Number(photoAction.slice(6)),sum=[0,0,0],n=0;for(let j=Math.max(0,Math.floor(y)-2);j<=Math.min(h-1,Math.floor(y)+2);j++)for(let i=Math.max(0,Math.floor(x)-2);i<=Math.min(w-1,Math.floor(x)+2);i++){let p=(j*w+i)*4;if(photoImage.data[p+3]<240)continue;for(let c=0;c<3;c++)sum[c]+=photoImage.data[p+c];n++;}if(n){let rgb=sum.map(v=>Math.round(v/n));$('photoSample'+k).value='#'+C.hex(C.key(...rgb));photoStatus('Fotofarbprobe #'+C.hex(C.key(...rgb))+' aufgenommen.');}photoAction='';photoUI();}};
function photoHit(x,y){if(photoAction!=='model'){photoStatus(photoPending?'Jetzt denselben Punkt im Referenzfoto antippen.':'„Modellpunkt setzen“ wählen oder Modell drehen.');return;}if(photoPairs.length>=24){photoStatus('Maximal 24 Punktpaare.');return;}let p=pickPoint(x,y);if(!p){photoStatus('Keine sichtbare Oberfläche getroffen.');return;}photoPending=p.map((v,i)=>(v-center[i])/radius);photoAction='';photoInvalidate();photoStatus('Punkt '+(photoPairs.length+1)+' am Modell gesetzt. Denselben Punkt im Foto antippen.');photoPointsInfo(); }
function photoDrawPoints(){let svg=$('photoPointOverlay');svg.replaceChildren();if(!enabled||!photoMode()||!lastMVP||!tri||explodeAmount!==0)return;let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;svg.setAttribute('viewBox','0 0 '+w+' '+h);let pts=photoPairs.map(x=>x.p);if(photoPending)pts.push(photoPending);for(let i=0;i<pts.length;i++){let v=[...pts[i],1],q=[0,0,0,0];for(let j=0;j<4;j++)for(let k=0;k<4;k++)q[j]+=lastMVP[k*4+j]*v[k];if(q[3]<=0||Math.abs(q[0]/q[3])>1||Math.abs(q[1]/q[3])>1)continue;let x=(q[0]/q[3]+1)*w/2,y=(1-q[1]/q[3])*h/2,c=document.createElementNS('http://www.w3.org/2000/svg','circle'),t=document.createElementNS('http://www.w3.org/2000/svg','text');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',6);c.style.fill=i===photoPairs.length?'#ffd24b':'#00a994';c.style.stroke='#fff';t.setAttribute('x',x+8);t.setAttribute('y',y-7);t.textContent=String(i+1);svg.append(c,t);}}
function photoRenderIds(matrix,w,h){if(!gl||gl.isContextLost())throw Error('WebGL nicht verfügbar.');let fb=gl.createFramebuffer(),tex=gl.createTexture(),depth=gl.createRenderbuffer(),dither=gl.isEnabled(gl.DITHER),scissor=gl.isEnabled(gl.SCISSOR_TEST),blend=gl.isEnabled(gl.BLEND);try{gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.bindRenderbuffer(gl.RENDERBUFFER,depth);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Foto-Grafikpuffer nicht verfügbar.');gl.disable(gl.DITHER);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(prog);gl.uniformMatrix4fv(loc.uMVP,false,matrix);gl.uniform3fv(loc.uCenter,center);gl.uniform1f(loc.uScale,1/radius);gl.uniform1i(loc.uClipAxis,-1);gl.uniform1i(loc.uFilterMode,0);gl.uniform1i(loc.uPickAxis,3);gl.uniform3fv(loc.uPartOffset,[0,0,0]);for(let m of meshes){gl.uniform1ui(loc.uFaceBase,m.faceBase);gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);}gl.bindVertexArray(null);let data=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Projektions-Grafikpuffer konnte nicht gelesen werden.');return data;}finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindRenderbuffer(gl.RENDERBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.deleteFramebuffer(fb);gl.deleteTexture(tex);gl.deleteRenderbuffer(depth);if(dither)gl.enable(gl.DITHER);if(scissor)gl.enable(gl.SCISSOR_TEST);if(blend)gl.enable(gl.BLEND);gl.clearColor(.075,.105,.14,1);dirty=true;render();}}
async function photoFit(){if(visibilityScope()){photoStatus('Zuerst alles einblenden und Sichtbegrenzung deaktivieren.');return;}if(busy||photoProposal||!photoImage||photoPending)return;busy=true;ui();try{photoInvalidate();if(explodeAmount!==0||clipAxis>=0||filterMode!==0||hiddenParts.size)throw Error('Vor Kalibrierung alle Teile/Farben einblenden, Schnitt und Explosion ausschalten.');let viewEye=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)],w=photoImage.width,h=photoImage.height,cal=PP.calibrate(photoPairs,w,h,$('photoCamera').value);if(cal.rms>Math.hypot(w,h)*.015||cal.max>Math.hypot(w,h)*.035)throw Error('Punktabweichung zu groß: RMS '+cal.rms.toFixed(1)+' px, Maximum '+cal.max.toFixed(1)+' px. Punktpaare korrigieren.');await readback();let near=Infinity,far=-Infinity;for(let c of chunks){for(let i=0;i<c.p.length;i+=3){let d=1+cal.P[2][0]*(c.p[i]-center[0])/radius+cal.P[2][1]*(c.p[i+1]-center[1])/radius+cal.P[2][2]*(c.p[i+2]-center[2])/radius;if(d<near)near=d;if(d>far)far=d;}await next();}if(cal.mode==='perspective'&&near<=.002)throw Error('Kamera liegt im Modell oder hinter Teilen. Andere Punkte verwenden.');let matrix=PP.clipMatrix(cal,Math.max(.001,near*.98),far*1.02+.002,viewEye);photoStatus('Modellkontur aus kalibrierter Kamera berechnen …');let ids=photoRenderIds(matrix,w,h),img=new ImageData(new Uint8ClampedArray(photoImage.data),w,h),hit=(x,y)=>{if(x<0||y<0||x>=w||y>=h)return false;let i=((h-1-y)*w+x)*4;return !!(ids[i]||ids[i+1]||ids[i+2]);};let visible=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!hit(x,y))continue;visible++;let i=(y*w+x)*4;if(!hit(x-1,y)||!hit(x+1,y)||!hit(x,y-1)||!hit(x,y+1)){img.data[i]=0;img.data[i+1]=255;img.data[i+2]=190;}else{img.data[i]=Math.round(img.data[i]*.87);img.data[i+1]=Math.round(img.data[i+1]*.87+255*.13);img.data[i+2]=Math.round(img.data[i+2]*.87+190*.13);}}if(!visible)throw Error('Keine sichtbare Geometrie in der kalibrierten Aufnahme.');photoCal=cal;photoIds=ids;photoMaskPixels=img;$('photoFitRead').textContent='RMS '+cal.rms.toFixed(1)+' px · Max. '+cal.max.toFixed(1)+' px · '+visible.toLocaleString('de-DE')+' Modellpixel';photoRenderImage();photoStatus('Kalibrierung berechnet. Kontur im Foto prüfen und bestätigen.');}catch(e){photoInvalidate();photoRenderImage();photoStatus('Kalibrierung fehlgeschlagen: '+e.message);}finally{busy=false;ui();}}
function photoPreview(){autoRestore();if(!photoProposal||$('photoView').value==='original')return;let mode=$('photoView').value;for(let e of photoProposal.edits){let tmp=e.c.c.slice();for(let i=0;i<e.ix.length;i++){let j=e.ix[i]*9,k=mode==='marked'?(C.faceKey(e.c.c,e.ix[i])===0xff00ff?0xffff00:0xff00ff):e.keys[i];C.flatColor(tmp,j,k);}autoDisplayed.add(e.c);upload({...e.c,c:tmp});}dirty=true;}
function photoPaletteValues(){let a=[];for(let i=0;i<4;i++)if($('photoUse'+i).checked)a.push({target:parseInt($('photoTarget'+i).value.slice(1),16),sample:C.rgb(parseInt($('photoSample'+i).value.slice(1),16))});return a;}
async function photoAnalyze(){if(visibilityScope()){photoStatus('Zuerst alles einblenden und Sichtbegrenzung deaktivieren.');return;}if(busy||photoProposal||!photoCal||!photoIds||!$('photoConfirmFit').checked)return;busy=true;ui();try{await readback();let palette=photoPaletteValues();if(palette.length<2)throw Error('Mindestens zwei aktive Fotofarben wählen.');let blockers=new Map(groups.map(g=>[g,geoBlock(g)])),r=await PP.vote(photoIds,photoImage.data,photoImage.width,photoImage.height,tri,palette,{maxDistance:Number($('photoDist').value),margin:Number($('photoMargin').value),minPixels:Number($('photoPixels').value),consensus:Number($('photoConsensus').value),blocked:t=>{let h=findFace(t);return !h||blockers.get(h.group)(h.local);}},x=>photoStatus('Fotofarben auswerten · '+Math.round(x*100)+' %'),next),by=new Map(),total=0;
 for(let p of r.proposals){let h=findFace(p.t);if(!h||C.sameFlat(h.chunk.c,h.t*9,p.k))continue;if(!by.has(h.chunk))by.set(h.chunk,[]);by.get(h.chunk).push({i:h.t,k:p.k});total++;if(total*17>budget)throw Error('Zu viele Änderungen für Undo-Speicher. Strengere Einstellungen wählen.');}
 let stats=r.observed.toLocaleString('de-DE')+' sichtbare Dreiecke · '+r.uncertain.toLocaleString('de-DE')+' unsichere · '+r.protectedCount.toLocaleString('de-DE')+' geschützte Farbkandidaten\n'+total.toLocaleString('de-DE')+' tatsächliche Farbänderungen; '+(tri-r.observed).toLocaleString('de-DE')+' Dreiecke ohne sichtbare Pixel.';
 if(!total){photoStatus(stats+'\nKeine Änderung vorgeschlagen.');return;}let edits=[];for(let [c,a] of by){let ix=new Uint32Array(a.length),keys=new Uint32Array(a.length),old=new Uint8Array(a.length*9);a.forEach((v,i)=>{ix[i]=v.i;keys[i]=v.k;old.set(c.c.subarray(v.i*9,v.i*9+9),i*9);});edits.push({c,ix,keys,old});}photoProposal={edits,bytes:total*17,total};$('photoView').value='marked';filterMode=0;$('colorMode').value='0';showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');photoPreview();photoStatus(stats+'\nOriginal / Markierung / Fotofarbe prüfen. Übernahme ändert nur diese Farben.');}catch(e){try{autoRestore();}catch(_){}photoProposal=null;photoStatus('Farbprojektion fehlgeschlagen: '+e.message);}finally{busy=false;ui();}}
function photoDiscard(){if(busy||!photoProposal)return;autoRestore();photoProposal=null;photoStatus('Vorschläge verworfen. Modellfarben unverändert.');ui();}
function photoApply(){if(visibilityScope()){photoStatus('Zuerst alles einblenden und Sichtbegrenzung deaktivieren.');return;}if(busy||!photoProposal)return;if(!confirm(photoProposal.total.toLocaleString('de-DE')+' Farbänderungen übernehmen?'))return;try{autoRestore();let op=photoProposal;commitColor(op);photoProposal=null;photoStatus(op.total.toLocaleString('de-DE')+' Dreiecke eingefärbt. Ein Undo-Schritt; 3MF-Export verfügbar.');}catch(e){photoStatus('Übernahme fehlgeschlagen: '+e.message);}ui();}
$('photoFit').onclick=photoFit;$('photoAnalyze').onclick=photoAnalyze;$('photoView').onchange=()=>{try{photoPreview();}catch(e){photoStatus(e.message);}};$('photoApply').onclick=photoApply;$('photoDiscard').onclick=photoDiscard;


let preparedExport=null,exportOriginalPalette=[];
function exportStatus(s){$('exportState').textContent=s;}
function resetExport(message='Modell oder Farben geändert. Neue 3MF erzeugen.'){if(preparedExport){URL.revokeObjectURL(preparedExport.url);preparedExport=null;}$('exportDownload').removeAttribute('href');$('exportReady').hidden=true;$('exportShare').hidden=true;exportStatus(message);}
function exportUI(){let pending=!!autoProposal||!!photoProposal||geoPending(),off=busy||!enabled||!tri||pending||!!stroke||!window.Safe3MF;$('exportPrepare').disabled=off;$('exportMode').disabled=off;if($('exportGeometry'))$('exportGeometry').disabled=off;if(!window.Safe3MF)exportStatus('Exportmodul fehlt. Webseite neu laden.');else if(pending&&!preparedExport)exportStatus('Vorschau oder Flächenauswahl zuerst übernehmen oder verwerfen.');else if(!tri&&!preparedExport&&!busy)exportStatus('Modell öffnen, dann 3MF erzeugen.');}
function setPreparedExport(result,name){resetExport('');let url=URL.createObjectURL(result.blob);preparedExport={url,blob:result.blob,name};let a=$('exportDownload');a.href=url;a.download=name;$('exportReady').hidden=false;let share=false;try{if(typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&typeof File!=='undefined')share=navigator.canShare({files:[new File([result.blob],name,{type:'model/3mf'})]});}catch(_){}$('exportShare').hidden=!share;exportStatus('Datei erzeugt: '+name+'\n'+(result.blob.size/1048576).toFixed(1)+' MiB · '+result.triangles.toLocaleString('de-DE')+' Dreiecke · '+result.colors+' Farben · '+(result.bambu?'Bambu-Farbmarkierungen + Standardfarben':'Standard-Materialfarben')+(result.compressed?' · komprimiert':' · unkomprimiert')+'\nJetzt herunterladen oder teilen.');}
$('exportDownload').addEventListener('click',()=>{if(preparedExport)exportStatus('Download angefordert. Bitte in „Dateien“ bzw. im Download-Ordner kontrollieren. Die Datei bleibt hier verfügbar.');});
$('exportShare').onclick=()=>{if(!preparedExport)return;try{let f=new File([preparedExport.blob],preparedExport.name,{type:'model/3mf'});navigator.share({files:[f],title:preparedExport.name}).then(()=>exportStatus('Datei an das Teilen-Menü übergeben. Bitte Speicherort kontrollieren.')).catch(e=>{if(e.name!=='AbortError')exportStatus('Teilen fehlgeschlagen: '+e.message+' · Download weiterhin verfügbar.');});}catch(e){exportStatus('Teilen fehlgeschlagen: '+e.message+' · Download weiterhin verfügbar.');}};
$('exportMode').onchange=()=>resetExport('Exportformat geändert. Neue 3MF erzeugen.');


const HV=window.FaceVisibility;
let hiddenFaceCount=0,hideHistory=[],hideHistoryBytes=0,hideOnly=false;
function hideRestricted(){return hiddenFaceCount>0||hiddenParts.size>0||clipAxis>=0||filterMode!==0;}
function visibilityScope(){return hideRestricted()||$('hideStrict').checked;}
function hiddenFace(g,t){return hiddenParts.has(g.part)||!!g.hiddenFaces?.[t];}
function hideStatus(s){$('hideStatus').textContent=s;}
function visibilityChanged(){localSurface?.scopeChanged();if(smartResult||smartRunning)smartKeep();if(!tri||busy)return;dirty=true;ui();}
function visibilityText(){return hiddenFaceCount.toLocaleString('de-DE')+' ausgeblendete Dreiecke · '+hiddenParts.size+' ausgeblendete Objektgruppen'+(visibilityScope()?' · Nur sichtbare Flächen färbbar.':' · Normale Auswahl.');}
function hideUI(){let pending=!!autoProposal||!!photoProposal,off=busy||!tri||pending||!!stroke;let canSelect=geoEnabled&&geoPending()&&!geoDrawing;$('hideOpen').disabled=off||!HV;$('hideOpen').setAttribute('aria-pressed',String(hiddenFaceCount>0||hideOnly));$('hidePick').disabled=off||!geoEnabled||!HV;$('hidePick').setAttribute('aria-pressed',String(hideOnly));$('hidePick').textContent=hideOnly?'Ausblendauswahl beenden':'Ausblendauswahl starten';if(hideOnly){$('geoApply').disabled=true;$('geoProtect').disabled=true;$('symRun').disabled=true;}$('hideAll').disabled=off||!hideRestricted();$('hideSelected').disabled=off||!canSelect||!HV;$('hideQuick').disabled=off||!canSelect||!HV;$('viewQuick').hidden=!canSelect||off||!HV;$('viewHide').disabled=off;$('viewIsolate').disabled=off;$('viewPaint').disabled=off||!canSelect||sectionPicking;$('viewBrush').disabled=off||sectionPicking;$('directPaint').disabled=off||sectionPicking||!enabled;for(let id of ['clipAxis2','clipSlide','clipFlip','clipReset','clipLess','clipMore'])$(id).disabled=!canAdjustClip();$('hideIsolate').disabled=off||!canSelect||!HV;$('hideUndo').disabled=off||!hideHistory.length;$('hideStrict').disabled=off;if(!HV)hideStatus('Sichtbarkeitsmodul fehlt. Webseite neu laden.');else if(visibilityScope()){ $('autoAnalyze').disabled=true;$('photoFit').disabled=true;$('photoAnalyze').disabled=true;$('photoApply').disabled=true;$('autoApply').disabled=true;$('autoOnly').disabled=true;$('symRun').disabled=true;$('strokeMirror').disabled=true;if($('strokeMirror').checked){$('strokeMirror').checked=false;$('strokeMirrorOptions').hidden=true;} }
 if(HV&&!busy)hideStatus(visibilityText()+(hideOnly?'\nAusblendauswahl aktiv – auch geschützte Flächen auswählen, ohne ihre Farben zu ändern.':'')+(visibilityScope()?'\nGlobale Korrektur, Fotoprojektion und Spiegeln erst nach Einblenden bzw. Ausschalten der Zusatzbegrenzung.':'\nGeometrische Auswahl oder Lasso verwenden, dann ausblenden.'));}
function hideReset(){sectionReset();clipDragState=null;clipDragInfo=null;$('clipHandle').hidden=true;$('clipGuideOverlay').replaceChildren();hideOnly=false;hiddenFaceCount=0;hideHistory=[];hideHistoryBytes=0;$('hideStrict').checked=false;hideStatus('Flächen geometrisch oder per Lasso auswählen, dann ausblenden.');}
function uploadHidden(g,mask){for(let c of g.chunks){let m=c.m,arr=HV.vertexMask(mask,c.local,c.n);gl.bindVertexArray(m.vao);if(arr){if(!m.hide)m.hide=gl.createBuffer();if(!m.hide)throw Error('Kein GPU-Speicher für Sichtbarkeit.');gl.bindBuffer(gl.ARRAY_BUFFER,m.hide);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(loc.hide);gl.vertexAttribPointer(loc.hide,1,gl.UNSIGNED_BYTE,false,0,0);}else{gl.disableVertexAttribArray(loc.hide);gl.vertexAttrib1f(loc.hide,0);if(m.hide){gl.deleteBuffer(m.hide);m.hide=null;}}gl.bindVertexArray(null);if(gl.getError()!==gl.NO_ERROR)throw Error('Sichtbarkeitsmaske konnte nicht geladen werden.');}g.hiddenFaces=mask;}
function recalcHidden(){hiddenFaceCount=0;for(let g of groups||[])hiddenFaceCount+=HV.count(g.hiddenFaces);dirty=true;}
function updateHidden(changes){let done=[];try{for(let x of changes){done.push(x);uploadHidden(x.g,x.next);}}catch(e){for(let x of done)try{uploadHidden(x.g,x.old);}catch(_){}recalcHidden();throw e;}recalcHidden();}
function hideSelection(mode){if(busy||!geoEnabled||!geoPending()||autoProposal||photoProposal||!HV)return;try{let changes=[],n=0;for(let g of groups){if(hiddenParts.has(g.part))continue;let selection=geoMasks.get(g);if(mode==='hide'&&!selection)continue;let result=HV.change(g.hiddenFaces,selection,g.count,mode);if(!result.changed)continue;n+=result.changed;changes.push({g,old:g.hiddenFaces||null,next:result.mask});}if(!n){hideStatus('Keine zusätzliche Fläche zum Ausblenden.');return;}if(mode==='isolate'&&!confirm('Nur die gewählten Flächen zeigen? Andere eingeblendete Flächen werden vorübergehend ausgeblendet.'))return;autoRestore();updateHidden(changes);let bytes=changes.reduce((n,x)=>n+(x.old?.byteLength||0)+64,0);while(hideHistory.length&&(hideHistory.length>=8||hideHistoryBytes+bytes>32*1024*1024))hideHistoryBytes-=hideHistory.shift().bytes;if(bytes<=32*1024*1024){hideHistory.push({changes:changes.map(x=>({g:x.g,old:x.old})),bytes});hideHistoryBytes+=bytes;}hideOnly=false;geoClear();resetMeasure();hideStatus(visibilityText()+'\n'+n.toLocaleString('de-DE')+' Dreiecke neu ausgeblendet.');}catch(e){hideStatus('Ausblenden fehlgeschlagen: '+e.message);}}
function hideUndo(){if(busy||!hideHistory.length||autoProposal||photoProposal)return;if(geoPending()&&!confirm('Aktuelle Flächenauswahl verwerfen und letztes Ausblenden zurücknehmen?'))return;try{if(geoPending())geoClear();let h=hideHistory[hideHistory.length-1],changes=h.changes.map(x=>({g:x.g,old:x.g.hiddenFaces||null,next:x.old}));updateHidden(changes);hideHistory.pop();hideHistoryBytes-=h.bytes;resetMeasure();ui();hideStatus(visibilityText()+'\nLetztes Ausblenden zurückgenommen.');}catch(e){hideStatus(e.message);}}
function hideAll(){if(busy||!tri||autoProposal||photoProposal||stroke)return;if(geoPending()&&!confirm('Aktuelle Flächenauswahl verwerfen und alles einblenden?'))return;try{if(geoPending())geoClear();let changes=(groups||[]).filter(g=>g.hiddenFaces).map(g=>({g,old:g.hiddenFaces,next:null}));updateHidden(changes);hideHistory=[];hideHistoryBytes=0;hiddenParts.clear();$('partList').querySelectorAll('input').forEach(x=>x.checked=true);filterMode=0;$('colorMode').value='0';stopClip();resetMeasure();dirty=true;ui();hideStatus(visibilityText()+'\nAlle ausgeblendeten Flächen wieder eingeblendet.');}catch(e){hideStatus(e.message);}}
function hideOpen(){if(busy||!tri||autoProposal||photoProposal||stroke)return;if(!enabled)toggle();if(photoMode()){$('paintMode').value='brush';$('paintMode').onchange();}if(!geoEnabled)geoActivate();if(!geoEnabled)return;hideOnly=true;showPanel('paintPanel',true);$('geoPanel').open=true;$('hidePanel').open=true;ui();dockOpen('geoPanel');}
$('hidePick').onclick=()=>{if(busy||!geoEnabled)return;if(hideOnly&&geoPending()&&!confirm('Aktuelle Ausblendauswahl verwerfen?'))return;if(hideOnly&&geoPending())geoClear();hideOnly=!hideOnly;ui();};$('hideOpen').onclick=hideOpen;$('hideAll').onclick=hideAll;$('hideSelected').onclick=()=>hideSelection('hide');$('hideIsolate').onclick=()=>hideSelection('isolate');$('hideUndo').onclick=hideUndo;$('hideStrict').onchange=()=>{ui();};
function captureVisible(){if(!window.VisibleReadback||!gl||gl.isContextLost())throw Error('Sichtbarkeitsprüfung nicht verfügbar. Webseite neu laden.');dirty=true;render();let w=canvas.width,h=canvas.height,dither=gl.isEnabled(gl.DITHER),scissor=gl.isEnabled(gl.SCISSOR_TEST),blend=gl.isEnabled(gl.BLEND);try{gl.disable(gl.DITHER);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();return window.VisibleReadback.readVisible(w,h,tri,(x,y,ww,hh,data)=>{gl.readPixels(x,y,ww,hh,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Sichtbare Dreiecke konnten nicht geprüft werden (Grafik-Readback).');},Math.max(w*4,4*1024*1024)).mask;}finally{pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);if(blend)gl.enable(gl.BLEND);gl.clearColor(.075,.105,.14,1);dirty=true;render();if(scissor)gl.enable(gl.SCISSOR_TEST);}}
// Shared final edit guard: 0=allowed, 1=protected, 2=cut, 3=not visible.
function colorFaceGate(c,i,visible,mask){
 if(mask?.[c.local+i]||(autoLocked.size&&autoLocked.has(C.faceKey(c.c,i))))return 1;
 if(!sectionFaceAllowed(c,i))return 2;
 if(hiddenFace(c.group,c.local+i)||(visible&&!visible[c.base+i]))return 3;
 return 0;
}
function limitVisible(entries,visible){let out=[],skipped=0,cut=0,protectedCount=0;for(let [c,ids] of entries){let selected=[],mask=autoProtection.get(c.group);for(let i of ids){const gate=colorFaceGate(c,i,visible,mask);if(gate){skipped++;if(gate===1)protectedCount++;if(gate===2)cut++;continue;}selected.push(i);}if(selected.length)out.push([c,selected]);}return {entries:out,skipped,cut,protectedCount};}


const CD=window.ClipDrag;
let clipDragState=null,clipDragInfo=null;
function canAdjustClip(){return !!tri&&!busy&&!stroke&&!autoProposal&&!photoProposal&&!geoDrawing;}
function drawClip(){let svg=$('clipGuideOverlay'),handle=$('clipHandle');svg.replaceChildren();if(!CD||!tri||clipAxis<0||sectionPicking||(clipAxis===3&&!surfacePlane)||!$('clipGuide').checked||!lastMVP){handle.hidden=true;clipDragInfo=null;hideAngleGizmo();return;}let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h){handle.hidden=true;hideAngleGizmo();return;}svg.setAttribute('viewBox','0 0 '+w+' '+h);let half=lastDims.map(x=>x/(2*radius)),surface=clipAxis===3&&surfacePlane,pts=surface?SS.polygon(surface,surface.offset,half).map(p=>CD.project(lastMVP,p,w,h)):CD.plane(lastMVP,clipAxis,clipValue,half,w,h),info=surface?SS.screenAxis(surface,lastMVP,w,h,CD):CD.axis(lastMVP,clipAxis,half[clipAxis],w,h),centerP=surface?SS.at(surface,surface.offset):[0,0,0];if(!surface)centerP[clipAxis]=clipValue;let pos=CD.project(lastMVP,centerP,w,h);const el=(tag,attrs)=>{let x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(let k in attrs)x.setAttribute(k,attrs[k]);svg.append(x);return x;};
 if(pts.every(Boolean))el('polygon',{points:pts.map(p=>p.x+','+p.y).join(' '),fill:'#70c8ff','fill-opacity':'.065',stroke:'#70c8ff','stroke-width':'1.5','stroke-dasharray':'7 5'});
 let usable=info&&pos&&pos.x>=26&&pos.x<=w-26&&pos.y>=65&&pos.y<=h-35;if(clipDragState)usable=!!clipDragState.info;
 if(usable&&info&&pos){el('line',{x1:info.a.x,y1:info.a.y,x2:info.b.x,y2:info.b.y,stroke:'#70c8ff','stroke-width':'2','stroke-dasharray':'4 4'});handle.style.left=Math.max(26,Math.min(w-26,pos.x))+'px';handle.style.top=Math.max(26,Math.min(h-26,pos.y))+'px';handle.textContent='↔';handle.style.transform='translate(-50%,-50%) rotate('+Math.atan2(info.dy,info.dx)*180/Math.PI+'deg)';clipDragInfo=info;}
 else{let top=Math.min(70,h*.4),bottom=Math.max(top+1,h-40),t=Number($('clipSlide').value)/1000;el('line',{x1:w-28,y1:top,x2:w-28,y2:bottom,stroke:'#70c8ff','stroke-width':'2'});handle.style.left=(w-28)+'px';handle.style.top=(bottom-t*(bottom-top))+'px';handle.style.transform='translate(-50%,-50%)';handle.textContent='↕';clipDragInfo=null;}
 handle.hidden=false;handle.disabled=!canAdjustClip()&&!clipDragState;drawAngleGizmo();}
function clipDragSet(v){$('clipSlide').value=String(Math.max(0,Math.min(1000,v)));if(clipAxis===3&&surfacePlane)updateSurfaceClip(SS.offset(surfacePlane,v/1000));else updateClip();}
function endClipDrag(e){if(!clipDragState||clipDragState.id!==e.pointerId)return;clipDragState=null;dirty=true;ui();}
$('clipHandle').addEventListener('pointerdown',e=>{if(!canAdjustClip()||clipDragState||angleDrag||e.button!==0)return;e.preventDefault();e.stopPropagation();clipDragState={id:e.pointerId,x:e.clientX,y:e.clientY,start:Number($('clipSlide').value)/1000,info:clipDragInfo,h:canvas.clientHeight,axis:clipAxis};try{$('clipHandle').setPointerCapture(e.pointerId);}catch(_){};});
$('clipHandle').addEventListener('pointermove',e=>{let s=clipDragState;if(!s||s.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();if(s.axis!==clipAxis||!canAdjustClip()){endClipDrag(e);return;}clipDragSet(CD.drag(s.info,s.start,e.clientX-s.x,e.clientY-s.y,s.h)*1000);});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])$('clipHandle').addEventListener(ev,endClipDrag);
$('clipGuide').onchange=()=>{dirty=true;drawClip();sectionControls();};
$('clipLess').onclick=()=>{if(canAdjustClip())clipDragSet(Number($('clipSlide').value)-1);};$('clipMore').onclick=()=>{if(canAdjustClip())clipDragSet(Number($('clipSlide').value)+1);};
$('clipHandle').addEventListener('keydown',e=>{if(!canAdjustClip()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();clipDragSet(Number($('clipSlide').value)+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1));});
$('viewHide').onclick=()=>hideSelection('hide');$('viewPaint').onclick=()=>{if(busy||!geoPending()||geoDrawing||sectionPicking)return;hideOnly=false;showPaintColors();geoApply(false);ui();};$('viewBrush').onclick=directPaint;$('directPaint').onclick=directPaint;$('viewIsolate').onclick=()=>hideSelection('isolate');$('hideQuick').onclick=()=>hideSelection('hide');
window.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,button,[contenteditable]')||e.key.toLowerCase()!=='h'||busy||stroke||autoProposal||photoProposal)return;if(e.shiftKey){if(hideRestricted()){e.preventDefault();hideAll();}}else if(geoEnabled&&geoPending()&&!geoDrawing){e.preventDefault();hideSelection('hide');}});
function showPaintColors(){showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');dirty=true;}
function directPaint(){if(busy||stroke||autoProposal||photoProposal)return;if(geoPending()&&!confirm('Markierung verwerfen und direkt mit dem Pinsel malen?'))return;if(geoEnabled)geoStop();sectionPicking=false;clearSectionHover();if(clipAxis>=0){$('clipGuide').checked=false;drawClip();}if(!enabled)toggle();if(!enabled)return;hideOnly=false;sample=false;magPick='';$('autoSeedMode').checked=false;$('autoProtectMode').value='off';$('autoPanel').open=false;$('paintMode').value='stroke';$('strokeAction').value='draw';$('paintMode').onchange();showPaintColors();strokeStatus('Pinsel aktiv. Auf sichtbarem Modell malen, im Hintergrund drehen.');ui();}
function setDock(open){$('workspace').classList.toggle('dockClosed',!open);$('dockToggle').setAttribute('aria-expanded',String(open));$('dockToggle').textContent=open?'Werkzeuge ▾':'Werkzeuge ▸';dirty=true;}
function dockOpen(id){
 setDock(true);
 const p=$(id),d=$('dockScroll');
 if(!p||!d?.contains(p))return;
 // Finish positioning before focus, touch or assistive scrolling can start.
 const a=p.getBoundingClientRect(),b=d.getBoundingClientRect();
 if(a.top<b.top||a.top>b.bottom-40)d.scrollTop+=a.top-b.top-6;
}
window.ViewerLayout={open:dockOpen};
$('dockToggle').onclick=()=>setDock($('workspace').classList.contains('dockClosed'));$('dockClose').onclick=()=>setDock(false);


const SS=window.SurfaceSection;
let surfacePlane=null,savedSection=null,sectionPicking=false,lastSectionSeed=null;
function sectionStatus(s){$('clipStatus').textContent=s;}
function millimetersPerUnit(){
 const factor=({micron:.001,millimeter:1,mm:1,centimeter:10,meter:1000,inch:25.4,foot:304.8,'m (GLB-Standard)':1000})[lastUnits];
 return Number.isFinite(factor)?factor:null;
}
function sectionFactor(){return millimetersPerUnit()||1;}
function sectionUnit(){return /STL|OBJ/.test(lastUnits)?'Modelleinheiten':'mm';}
function sectionDistance(){return clipAxis===3&&surfacePlane?surfacePlane.offset*radius:clipValue*radius;}
function syncSection(){if(!tri||clipAxis<0)return;$('clipDistance').value=String(Math.round(sectionDistance()*sectionFactor()*10000)/10000);$('clipUnit').textContent=sectionUnit();$('clipRead').textContent=(clipAxis===3?'Ab Fläche: ':'Ab Mitte: ')+fmt2(sectionDistance()*sectionFactor())+' '+sectionUnit();$('sectionQuick').hidden=!$('clipGuide').checked;}
function sectionStopped(){sectionPicking=false;hideAngleGizmo();clearSectionHover();clipDragState=null;surfacePlane=null;$('clipHandle').hidden=true;$('sectionQuick').hidden=true;$('clipGuideOverlay').replaceChildren();$('clipPick').textContent='Fläche antippen';sectionStatus('Schnitt aus. Letzten Flächenschnitt kannst du erneut laden.');}
function sectionReset(){sectionStopped();savedSection=null;lastSectionSeed=null;$('clipAxis2').value='3';$('clipScope').value='all';$('clipGuide').checked=true;$('clipDistance').value='0';}
function sectionControls(){let ok=canAdjustClip(),face=$('clipAxis2').value==='3',active=clipAxis>=0&&!sectionPicking;$('clipPick').disabled=!ok||!SS;$('clipPick').textContent=sectionPicking?'Flächenauswahl abbrechen':'Fläche antippen';$('clipPick').setAttribute('aria-pressed',String(sectionPicking));$('clipReuse').disabled=!ok||!savedSection;$('clipScope').disabled=!ok||!active||clipAxis!==3;$('clipDistance').disabled=!ok||!active;$('clipDone').disabled=!ok||!active;$('clipReset').disabled=!ok||(!active&&!sectionPicking);$('clipSlide').disabled=!ok||!active;$('clipLess').disabled=!ok||!active;$('clipMore').disabled=!ok||!active;$('clipFlip').disabled=!ok||!active;$('clipGuide').disabled=!ok||!active;$('viewSection').disabled=!ok||!SS;$('sectionQuick').hidden=!active||!$('clipGuide').checked;for(let id of ['sectionFinishQuick','sectionFlipQuick','sectionOffQuick'])$(id).disabled=!ok;if(sectionPicking){$('geoStart').disabled=true;$('autoAnalyze').disabled=true;$('photoFit').disabled=true;$('photoAnalyze').disabled=true;$('hideQuick').disabled=true;$('viewHide').disabled=true;$('viewIsolate').disabled=true;$('geoApply').disabled=true;$('geoProtect').disabled=true;}$('clipUnit').textContent=sectionUnit();}
function beginSectionPick(){if(!canAdjustClip()||!SS)return;if(explodeAmount!==0){sectionStatus('Explosion zuerst ausschalten.');return;}if(sectionPicking){sectionPicking=false;clearSectionHover();if(clipAxis>=0)$('clipAxis2').value=String(clipAxis);sectionStatus('Flächenauswahl abgebrochen.');dirty=true;ui();return;}if(geoPending()){if(!confirm('Markierung verwerfen und Schnittebene durch Antippen einer Fläche setzen?')){if(clipAxis>=0)$('clipAxis2').value=String(clipAxis);return;}geoClear();}if(geoEnabled)geoStop();if(autoProtectionVisible)autoRestore();measureMode=false;$('measure2').setAttribute('aria-pressed','false');showPanel('measurePanel',false);resetMeasure();sample=false;magPick='';$('autoSeedMode').checked=false;$('autoProtectMode').value='off';sectionPicking=true;$('clipAxis2').value='3';showPanel('sectionPanel',true);sectionStatus('Jetzt eine Oberfläche im Modell antippen. Der Pfeil erscheint am gewählten Punkt.');say('Schnittanalyse: Oberfläche im Modell antippen.');dirty=true;ui();}
function openSection(){if(!canAdjustClip())return;showPanel('sectionPanel',true);if(sectionPicking){sectionStatus('Jetzt eine Oberfläche antippen oder Auswahl abbrechen.');return;}if(clipAxis>=0){$('clipAxis2').value=String(clipAxis);$('clipGuide').checked=true;syncSection();dirty=true;ui();}else if($('clipAxis2').value==='3'){if(!sectionPicking)beginSectionPick();}else sectionAxisChanged();}
function sectionAxisChanged(){if(!canAdjustClip())return;sectionPicking=false;clearSectionHover();if($('clipAxis2').value==='3'){if(clipAxis===3&&surfacePlane){$('clipGuide').checked=true;syncSection();dirty=true;ui();}else beginSectionPick();return;}surfacePlane=null;clipPart=null;$('clipScope').value='all';$('clipGuide').checked=true;$('clipSlide').value=clipFlip?'0':'1000';updateClip();sectionStatus('Achsen-Schnitt aktiv. Pfeil ziehen oder Abstand eingeben.');ui();}
function activateSurface(p,part,offset=0,flip=false,scope='all'){clearSectionHover();surfacePlane={...p,part,offset,baseNormal:(p.baseNormal||p.n).slice(),yaw:p.yaw||0,tilt:p.tilt||0};syncAngles();clipAxis=3;clipNormal=p.n.slice();clipFlip=flip;clipPart=scope==='part'?part:null;$('clipAxis2').value='3';$('clipScope').value=scope;$('clipGuide').checked=true;sectionPicking=false;$('clipSlide').value=String(SS.ratio(p,offset)*1000);updateSurfaceClip(offset);sectionStatus('Flächenschnitt aktiv. Pfeil ziehen. „Schnitt behalten“ blendet nur den Griff aus.');}
function updateSurfaceClip(exact){if(!surfacePlane||clipAxis!==3)return;let p=surfacePlane;p.offset=Number.isFinite(exact)?Math.max(p.min,Math.min(p.max,exact)):SS.offset(p,Number($('clipSlide').value)/1000);$('clipSlide').value=String(SS.ratio(p,p.offset)*1000);clipValue=p.base+p.offset;clipNormal=p.n.slice();clipPart=$('clipScope').value==='part'?p.part:null;savedSection={plane:{...p,anchor:p.anchor.slice(),n:p.n.slice()},flip:clipFlip,scope:$('clipScope').value};$('section2').setAttribute('aria-pressed','true');resetMeasure();syncSection();dirty=true;visibilityChanged();}
async function sectionHit(x,y){if(!sectionPicking||busy||!SS)return;let preview=hoverCandidate&&hoverLast&&Math.hypot(x-hoverLast.x,y-hoverLast.y)<=3&&hoverMatrix&&lastMVP&&hoverMatrix.every((v,i)=>Math.abs(v-lastMVP[i])<=1e-6)?hoverCandidate:null;busy=true;ui();let e=epoch;try{await readback();isAlive(e);let hit=pickFace(x,y),point=pickPoint(x,y);if(!hit||!point){sectionStatus('Keine sichtbare Fläche getroffen. Nochmals antippen.');return;}let g=hit.group,eye=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)],top=await topology(g);await C.adjacency(top,next);isAlive(e);let normal=preview&&preview.id===hit.chunk.base+hit.t?preview.n.slice():SS.orient(SS.localNormal(top,hit.local,G),eye),anchor=point.map((v,i)=>(v-center[i])/radius),p=SS.make(anchor,normal,lastDims.map(v=>v/(2*radius)));activateSurface(p,g.part,0,false,'all');say('Schnittanalyse aktiv · Geometrie unverändert.');}catch(err){sectionStatus('Flächenschnitt fehlgeschlagen: '+err.message);}finally{busy=false;ui();dirty=true;}}
function finishSection(){if(!canAdjustClip()||clipAxis<0)return;sectionPicking=false;clearSectionHover();$('clipGuide').checked=false;drawClip();$('sectionQuick').hidden=true;sectionStatus('Schnitt bleibt aktiv. Farbeditor öffnen und sichtbare Flächen bearbeiten. „Schnittanalyse“ zeigt den Griff wieder.');ui();}
async function sectionFromSelection(){if(!canAdjustClip()||!SS)return;let seed=lastSectionSeed;if(!seed||!geoMasks.get(seed.g)?.[seed.t]){beginSectionPick();return;}if(explodeAmount!==0){sectionStatus('Explosion zuerst ausschalten.');return;}busy=true;ui();let e=epoch;try{let top=await topology(seed.g);await C.adjacency(top,next);isAlive(e);let f=G.face(top,seed.t),eye=[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)],normal=SS.orient(SS.localNormal(top,seed.t,G),eye),anchor=f.p.map((v,i)=>(v-center[i])/radius),p=SS.make(anchor,normal,lastDims.map(v=>v/(2*radius)));geoStop();measureMode=false;$('measure2').setAttribute('aria-pressed','false');showPanel('measurePanel',false);sample=false;magPick='';$('autoSeedMode').checked=false;$('autoProtectMode').value='off';activateSurface(p,seed.g.part);showPanel('sectionPanel',true);sectionStatus('Schnitt an der zuletzt markierten Fläche. Pfeil ziehen.');}catch(err){sectionStatus('Flächenschnitt fehlgeschlagen: '+err.message);}finally{busy=false;ui();dirty=true;}}
$('clipPick').onclick=beginSectionPick;$('viewSection').onclick=sectionFromSelection;$('clipDone').onclick=finishSection;$('sectionFinishQuick').onclick=finishSection;$('sectionFlipQuick').onclick=()=>$('clipFlip').click();$('sectionOffQuick').onclick=()=>{if(canAdjustClip())stopClip();};$('clipReuse').onclick=()=>{if(!canAdjustClip()||!savedSection)return;let s=savedSection;activateSurface(s.plane,s.plane.part,s.plane.offset,s.flip,s.scope);ui();};function refreshSurfaceClip(){if(surfacePlane)updateSurfaceClip(surfacePlane.offset);}$('clipScope').onchange=refreshSurfaceClip;
$('clipDistance').onchange=()=>{if(!canAdjustClip()||clipAxis<0)return;let raw=SG?SG.parseDecimal($('clipDistance').value):Number($('clipDistance').value);if(!Number.isFinite(raw)||$('clipDistance').value===''){syncSection();return;}let d=raw/sectionFactor()/radius,t=clipAxis===3&&surfacePlane?SS.ratio(surfacePlane,d):.5+d*radius/Math.max(1e-12,lastDims[clipAxis]);if(clipAxis===3&&surfacePlane)updateSurfaceClip(d);else clipDragSet(t*1000);syncSection();};


const SO=window.SectionOrientation;
let hoverCandidate=null,hoverTimer=null,hoverLast=null,hoverMatrix=null;
function hoverAllowed(){return !!SO&&!!SS&&!!CD&&sectionPicking&&!busy&&!stroke&&!!tri&&$('sectionHover').checked&&explodeAmount===0;}
function clearSectionHover(){if(hoverTimer!==null){clearTimeout(hoverTimer);hoverTimer=null;}hoverLast=null;if(hoverCandidate){hoverCandidate=null;hoverMatrix=null;dirty=true;}$('sectionHoverOverlay').replaceChildren();$('sectionDirection').hidden=!(clipAxis>=0&&$('clipGuide').checked&&!sectionPicking);}
function hoverPlane(){return hoverAllowed()&&hoverCandidate?{n:hoverCandidate.n,base:SS.dot(hoverCandidate.n,hoverCandidate.anchor)}:null;}
function hoverPick(x,y){if(!hoverAllowed()||!gl||gl.isContextLost()||tri>=16777215)return null;dirty=true;render();let r=canvas.getBoundingClientRect(),px=Math.floor((x-r.left)/r.width*canvas.width),py=canvas.height-1-Math.floor((y-r.top)/r.height*canvas.height);if(px<0||py<0||px>=canvas.width||py>=canvas.height)return null;let data=new Uint8Array(4),dither=gl.isEnabled(gl.DITHER);try{gl.disable(gl.DITHER);gl.enable(gl.SCISSOR_TEST);gl.scissor(px,py,1,1);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();gl.readPixels(px,py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);let id=data[0]*65536+data[1]*256+data[2]-1;if(id<0||id>=tri)return null;let m=meshes.find(m=>id>=m.faceBase&&id<m.faceBase+m.n/3);if(!m)return null;let t=id-m.faceBase,p=new Float32Array(9);gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.getBufferSubData(gl.ARRAY_BUFFER,t*36,p);if(gl.getError()!==gl.NO_ERROR)return null;let normalized=Array.from(p,(v,i)=>(v-center[i%3])/radius),q=SO.triangle(normalized,lastMVP,r.width,r.height,(px+.5)*r.width/canvas.width,(canvas.height-py-.5)*r.height/canvas.height,CD),hit=chunks?findFace(id):null;let n=hit?.group.top?.offsets?SS.localNormal(hit.group.top,hit.local,G):q.n;return {id,anchor:q.anchor,n:SS.orient(n,[Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)])};}finally{pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);gl.clearColor(.075,.105,.14,1);dirty=true;render();}}
function scheduleSectionHover(e){if(e.pointerType==='touch'||e.buttons||!hoverAllowed()){clearSectionHover();return;}if(hoverTimer!==null)clearTimeout(hoverTimer);if(hoverCandidate&&(!hoverLast||Math.hypot(e.clientX-hoverLast.x,e.clientY-hoverLast.y)>3)){hoverCandidate=null;hoverMatrix=null;dirty=true;}hoverLast={x:e.clientX,y:e.clientY};hoverTimer=setTimeout(()=>{hoverTimer=null;if(!hoverAllowed()||!hoverLast)return;try{hoverCandidate=hoverPick(hoverLast.x,hoverLast.y);hoverMatrix=lastMVP?Array.from(lastMVP):null;dirty=true;}catch(_){hoverCandidate=null;dirty=true;}},110);}
function drawSectionHover(){let svg=$('sectionHoverOverlay');svg.replaceChildren();let active=clipAxis>=0&&$('clipGuide').checked&&!sectionPicking,candidate=hoverAllowed()?hoverCandidate:null;if(candidate&&hoverMatrix&&lastMVP&&hoverMatrix.some((v,i)=>Math.abs(v-lastMVP[i])>1e-6)){hoverCandidate=null;hoverMatrix=null;candidate=null;dirty=true;}if(!SO||!candidate&&!active){$('sectionDirection').hidden=true;return;}let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h||!lastMVP)return;svg.setAttribute('viewBox','0 0 '+w+' '+h);let n,anchor;if(candidate){n=candidate.n;anchor=candidate.anchor;}else if(clipAxis===3&&surfacePlane){n=SO.hiddenDirection(surfacePlane.n,clipFlip);anchor=SS.at(surfacePlane,surfacePlane.offset);}else{n=[0,0,0];n[clipAxis]=clipFlip?-1:1;anchor=[0,0,0];anchor[clipAxis]=clipValue;}
 let p=CD.project(lastMVP,anchor,w,h),q=CD.project(lastMVP,anchor.map((v,i)=>v+n[i]*.15),w,h);$('sectionDirection').hidden=false;$('sectionDirection').textContent=candidate?'Orange: wird ausgeblendet · Blau: tiefer schneiden':'Orange: ausgeblendete Seite · Blau: tiefer schneiden';if(!p||!q)return;let dx=q.x-p.x,dy=q.y-p.y,l=Math.hypot(dx,dy),el=(tag,attrs)=>{let x=document.createElementNS('http://www.w3.org/2000/svg',tag);for(let k in attrs)x.setAttribute(k,attrs[k]);svg.append(x);return x;};
 if(candidate){let plane=SS.make(anchor,n,lastDims.map(v=>v/(2*radius))),pts=SS.polygon(plane,0,lastDims.map(v=>v/(2*radius))).map(v=>CD.project(lastMVP,v,w,h));if(pts.every(Boolean))el('polygon',{points:pts.map(v=>v.x+','+v.y).join(' '),fill:'#ffad55','fill-opacity':'.055',stroke:'#ffad55','stroke-width':'1.4','stroke-dasharray':'5 5'});}
 if(l<6){let eye=[Math.cos(elAngle())*Math.cos(az),Math.cos(elAngle())*Math.sin(az),Math.sin(elAngle())];let label=el('text',{x:Math.max(50,Math.min(w-50,p.x)),y:Math.max(45,Math.min(h-50,p.y-32)),'text-anchor':'middle',fill:'#ffad55'});label.textContent=SS.dot(n,eye)>0?'Ausblenden: zu dir':'Ausblenden: von dir weg';return;}
 dx/=l;dy/=l;let origin={x:p.x,y:p.y};function arrow(sign,col){let a=sign*30,b=sign*77,x=origin.x+dx*a,y=origin.y+dy*a,X=origin.x+dx*b,Y=origin.y+dy*b;el('line',{x1:x,y1:y,x2:X,y2:Y,stroke:col,'stroke-width':'3','stroke-linecap':'round'});el('polygon',{points:[ [X,Y],[X-dx*sign*11-dy*6,Y-dy*sign*11+dx*6],[X-dx*sign*11+dy*6,Y-dy*sign*11-dx*6]].map(v=>v.join(',')).join(' '),fill:col});}arrow(1,'#ffad55');arrow(-1,'#70c8ff');if(candidate)el('circle',{cx:p.x,cy:p.y,r:4,fill:'#fff'});}
function elAngle(){return el;}
function angleControls(){let active=clipAxis===3&&!!surfacePlane&&!sectionPicking,ok=active&&canAdjustClip();$('sectionAngles').hidden=!active;$('sectionAnglesQuick').hidden=!active;for(let id of ['sectionYaw','sectionYawNum','sectionTilt','sectionTiltNum','sectionAngleReset','sectionYawReset','sectionTiltReset','sectionAnglesQuick'])$(id).disabled=!ok;$('sectionHover').disabled=!tri||busy; if(!hoverAllowed()&&(hoverCandidate||hoverTimer!==null))clearSectionHover();}
function syncAngles(){let p=surfacePlane;if(!p)return;for(let [id,v] of [['sectionYaw',p.yaw||0],['sectionTilt',p.tilt||0]]){$(id).value=String(v);$(id+'Num').value=String(v);}}
function setAngles(yaw,tilt){if(!SO||!surfacePlane||clipAxis!==3||!canAdjustClip()||clipDragState)return;let p=surfacePlane;yaw=Math.round(Math.max(-180,Math.min(180,yaw))*10)/10;tilt=Math.round(Math.max(-90,Math.min(90,tilt))*10)/10;if(!Number.isFinite(yaw)||!Number.isFinite(tilt)){syncAngles();return;}let baseNormal=p.baseNormal||p.n,normal=SO.normal(baseNormal,yaw,tilt),np=SS.make(p.anchor,normal,lastDims.map(v=>v/(2*radius)));surfacePlane={...np,part:p.part,baseNormal:baseNormal.slice(),yaw,tilt,offset:p.offset};updateSurfaceClip(p.offset);syncAngles();sectionStatus('Ebene gedreht. L/R '+yaw.toFixed(1)+'° · Neigung '+tilt.toFixed(1)+'°. Orange zeigt die ausgeblendete Seite.');}
for(let [id,key] of [['sectionYaw','yaw'],['sectionTilt','tilt']]){let change=e=>{if(e.target.value===''){syncAngles();return;}let v=SG?SG.parseDecimal(e.target.value):Number(e.target.value);if(!Number.isFinite(v)){syncAngles();return;}setAngles(key==='yaw'?v:surfacePlane?.yaw||0,key==='tilt'?v:surfacePlane?.tilt||0);};$(id).oninput=change;$(id+'Num').onchange=change;}
$('sectionAngleReset').onclick=()=>setAngles(0,0);$('sectionAnglesQuick').onclick=()=>{showPanel('sectionPanel',true);dockOpen('sectionAngles');};
$('sectionHover').onchange=()=>{clearSectionHover();dirty=true;};
canvas.addEventListener('pointermove',scheduleSectionHover);canvas.addEventListener('pointerleave',clearSectionHover);canvas.addEventListener('pointerdown',()=>{if(hoverTimer!==null){clearTimeout(hoverTimer);hoverTimer=null;}},true);canvas.addEventListener('wheel',clearSectionHover,{passive:true});window.addEventListener('resize',clearSectionHover);


const SG=window.SectionGizmo;
let angleDrag=null;
function hideAngleGizmo(){angleDrag=null;for(let id of ['gizmoYaw','gizmoTilt','gizmoRead'])$(id).hidden=true;}
function drawAngleGizmo(){if(!SG||clipAxis!==3||!surfacePlane||sectionPicking||!$('clipGuide').checked||$('clipHandle').hidden){hideAngleGizmo();return;}
 let w=canvas.clientWidth,h=canvas.clientHeight,x=parseFloat($('clipHandle').style.left),y=parseFloat($('clipHandle').style.top),pos=angleDrag?.layout||SG.layout(x,y,w,h);if(!pos){hideAngleGizmo();return;}
 for(let [id,key] of [['gizmoYaw','yaw'],['gizmoTilt','tilt']]){let b=$(id);b.style.left=pos[key].x+'px';b.style.top=pos[key].y+'px';b.hidden=false;b.disabled=!canAdjustClip()&&!angleDrag;}
 let r=$('gizmoRead'),ry=pos.yaw.y-49;if(ry<2)ry=pos.tilt.y+27;r.style.left=Math.max(2,Math.min(w-171,pos.yaw.x-84))+'px';r.style.top=Math.max(2,Math.min(h-27,ry))+'px';r.hidden=ry>h-27||w<175;
 $('gizmoYawRead').textContent='L/R '+Number(surfacePlane.yaw||0).toFixed(1)+'°';$('gizmoTiltRead').textContent='Neig. '+Number(surfacePlane.tilt||0).toFixed(1)+'°';}
function finishAngleDrag(e){if(!angleDrag||angleDrag.id!==e.pointerId)return;angleDrag=null;dirty=true;ui();}
for(let [id,key] of [['gizmoYaw','yaw'],['gizmoTilt','tilt']]){let b=$(id);
 b.addEventListener('pointerdown',e=>{if(!SG||!canAdjustClip()||!surfacePlane||clipDragState||angleDrag||e.button!==0)return;e.preventDefault();e.stopPropagation();angleDrag={id:e.pointerId,key,x:e.clientX,y:e.clientY,yaw:surfacePlane.yaw||0,tilt:surfacePlane.tilt||0,fine:e.shiftKey,layout:{yaw:{x:parseFloat($('gizmoYaw').style.left),y:parseFloat($('gizmoYaw').style.top)},tilt:{x:parseFloat($('gizmoTilt').style.left),y:parseFloat($('gizmoTilt').style.top)}}};try{b.setPointerCapture(e.pointerId);}catch(_){};});
 b.addEventListener('pointermove',e=>{let s=angleDrag;if(!s||s.id!==e.pointerId||s.key!==key)return;e.preventDefault();e.stopPropagation();if(!canAdjustClip()||clipAxis!==3||!surfacePlane){finishAngleDrag(e);return;}let v=SG.angle(key,s[key],e.clientX-s.x,e.clientY-s.y,s.fine);setAngles(key==='yaw'?v:s.yaw,key==='tilt'?v:s.tilt);});
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,finishAngleDrag);
 b.addEventListener('keydown',e=>{if(!surfacePlane||!canAdjustClip()||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();let d=(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?.1:1);setAngles((surfacePlane.yaw||0)+(key==='yaw'?d:0),(surfacePlane.tilt||0)+(key==='tilt'?d:0));});
}
$('sectionYawReset').onclick=()=>{if(surfacePlane)setAngles(0,surfacePlane.tilt||0);};
$('sectionTiltReset').onclick=()=>{if(surfacePlane)setAngles(surfacePlane.yaw||0,0);};


const SA=window.SmartArea;
const WF=window.ViewerWorkflow2134;
let smartPinned=[],smartCombined=null;
let smartResult=null,smartGraphCache=null,smartTimer=null,smartWanted=null,smartSerial=0,smartMeshes=new Set(),smartRunning=false,smartLocked=false;
function smartParts(){const r=smartResult,c=r?.list[r.index];return c?[...smartPinned,{g:r.g,ids:c.ids,label:c.label,source:r.source}]:[];}
function smartPin(r){const c=r.list[r.index];if(smartPinned.length>=31||smartPinned.reduce((n,p)=>n+p.ids.byteLength,0)+c.ids.byteLength>32*1024*1024)throw Error('Mehrfachauswahl zu groß. Bitte zuerst einfärben.');smartPinned.push({g:r.g,ids:c.ids,label:c.label,source:r.source});}
function smartRemoveLast(){if(busy||!smartResult)return;smartCancelPending();const p=smartPinned.pop();if(!p){smartClear();smartUI();return;}smartResult={g:p.g,source:p.source,list:[{ids:p.ids,label:p.label}],index:0,epoch,key:smartView(),scope:smartScope()};smartLocked=true;smartShow();}
function smartMode(){return $('paintMode').value==='smart';}
function smartColorMode(){return $('smartSame').value==='color';}
function smartActive(){return !!SA&&smartMode()&&enabled&&!!tri&&!geoEnabled&&!sectionPicking&&!autoProposal&&!photoProposal&&!sample&&!magPick&&!$('autoSeedMode').checked&&$('autoProtectMode').value==='off'&&explodeAmount===0;}
function smartStatus(s){$('smartStatus').textContent=s;$('status').textContent=s;}
function smartView(){return strokeViewKey();}
function smartScope(){return JSON.stringify([epoch,clipAxis,clipNormal,clipValue,clipFlip,clipPart,filterMode,filterRGB,explodeAmount,hiddenFaceCount,[...hiddenParts].sort()]);}
function smartHighlight(){return smartActive()&&!!smartResult&&smartResult.epoch===epoch;}
function smartCancelPending(){if(smartTimer!==null){clearTimeout(smartTimer);smartTimer=null;}smartWanted=null;smartSerial++;}
function smartKeep(){smartCancelPending();if(smartResult){smartLocked=true;dirty=true;smartUI();}}
function cameraMoved(){if(smartMode()&&(smartResult||smartRunning||smartTimer!==null)){if(!smartLocked||smartRunning||smartTimer!==null)smartKeep();}if(smartMode()&&tap)tap.valid=false;}
function smartClearGPU(){if(gl&&!gl.isContextLost())for(let m of smartMeshes){gl.bindVertexArray(m.vao);gl.disableVertexAttribArray(loc.smart);gl.vertexAttrib1f(loc.smart,0);gl.bindVertexArray(null);}smartMeshes.clear();dirty=true;}
function smartClear(reset=false){if(smartTimer!==null){clearTimeout(smartTimer);smartTimer=null;}smartSerial++;smartWanted=null;smartResult=null;smartPinned=[];smartCombined=null;smartLocked=false;smartClearGPU();if(reset){smartGraphCache=null;residualGraphCache=null;SA?.dispose?.();}}
function smartUI(){let active=smartActive(),r=smartResult,c=r?.list[r.index];$('smartPanel').hidden=!smartMode()||geoEnabled;let off=!active||busy;$('smartResidual').disabled=off;$('smartEngine').disabled=off;$('smartEngineInfo').textContent=r?.engine?({'original':'MeshSplitter Original','original-shell':'MeshSplitter · Bauteil','compact':'Große Netze · kompakter Kern','legacy':'Bisheriger Kern','color':'Farbmodus'})[r.engine]||'Geometrie':'Automatischer Auswahlkern';if(r?.boundaryRanked)$('smartEngineInfo').textContent+=' · Kantentreu';if(r?.thickness)$('smartEngineInfo').textContent+=' · Dickenvariante verfügbar';else if(r?.thicknessReason)$('smartEngineInfo').textContent+=' · '+r.thicknessReason;$('smartEngineInfo').title=r?.reason||'';$('smartCommitScope').textContent=visibilityScope()?'Farbauftrag: nur sichtbare, freigegebene Flächen (Sichtschutz aktiv)':'Farbauftrag: gesamte erkannte Form, auch Rückseite';for(let id of ['smartLevel','smartPrev','smartNext','smartSame'])$(id).disabled=off||id!=='smartSame'&&!c;$('smartLevel').max=String(Math.max(0,(r?.list.length||1)-1));$('smartLevel').value=String(r?.index||0);$('smartLevelRead').textContent=c?(r.index+1)+' / '+r.list.length:'–';const smooth=r?.boundarySmooth,showSmooth=!!smooth&&(r.index===smooth.baseIndex||r.index===smooth.index);$('smartSmooth').hidden=!showSmooth;$('smartSmooth').disabled=off||!showSmooth;$('smartSmooth').textContent=showSmooth&&r.index===smooth.index?'Originalrand':'Rand glätten';$('smartSmooth').setAttribute('aria-pressed',String(!!showSmooth&&r.index===smooth.index));$('smartSmooth').title=showSmooth?'+'+smooth.added+' / −'+smooth.removed+' Dreiecke · nur Vorschau':'';const thickness=r?.thickness,showThickness=!!thickness&&(r.index===thickness.baseIndex||r.index===thickness.index);$('smartThickness').hidden=!showThickness;$('smartThickness').disabled=off||!showThickness;$('smartThickness').textContent=showThickness&&r.index===thickness.index?'Originalauswahl':'Dicken-Auswahl';$('smartThickness').setAttribute('aria-pressed',String(!!showThickness&&r.index===thickness.index));$('smartThickness').title=showThickness?'Lokale Dickenvariante · Vorschau':'';$('smartPrev').disabled=off||!c||r.index===0;$('smartNext').disabled=off||!c||r.index===r.list.length-1;$('smartLock').disabled=off||!c||smartLocked;$('smartLock').setAttribute('aria-pressed',String(smartLocked));$('smartLock').textContent=smartLocked?'Auswahl fixiert':'Auswahl fixieren';$('smartApply').disabled=off||!c||!smartCombined?.total||!smartHighlight();$('smartNew').disabled=off||!c;let n=smartCombined?.total||0,parts=smartCombined?.parts||0,count=c?parts+' Fläche(n) · '+n.toLocaleString('de-DE')+' Dreiecke':'Keine Auswahl';$('smartLast').disabled=off||!c;$('smartLast').textContent='Letzte entfernen';$('smartPersistentCount').textContent=count+(c?.boundarySmooth?' · Rand geglättet':'')+(r?.thickness&&r.index===r.thickness.index?' · Dicken-Auswahl':'');$('smartTouchCount').textContent=c?parts+' Fläche(n)':'–';$('smartTouchCount').title=count;$('smartTouchBar').hidden=!active||!c;$('smartTouchApply').disabled=off||!c||!smartCombined?.total;$('smartTouchNew').disabled=off||!c;if(!smartMode()&&smartResult)smartClear();if(!smartMode()){smartGraphCache=null;SA?.dispose?.();}if(smartMode()){$('paintRadius').disabled=true;$('paintProtect').disabled=true;}refineUI();}
function smartShow(){
 smartClearGPU();smartCombined=null;let r=smartResult,c=r?.list[r.index];if(!c||!smartHighlight()){smartUI();return;}
 try{
  smartCombined=WF.union(smartParts());
  WF.forEachMask(smartCombined,(c,arr)=>{
   let m=c.m;smartMeshes.add(m);
   try{gl.bindVertexArray(m.vao);if(!m.smart)m.smart=gl.createBuffer();if(!m.smart)throw Error('Kein GPU-Speicher für Vorschau.');gl.bindBuffer(gl.ARRAY_BUFFER,m.smart);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(loc.smart);gl.vertexAttribPointer(loc.smart,1,gl.UNSIGNED_BYTE,false,0,0);}finally{gl.bindVertexArray(null);}
   if(gl.getError()!==gl.NO_ERROR)throw Error('Vorschau konnte nicht geladen werden.');
  });
  smartStatus(smartCombined.parts+' Fläche(n) · '+smartCombined.total.toLocaleString('de-DE')+' Dreiecke markiert. Weitere Fläche antippen oder Einfärben wählen.');dirty=true;smartUI();
 }catch(e){smartClearGPU();smartCombined=null;smartStatus('Vorschau nicht verfügbar: '+e.message);smartUI();}
}
function smartStep(step,absolute=false){if(!smartHighlight()||busy)return;let r=smartResult;let i=Math.max(0,Math.min(r.list.length-1,absolute?Math.round(step):r.index+step));if(i===r.index&&smartCombined&&smartMeshes.size)return;r.index=i;smartShow();}
async function smartPrepare(x,y,explicit=false){if(!smartActive()||busy||smartRunning||smartLocked&&!explicit)return;smartRunning=true;busy=true;let serial=++smartSerial,e=epoch;ui();try{await readback();isAlive(e);if(!smartActive()||serial!==smartSerial)return;let hit=pickFace(x,y);if(!hit){if(smartResult)smartKeep();smartStatus('Hintergrund · Auswahl bleibt erhalten. Ziehen dreht, Mausrad zoomt.');return;}let key=smartView(),scope=smartScope(),old=smartResult;
 if(old&&old.scope===scope&&old.g===hit.group&&SA.contains(old.list[old.index].ids,hit.local)&&(!smartColorMode()||old.source===C.faceKey(hit.chunk.c,hit.t))){old.x=x;old.y=y;if(explicit)smartLocked=true;if(smartCombined&&smartMeshes.size){smartUI();return;}smartShow();return;}
 if(autoProtectionVisible)autoRestore();let g=hit.group,colorMode=smartColorMode(),vis=colorMode?captureVisible():null,top=await topology(g),graph=null;
 if(colorMode){if(smartGraphCache?.g===g)graph=smartGraphCache.graph;else{smartGraphCache=null;geoGraphCache=null;strokeGraphCache=null;smartStatus('Automatische Auswahl: Kantennetz vorbereiten …');graph=await A.graph(top,180,C,x=>smartStatus('Kantennetz · '+Math.round(x*100)+' %'),next);smartGraphCache={g,graph};}}else{smartGraphCache=null;}
 let lookup=t=>strokeChunk(g,t),visible=t=>{if(!vis)return t===hit.local;let h=lookup(t);return !!h&&!!vis[h.c.base+h.i];},color=t=>{let h=lookup(t);return h?C.faceKey(h.c.c,h.i):-1;};
 // Geometric candidate identity must not depend on RGB, even on explicitly locked colors. The existing final commit guard enforces all locks.
 let block=t=>{let h=lookup(t);return !h||hiddenFace(g,t)||!sectionFaceAllowed(h.c,h.i);};
 let result=await SA.candidates(top,graph,hit.local,G,{span:Math.max(...lastDims),blocked:block,visible,color,same:colorMode,retainOccluded:true,limit:250000,unrestricted:!visibilityScope(),engine:$('smartEngine').value,mmScale:/STL|OBJ/.test(lastUnits)?(Math.max(...lastDims)>0?100/Math.max(...lastDims):1):sectionFactor(),planeTolerance:/STL|OBJ/.test(lastUnits)?Math.max(...lastDims)*.003:.3/sectionFactor()},(x,phase)=>smartStatus((phase||'Auswahl berechnen')+' · '+Math.round(x*100)+' %'),next);
 isAlive(e);dirty=true;render();if(serial!==smartSerial||!smartActive()||key!==smartView())return;if(!result.list.length){smartStatus('Keine freigegebene sichtbare Fläche. Schnitt oder Schutz prüfen.');return;}
 if(explicit&&old&&smartLocked)smartPin(old);
 smartResult={...result,g,source:smartColorMode()?color(hit.local):null,key,scope,epoch:e,x,y};smartLocked=explicit;smartShow();
 }catch(err){if(!smartResult)smartClear();smartStatus('Automatische Auswahl: '+err.message);}finally{smartRunning=false;busy=false;ui();if(smartWanted&&smartActive()){let p=smartWanted;smartWanted=null;smartSchedule(p.x,p.y);}}}
function smartSchedule(x,y){if(!smartActive()||smartLocked)return;if(smartTimer!==null)clearTimeout(smartTimer);if(smartRunning||busy){smartWanted={x,y};return;}smartTimer=setTimeout(()=>{smartTimer=null;smartPrepare(x,y);},110);}
async function applyWithResidual(entries,k,level,opts={}){
 const e=epoch,cornerGaps=$('paintGapCorners').checked,view=opts.view??strokeViewKey(),check=()=>{isAlive(e);dirty=true;render();if(view!==strokeViewKey())throw Error('Ansicht oder Schnitt während der Auswertung geändert. Bitte erneut einfärben.');};
 check();const restricted=visibilityScope(),vis=restricted?captureVisible():null,localVis=vis||(level&&opts.visibleExtras?captureVisible():null);
 if(!level)return {count:applySelection(entries,k,vis),extra:0,note:''};
 const approved=limitVisible(entries,vis).entries,by=new Map(),groupsBy=new Map();let extra=0,note='';
 for(const [ch,ids] of entries){if(!by.has(ch))by.set(ch,new Set());for(const i of ids)by.get(ch).add(i);}
 for(const [ch,ids] of approved){let g=ch.group,seed=groupsBy.get(g);if(!seed){seed=[];groupsBy.set(g,seed);}for(const i of ids)seed.push(ch.local+i);}
 if(window.SmartResidual){
  for(const [g,seeds] of groupsBy){
   if(extra>=4096)break;
   try{
    const angle=cornerGaps?180:Math.min(45,opts.angle??45);
    if(residualGraphCache?.g!==g||residualGraphCache.angle!==angle){
     residualGraphCache=null;geoGraphCache=null;strokeGraphCache=null;smartGraphCache=null;
     const top=await topology(g),data=await A.graph(top,angle,C,x=>status3('Restflächen: Kantennetz · '+Math.round(x*100)+' %'),next);
     check();residualGraphCache={g,angle,graph:{nb:data.nb,area:data.area,total:data.total}};
    }
    const graph=residualGraphCache.graph,blocked=geoBlock(g),mask=new Uint8Array(g.count);
    for(const t of seeds)mask[t]=1;
    const color=t=>{let h=strokeChunk(g,t);if(!h)return 0xffffffff;let col=C.faceKey(h.c.c,h.i);return C.sameFlat(h.c.c,h.i*9,col)?col:0xffffffff;};
    const allowed=t=>{let h=strokeChunk(g,t);return !!h&&!blocked(t)&&editFaceAllowed(h.c,h.i,localVis)&&(!opts.allow||opts.allow(g,t));};
    const span=Math.max(...lastDims),factors=[0,.000004,.000016,.000064];
    const found=window.SmartResidual.find(graph,seeds,t=>!!mask[t],color,allowed,k,{faces:[0,32,128,512][level],area:Math.min(graph.total*.0001*level,span*span*factors[level]),total:4096-extra});
    for(const t of found){let h=strokeChunk(g,t);if(!by.has(h.c))by.set(h.c,new Set());let dest=by.get(h.c);if(!dest.has(h.i)){dest.add(h.i);extra++;}}
   }catch(err){check();note=' Restflächen teilweise ausgelassen: '+err.message;}
  }
 }else{note=' Restflächenmodul fehlt.';}
 check();
 const count=applySelection([...by].map(([c,ids])=>[c,[...ids]]),k,vis);
 const msg=(extra?' '+extra.toLocaleString('de-DE')+' Restdreiecke geschlossen.':'')+note;
 if(msg)status3($('paintStatus').textContent+msg);
 return {count,extra,note};
}
async function smartCommitCurrent(){
 if(!smartActive()||busy||!smartHighlight()||!smartCombined?.total)return 0;
 let r=smartResult,c=r.list[r.index],e=epoch,view=smartView(),k=parseInt($('paintColor').value.slice(1),16),level=Number($('smartResidual').value);
 smartCancelPending();busy=true;ui();
 try{
  const restricted=visibilityScope(),by=new Map();
  if(!smartCombined)throw Error('Auswahlvorschau nicht verfügbar. Bitte erneut markieren.');
  WF.forEachChunk(smartCombined,(c,ids,start,end)=>{let local=new Uint32Array(end-start);for(let i=start;i<end;i++)local[i-start]=ids[i]-c.local;by.set(c,local);});
  const {count,extra,note}=await applyWithResidual([...by],k,level,{view});
  isAlive(e);
  if(count){smartClear();smartStatus(count.toLocaleString('de-DE')+' Dreiecke eingefärbt · '+(restricted?'nur sichtbare Flächen.':'gesamte erkannte Form, auch Rückseite.')+(level?' Davon '+extra.toLocaleString('de-DE')+' Restflächen-Dreiecke.':'')+note+' Nächste Oberfläche antippen.');}
  else{smartLocked=true;smartStatus($('paintStatus').textContent+' Auswahl bleibt erhalten.');}
  return count;
 }catch(err){smartStatus('Übernahme fehlgeschlagen: '+err.message);return 0;}
 finally{busy=false;ui();}
}
async function smartClick(x,y,touch=false){
 if(!smartActive()||busy)return;dirty=true;render();
 if(!smartHighlight()){await smartPrepare(x,y,true);return;}
 const hit=pickFace(x,y);if(!hit){smartKeep();return;}
 const ids=smartCombined?.groups.get(hit.group);
 if(ids&&SA.contains(ids,hit.local)){smartKeep();smartStatus((smartCombined?.parts||1)+' Fläche(n) markiert. Weitere Fläche antippen oder Einfärben wählen.');return;}
 await smartPrepare(x,y,true);
}
$('smartEngine').onchange=()=>{smartClear(true);smartStatus('Auswahlkern gewechselt. Oberfläche neu auswählen.');ui();};$('smartSmooth').onclick=()=>{if($('smartSmooth').disabled||!smartHighlight()||busy)return;const s=smartResult.boundarySmooth;if(!s)return;smartKeep();smartStep(smartResult.index===s.index?s.baseIndex:s.index,true);};$('smartThickness').onclick=()=>{if($('smartThickness').disabled||!smartHighlight()||busy)return;const t=smartResult.thickness;if(!t)return;smartKeep();smartStep(smartResult.index===t.index?t.baseIndex:t.index,true);};$('smartLast').onclick=smartRemoveLast;$('smartPrev').onclick=()=>smartStep(-1);$('smartNext').onclick=()=>smartStep(1);$('smartLevel').oninput=e=>smartStep(Number(e.target.value),true);$('smartSame').onchange=()=>{smartClear(true);smartStatus((smartColorMode()?'Geometrie + Ausgangsfarbe':'Nur Geometrie · vorhandene Farben werden ignoriert')+' aktiv. Oberfläche neu auswählen.');ui();};$('smartLock').onclick=()=>{if(!smartHighlight()||busy)return;smartKeep();};$('smartApply').onclick=smartCommitCurrent;$('smartTouchApply').onclick=smartCommitCurrent;$('smartTouchNew').onclick=()=>{$('smartNew').onclick();};for(let b of document.querySelectorAll('[data-view],#fit,#ortho,#dockToggle,#dockClose'))b.addEventListener('click',()=>{if(smartActive())smartKeep();},{capture:true});$('smartNew').onclick=()=>{smartClear();smartStatus('Auswahl geleert. Neue Oberfläche antippen.');ui();};
canvas.addEventListener('pointerdown',e=>{if(smartActive()&&(pts.size>1||e.button!==0||e.shiftKey)){smartKeep();if(tap)tap.valid=false;}});
canvas.addEventListener('pointermove',e=>{if(!smartActive())return;if(e.buttons||pts.size){if(smartResult&&!smartLocked||smartRunning||smartTimer!==null)smartKeep();if(tap&&(pts.size>1||Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>3))tap.valid=false;return;}if(e.pointerType!=='touch'&&!smartLocked)smartSchedule(e.clientX,e.clientY);});
canvas.addEventListener('pointerleave',()=>{if(!smartMode())return;if(smartTimer!==null){clearTimeout(smartTimer);smartTimer=null;}smartWanted=null;});
canvas.addEventListener('wheel',e=>{if(!smartActive()||!e.deltaY)return;if(busy||!smartHighlight()||e.shiftKey||e.ctrlKey||e.altKey||e.metaKey){smartKeep();return;}let h=pickFace(e.clientX,e.clientY),r=smartResult;if(!h||h.group!==r.g||!SA.contains(r.list[r.index].ids,h.local)){smartKeep();return;}r.x=e.clientX;r.y=e.clientY;e.preventDefault();e.stopImmediatePropagation();smartStep(e.deltaY>0?1:-1);},{capture:true,passive:false});

const geoControls=['geoMode','geoMerge','geoAngle','geoReach','geoTol','geoFit','geoTurn','geoDiameterTol','geoRatio','geoSteps','geoView','geoPhoto','geoPhotoClear'];
function geoStatus(s){$('geoStatus').textContent=s;$('status').textContent=s;}
function geoCount(){let n=0;for(let mask of geoMasks.values())for(let x of mask)n+=x;return n;}
function geoPending(){return geoMasks.size>0;}
function geoUI(){let active=geoEnabled&&enabled&&!!tri&&!busy&&!autoProposal&&!!G&&!!A,has=geoPending();$('geoStart').disabled=busy||!enabled||!tri||!!autoProposal||!G||!A;$('geoStart').setAttribute('aria-pressed',String(geoEnabled));$('geoStart').textContent=geoEnabled?'Geometrieauswahl beenden':'Geometrieauswahl aktivieren';for(let id of geoControls)$(id).disabled=!active;for(let id of ['geoGrow','geoShrink','geoClear','geoApply','geoProtect'])$(id).disabled=!active||!has;$('geoDraw').disabled=!active||$('geoMode').value!=='lasso';$('geoLassoRun').disabled=!active||geoPoly.length<3||geoDrawing;$('geoLassoClear').disabled=!active||(!geoDrawing&&!geoPoly.length);let gm=$('geoMode').value;$('geoTube').hidden=!['tube','curved','shape'].includes(gm);$('geoCurveOptions').hidden=gm!=='curved';$('geoShapeOptions').hidden=gm!=='shape';$('geoFitLabel').textContent=gm==='shape'?'Krümmungsskala':'Rohr-Fit-Radius';$('geoFitHint').textContent=gm==='shape'?'Skala für die Krümmungsabweichung (relativ zur größten Abmessung).':gm==='curved'?'Lokale Zylinderanpassung. Fit-Radius zum Rohrdurchmesser passend einstellen.':'Lokaler gerader Zylinderabschnitt. Bei unklarer Form bricht die Erkennung ab.';$('geoLasso').hidden=$('geoMode').value!=='lasso';$('geoDraw').textContent=geoDrawing?'Zeichnen beenden':'Lasso zeichnen';symUI();}
function geoReset(){symReset();geoEnabled=false;geoMasks.clear();geoGraphCache=null;geoPoly=[];geoDrawing=false;geoStroke=null;$('geoLassoOverlay').style.pointerEvents='none';$('geoLassoOverlay').replaceChildren();$('geoView').value='marked';geoStatus('Aktivieren, Oberfläche antippen und die Auswahl vor Übernahme prüfen.');}
function geoBlock(g){let mask=autoProtection.get(g);return t=>{if(hiddenFace(g,t))return true;if(hideOnly&&geoEnabled)return false;if(clipAxis>=0){let hit=strokeChunk(g,t);if(!hit||!sectionFaceAllowed(hit.c,hit.i))return true;}if(mask?.[t])return true;if(!autoLocked.size)return false;let l=0,h=g.chunks.length-1;while(l<=h){let k=(l+h)>>1,c=g.chunks[k];if(t<c.local)h=k-1;else if(t>=c.local+c.n)l=k+1;else return autoLocked.has(C.faceKey(c.c,t-c.local));}return true;};}
function geoPreview(){autoRestore();if(!geoPending()||$('geoView').value==='original')return;let visible=null;let mode=$('geoView').value,k=mode==='marked'?0x00e5c4:parseInt($('paintColor').value.slice(1),16);for(let [g,mask] of geoMasks){for(let c of g.chunks){let tmp=null;for(let i=0;i<c.n;i++){if(!mask[c.local+i]||!hideOnly&&(!editFaceAllowed(c,i,visible)||autoProtection.get(g)?.[c.local+i]||autoLocked.has(C.faceKey(c.c,i))))continue;if(!tmp)tmp=c.c.slice();C.flatColor(tmp,i*9,mode==='marked'&&symAdded.get(g)?.[c.local+i]?0xc084fc:k);}if(tmp){autoDisplayed.add(c);upload({...c,c:tmp});}}}dirty=true;}
function geoSummary(extra=''){let count=geoCount();geoStatus(count.toLocaleString('de-DE')+' ausgewählte Dreiecke · '+(100*count/Math.max(1,tri)).toFixed(2)+' % des Netzes'+(extra?'\n'+extra:'')+'\nZielfarbe oben einstellen. Vorschau prüfen, dann einfärben oder schützen.');}
function geoCombine(g,mask,mode=$('geoMerge').value){symForget();if(mode==='replace')geoMasks.clear();let previous=geoMasks.get(g);if(mode==='subtract'&&!previous)return;let out=G.merge(previous,mask,mode);if(out.some(x=>x))geoMasks.set(g,out);else geoMasks.delete(g);}
async function geoGraph(g){let angle=Number($('geoAngle').value);if(geoGraphCache?.g===g&&geoGraphCache.angle===angle)return geoGraphCache.graph;geoGraphCache=null;let t=await topology(g),graph=await A.graph(t,angle,C,x=>geoStatus('Geometrische Kanten · '+Math.round(x*100)+' %'),next);geoGraphCache={g,angle,graph};return graph;}
async function geoAt(hit){let mode=$('geoMode').value;if(mode==='lasso'){geoStatus('Lasso zeichnen und Kontur auswählen.');return;}let g=hit.group,block=geoBlock(g),graph=await geoGraph(g),t=await topology(g),span=Math.max(...lastDims);let opt={mode,angle:Number($('geoAngle').value),reach:span*Number($('geoReach').value)/100,tolerance:span*Number($('geoTol').value)/100,fitReach:span*Number($('geoFit').value)/100,maxTurn:Number($('geoTurn').value),radiusTolerance:Number($('geoDiameterTol').value),ratio:Number($('geoRatio').value)},progress=x=>geoStatus('Fläche verfolgen · '+Math.round(x*100)+' %');if(['curved','shape'].includes(mode)&&!B)throw Error('Neues Geometriemodul fehlt. Webseite neu laden.');let result=mode==='curved'?await B.curved(t,graph,hit.local,opt,block,G,next,progress):mode==='shape'?await B.shape(t,graph,hit.local,opt,block,G,next,progress):await G.select(t,graph,hit.local,opt,block,next,progress);geoCombine(g,result.mask);lastSectionSeed=geoMasks.get(g)?.[hit.local]?{g,t:hit.local}:null;geoPreview();let message=result.fit?'Rohr-Fit: Ø '+fmt2(result.fit.radius*2)+' '+unit2(lastUnits)+' · radialer Fit-Fehler '+(result.fit.rms*100).toFixed(1)+' %':'';if(mode==='curved')message+='\n'+result.steps+' lokale Abschnitte geprüft. Ende Richtung 1: '+result.stops[0]+'; Richtung 2: '+result.stops[1]+'. Vollständigkeit kontrollieren.';if(mode==='shape')message='Formwechsel-Prüfung: '+result.stopped.toLocaleString('de-DE')+' abgewiesene Übergangsversuche. Kleinere Auswahl ist beabsichtigt; bei Bedarf Toleranz anpassen.';geoSummary(message);}
function geoClear(){autoRestore();symReset();geoMasks.clear();geoPoly=[];geoDrawing=false;geoStroke=null;geoDrawOverlay();geoStatus('Auswahl gelöscht. Modellfarben unverändert.');ui();}
function geoStop(){hideOnly=false;geoClear();geoEnabled=false;geoGraphCache=null;geoDrawOverlay();ui();}
function geoActivate(){if(sectionPicking)return;if(photoMode()||photoProposal)return;if(stroke)strokeCancel();if(busy||autoProposal||!tri||!G||!A)return;if(geoEnabled){if(geoPending()&&!confirm('Unübernommene Flächenauswahl verwerfen?'))return;geoStop();return;}if(autoProtectionVisible)autoRestore();geoEnabled=true;magPick='';sample=false;$('autoSeedMode').checked=false;$('autoProtectMode').value='off';filterMode=0;$('colorMode').value='0';showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');dirty=true;geoStatus('Geometriewerkzeug aktiv. Oberfläche antippen oder Lasso zeichnen.');ui();}
async function geoMorph(grow){if(busy||!geoPending())return;busy=true;ui();try{symForget();for(let [g,mask] of [...geoMasks]){let graph=await geoGraph(g),out=await G.morph(mask,graph.nb,grow,geoBlock(g),Number($('geoSteps').value),next);if(out.some(x=>x))geoMasks.set(g,out);else geoMasks.delete(g);}geoPreview();geoSummary();}catch(e){geoStatus(e.message);}finally{busy=false;ui();}}
async function geoApply(protect=false){if(hideOnly){hideStatus('Ausblendauswahl: zuerst ausblenden oder Modus beenden.');return;}if(busy||!geoPending())return;let gapCount=0;try{let count=geoCount();if(!confirm(count.toLocaleString('de-DE')+' Dreiecke '+(protect?'vor automatischer Korrektur schützen?':'mit der gewählten Farbe einfärben?')))return;autoRestore();if(protect){for(let [g,mask] of geoMasks){let old=autoProtection.get(g);if(!old){old=new Uint8Array(g.count);autoProtection.set(g,old);}for(let i=0;i<mask.length;i++)if(mask[i])old[i]=1;}protectionInfo();}else{let entries=[];for(let [g,mask] of geoMasks)for(let c of g.chunks){let count=0;for(let i=0;i<c.n;i++)if(mask[c.local+i])count++;if(!count)continue;let ids=new Uint32Array(count),k=0;for(let i=0;i<c.n;i++)if(mask[c.local+i])ids[k++]=i;entries.push([c,ids]);}busy=true;ui();const k=parseInt($('paintColor').value.slice(1),16);if($('paintGapFill').checked){let result=await applyWithResidual(entries,k,1,{angle:Number($('geoAngle').value)});count=result.count;gapCount=result.extra;}else count=applySelection(entries,k);if(!count){let reason=$('paintStatus').textContent;geoPreview();geoStatus(reason+' Markierung bleibt erhalten.');ui();return;}}geoMasks.clear();symReset();geoStatus(count.toLocaleString('de-DE')+' Dreiecke '+(protect?'geschützt.':'eingefärbt.'+(visibilityScope()?' Nur im aktuellen Blick sichtbare Dreiecke berücksichtigt.':'')+' Rückgängig und 3MF-Export verfügbar.')+(gapCount?' '+gapCount+' Restdreiecke geschlossen.':''));}catch(e){geoStatus('Übernahme fehlgeschlagen: '+e.message);}finally{busy=false;ui();}}
function geoDrawOverlay(){let svg=$('geoLassoOverlay'),w=canvas.clientWidth,h=canvas.clientHeight;svg.style.pointerEvents=geoDrawing?'auto':'none';svg.style.cursor=geoDrawing?'crosshair':'default';svg.replaceChildren();if(!geoEnabled||$('geoMode').value!=='lasso'||!w||!h)return;svg.setAttribute('viewBox','0 0 '+w+' '+h);if(geoDrawing){let rect=document.createElementNS('http://www.w3.org/2000/svg','rect');rect.setAttribute('width',w);rect.setAttribute('height',h);rect.setAttribute('fill','transparent');rect.style.pointerEvents='all';svg.append(rect);}if(!geoPoly.length)return;let p=document.createElementNS('http://www.w3.org/2000/svg',geoDrawing?'polyline':'polygon');p.setAttribute('points',geoPoly.map(([x,y])=>x*w+','+y*h).join(' '));p.setAttribute('fill',geoDrawing?'none':'#00e5c430');p.setAttribute('stroke','#00e5c4');p.setAttribute('stroke-width','2');p.setAttribute('stroke-dasharray','5 3');svg.append(p);}
function geoDrawToggle(){if(!geoDrawing){if(explodeAmount!==0){geoStatus('Explosion zuerst auf 0 % setzen.');return;}geoPoly=[];geoDrawing=true;geoStatus('Mit Finger oder Maus eine geschlossene Kontur zeichnen.');}else{geoDrawing=false;geoStroke=null;}geoDrawOverlay();ui();}
function geoCoord(e){let r=$('geoLassoOverlay').getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))];}
const geoSvg=$('geoLassoOverlay');function invalidateGeoContour(){if(geoPoly.length||geoDrawing){geoPoly=[];geoDrawing=false;geoStroke=null;geoDrawOverlay();geoUI();}}for(let b of document.querySelectorAll('[data-view],#fit,#ortho,#section2,#clipAxis2,#clipSlide,#clipFlip,#clipReset,#explode2,#partsAll,#partsNone,#colorChoice,#colorMode')){b.addEventListener('click',invalidateGeoContour);b.addEventListener('input',invalidateGeoContour);b.addEventListener('change',invalidateGeoContour);}canvas.addEventListener('wheel',invalidateGeoContour);window.addEventListener('resize',invalidateGeoContour);
geoSvg.addEventListener('pointerdown',e=>{if(!geoDrawing||geoStroke!==null)return;e.preventDefault();geoSvg.setPointerCapture(e.pointerId);geoStroke=e.pointerId;geoPoly=[geoCoord(e)];geoDrawOverlay();});
geoSvg.addEventListener('pointermove',e=>{if(e.pointerId!==geoStroke)return;let p=geoCoord(e),old=geoPoly[geoPoly.length-1];if(Math.hypot(p[0]-old[0],p[1]-old[1])>.003&&geoPoly.length<600){geoPoly.push(p);geoDrawOverlay();}});
geoSvg.addEventListener('pointerup',e=>{if(e.pointerId!==geoStroke)return;geoStroke=null;geoDrawing=false;geoDrawOverlay();ui();});
geoSvg.addEventListener('pointercancel',()=>{geoStroke=null;geoDrawing=false;geoPoly=[];geoDrawOverlay();ui();});
async function geoLassoSelect(){if(busy||geoDrawing||geoPoly.length<3)return;busy=true;ui();try{if(explodeAmount!==0)throw Error('Explosion zuerst auf 0 % setzen.');await readback();autoRestore();dirty=true;render();let w=canvas.width,h=canvas.height,poly=geoPoly.map(p=>[p[0]*w,(1-p[1])*h]),x0=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[0])))),x1=Math.min(w,Math.ceil(Math.max(...poly.map(p=>p[0])))),y0=Math.max(0,Math.floor(Math.min(...poly.map(p=>p[1])))),y1=Math.min(h,Math.ceil(Math.max(...poly.map(p=>p[1])))),ww=x1-x0,hh=y1-y0;if(ww<=0||hh<=0||ww*hh>4500000)throw Error('Lasso zu groß oder leer. Kleineren Bereich wählen.');let data=new Uint8Array(ww*hh*4),dither=gl.isEnabled(gl.DITHER);try{gl.disable(gl.DITHER);gl.enable(gl.SCISSOR_TEST);gl.scissor(x0,y0,ww,hh);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();gl.readPixels(x0,y0,ww,hh,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError()!==gl.NO_ERROR)throw Error('Grafikpuffer konnte nicht gelesen werden.');}finally{pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);gl.clearColor(.075,.105,.14,1);dirty=true;render();}let ids=G.pixelIds(data,ww,hh,poly,x0,y0),maps=new Map(),blockers=new Map();for(let id of ids){let hit=findFace(id);if(!hit)continue;if(!blockers.has(hit.group))blockers.set(hit.group,geoBlock(hit.group));if(blockers.get(hit.group)(hit.local))continue;let m=maps.get(hit.group);if(!m){m=new Uint8Array(hit.group.count);maps.set(hit.group,m);}m[hit.local]=1;}let mode=$('geoMerge').value;symForget();if(mode==='replace')geoMasks.clear();for(let [g,m] of maps)geoCombine(g,m,mode==='replace'?'add':mode);geoPoly=[];geoDrawOverlay();geoPreview();geoSummary('Lasso erfasst sichtbare Pixel; sehr kleine oder verdeckte Dreiecke können fehlen.');}catch(e){geoStatus(e.message);}finally{busy=false;ui();}}
$('geoStart').onclick=geoActivate;$('geoMode').onchange=()=>{geoPoly=[];geoDrawing=false;geoDrawOverlay();geoUI();};$('geoAngle').onchange=()=>{geoGraphCache=null;};$('geoClear').onclick=()=>{if(!busy)geoClear();};$('geoGrow').onclick=()=>geoMorph(true);$('geoShrink').onclick=()=>geoMorph(false);$('geoApply').onclick=()=>geoApply(false);$('geoProtect').onclick=()=>geoApply(true);
$('geoView').onchange=()=>{try{geoPreview();}catch(e){geoStatus(e.message);}};$('geoDraw').onclick=geoDrawToggle;$('geoLassoRun').onclick=geoLassoSelect;$('geoLassoClear').onclick=()=>{geoDrawing=false;geoStroke=null;geoPoly=[];geoDrawOverlay();geoUI();};
for(let id of ['geoReach','geoTol','geoFit'])$(id).oninput=e=>$(id+'Text').textContent=Number(e.target.value).toLocaleString('de-DE')+' %';
$('paintColor').addEventListener('input',()=>{if(geoEnabled&&geoPending()&&!busy&&$('geoView').value==='corrected')try{geoPreview();}catch(e){geoStatus(e.message);}});
$('paintPreset').addEventListener('change',()=>{if(geoEnabled&&geoPending()&&!busy&&$('geoView').value==='corrected')queueMicrotask(()=>{try{geoPreview();}catch(e){geoStatus(e.message);}});});
$('geoPhoto').onchange=async e=>{let f=e.target.files[0];e.target.value='';if(!f)return;let token=++geoPhotoToken,url=URL.createObjectURL(f);try{let im=new Image();im.src=url;await im.decode();if(token!==geoPhotoToken)return;let c=$('geoPhotoCanvas'),scale=Math.min(1,1400/Math.max(im.naturalWidth,im.naturalHeight));c.width=Math.max(1,Math.round(im.naturalWidth*scale));c.height=Math.max(1,Math.round(im.naturalHeight*scale));c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);c.hidden=false;$('geoPhotoStatus').textContent='Foto lokal geladen. Farbe antippen (Beleuchtung kann Farbtöne verfälschen).';}catch(err){$('geoPhotoStatus').textContent='Bild konnte nicht geöffnet werden: '+err.message;}finally{URL.revokeObjectURL(url);}};
$('geoPhotoClear').onclick=()=>{geoPhotoToken++;let c=$('geoPhotoCanvas');c.hidden=true;c.width=c.height=1;$('geoPhotoStatus').textContent='Kein Referenzbild geladen.';};
$('geoPhotoCanvas').onclick=e=>{if(busy||!geoEnabled||autoProposal)return;let c=$('geoPhotoCanvas'),r=c.getBoundingClientRect(),scale=Math.min(r.width/c.width,r.height/c.height),x=Math.floor((e.clientX-r.left-(r.width-c.width*scale)/2)/scale),y=Math.floor((e.clientY-r.top-(r.height-c.height*scale)/2)/scale);if(x<0||y<0||x>=c.width||y>=c.height)return;let v=c.getContext('2d').getImageData(x,y,1,1).data;if(!v[3])return;let k=C.key(v[0],v[1],v[2]);$('paintColor').value='#'+C.hex(k);$('geoPhotoStatus').textContent='Zielfarbe #'+C.hex(k)+' übernommen.';if(geoPending()&&$('geoView').value==='corrected')geoPreview();};

let seedPoints=[],issuePage=0,selectedIssue=-1,issueIgnored=new Set();
const pageSize=30;
function seedInfo(){dirty=true;let counts=new Map();for(let x of seedPoints)counts.set(x.k,(counts.get(x.k)||0)+1);$('autoSeedRead').textContent=seedPoints.length+' Referenzpunkte'+([...counts].length?' · '+[...counts].map(([k,n])=>'#'+C.hex(k)+': '+n).join(' · '):'');}
function drawSeeds(){let svg=$('seedOverlay23');svg.replaceChildren();let mode=$('autoMode').value,points=mode==='magnetic'?($('autoMagLocal').checked?magPoints:[]):seedPoints;if(!enabled||autoProposal||geoEnabled||!['guided','magnetic'].includes(mode)||!lastMVP||!tri||explodeAmount!==0)return;let w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;svg.setAttribute('viewBox','0 0 '+w+' '+h);for(let i=0;i<points.length;i++){let p=points[i];if(hiddenParts.has(p.g.part))continue;let v=p.pt.map((x,j)=>(x-center[j])/radius).concat(1),q=[0,0,0,0];for(let j=0;j<4;j++)for(let k=0;k<4;k++)q[j]+=lastMVP[k*4+j]*v[k];if(q[3]<=0||Math.abs(q[0]/q[3])>1||Math.abs(q[1]/q[3])>1)continue;let x=(q[0]/q[3]+1)*w/2,y=(1-q[1]/q[3])*h/2,c=document.createElementNS('http://www.w3.org/2000/svg','circle'),t=document.createElementNS('http://www.w3.org/2000/svg','text');c.setAttribute('cx',x);c.setAttribute('cy',y);c.setAttribute('r',7);c.style.fill='#'+C.hex(p.k);c.style.stroke='#fff';t.setAttribute('x',x+10);t.setAttribute('y',y-8);t.textContent=String(i+1);svg.append(c,t);}}
function issueActive(id){return !issueIgnored.has(id);}
function activeSummary(){let count=0,area=0,regions=0;for(let x of autoProposal?.issues||[])if(issueActive(x.id)){count+=x.count;area+=x.area;regions++;}return {count,area,regions};}
function reviewReset(){issuePage=0;selectedIssue=-1;issueIgnored.clear();$('autoReview').hidden=true;$('autoIssueList').replaceChildren();$('autoFocus').checked=false;}
function reviewRender(){let p=autoProposal;$('autoReview').hidden=!p;if(!p)return;let list=p.issues, pages=Math.max(1,Math.ceil(list.length/pageSize));issuePage=Math.max(0,Math.min(pages-1,issuePage));$('autoPage').textContent=(issuePage+1)+' / '+pages;$('autoPrev').disabled=busy||issuePage===0;$('autoNext').disabled=busy||issuePage+1===pages;$('autoIssueList').replaceChildren();
 for(let x of list.slice(issuePage*pageSize,(issuePage+1)*pageSize)){let row=document.createElement('div'),ck=document.createElement('input'),b=document.createElement('button'),sw=document.createElement('span');ck.type='checkbox';ck.checked=issueActive(x.id);ck.disabled=busy;ck.setAttribute('aria-label','Fehler '+x.number+' übernehmen');ck.onchange=()=>{if(ck.checked)issueIgnored.delete(x.id);else issueIgnored.add(x.id);autoPreview($('autoView').value);reviewRender();autoUI();};b.type='button';b.disabled=busy;b.textContent='#'+x.number+' · '+x.count.toLocaleString('de-DE')+' Dreiecke · '+fmt2(x.area)+' Flächeneinheiten²'+(x.from===D.NONE||A.distance(x.from,x.target)>130?' · Kontrastdetail prüfen':'');b.setAttribute('aria-pressed',String(selectedIssue===x.id));b.onclick=()=>focusIssue(x);sw.style.cssText='display:inline-flex;align-items:center;gap:4px;white-space:nowrap';for(let k of [x.from,x.target]){let c=document.createElement('span');c.style.cssText='display:inline-block;width:18px;height:18px;border:1px solid #8494a2;border-radius:4px;background:'+(k===D.NONE?'linear-gradient(45deg,#333,#eee)':'#'+C.hex(k));c.title=k===D.NONE?'Mehrere Ausgangsfarben':'#'+C.hex(k);if(sw.childNodes.length)sw.append(document.createTextNode('→'));sw.append(c);}row.append(ck,b,sw);$('autoIssueList').append(row);}
 let a=activeSummary();$('autoReviewRead').textContent=a.regions.toLocaleString('de-DE')+' von '+list.length.toLocaleString('de-DE')+' Bereichen zur Übernahme gewählt · '+a.count.toLocaleString('de-DE')+' Dreiecke · '+(100*a.area/Math.max(1e-20,p.totalArea)).toFixed(3)+' % der Oberfläche';$('autoOnly').disabled=busy||selectedIssue<0||!list.some(x=>x.id===selectedIssue);}
function focusIssue(x){selectedIssue=x.id;hiddenParts.clear();$('partList').querySelectorAll('input').forEach(n=>n.checked=true);stopClip();filterMode=0;explodeAmount=0;$('explode2').value=0;$('explodeRead').textContent='0 %';$('section2').setAttribute('aria-pressed','false');$('clipRead').textContent='Schnitt aus';$('colorMode').value='0';let p=x.lo.map((v,i)=>(v+x.hi[i])/2),q=p.map((v,i)=>(v-center[i])/radius);focusPoint23=q;pan=[0,0];let d=Math.hypot(...x.hi.map((v,i)=>v-x.lo[i]))/radius;orth=true;$('ortho').textContent='Orthogonal';$('ortho').setAttribute('aria-pressed','true');dist=3.3;focusScale23=Math.max(.012,Math.min(1.6,Math.max(d*.8,.012)/Math.min(1,canvas.clientWidth/Math.max(1,canvas.clientHeight))));$('autoFocus').checked=true;$('autoView').value='marked';showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');autoPreview('marked');reviewRender();dirty=true;dirty=true;}
function pickSeed(hit){let k=parseInt($('paintColor').value.slice(1),16),index=seedPoints.findIndex(x=>x.g===hit.group&&x.t===hit.local);if(index>=0)seedPoints.splice(index,1);if(seedPoints.length>=32){autoStatus('Maximal 32 Referenzpunkte. Zuerst einen entfernen.');return;}let j=hit.t*9,p=hit.chunk.p,pt=[(p[j]+p[j+3]+p[j+6])/3,(p[j+1]+p[j+4]+p[j+7])/3,(p[j+2]+p[j+5]+p[j+8])/3];seedPoints.push({g:hit.group,t:hit.local,k,pt});dirty=true;seedInfo();autoStatus('Referenzpunkt #'+C.hex(k)+' gesetzt. Weitere Flächen antippen oder Fehler analysieren.');}
function fourKeys(){return [1,2,3,4].map(i=>parseInt($('autoP'+i).value.slice(1),16));}
function nearest(k,keys){let d=Infinity,b=k;for(let x of keys){let z=A.distance(k,x);if(z<d){d=z;b=x;}}return b;}
function updateMode(){dirty=true;magPick='';let guided=$('autoMode').value==='guided';$('autoGuide').hidden=!guided;if(!guided)$('autoSeedMode').checked=false;autoUI();}
$('autoMode').onchange=updateMode;$('autoReach').oninput=e=>$('autoReachText').textContent=e.target.value+' %';
$('autoSeedMode').onchange=e=>{magPick='';if(e.target.checked){$('autoProtectMode').value='off';sample=false;autoStatus('Zielfarbe wählen und richtige Oberfläche antippen.');}autoUI();};
$('autoRemoveSeed').onclick=()=>{seedPoints.pop();seedInfo();};$('autoClearSeeds').onclick=()=>{seedPoints=[];seedInfo();};
$('autoPrev').onclick=()=>{issuePage--;reviewRender();};$('autoNext').onclick=()=>{issuePage++;reviewRender();};
$('autoFocus').onchange=()=>autoPreview($('autoView').value);
$('autoAll').onclick=()=>{if(!confirm('Alle Vorschläge zur Übernahme wählen? Auch echte Details können betroffen sein.'))return;issueIgnored.clear();autoPreview($('autoView').value);reviewRender();autoUI();};
$('autoNone').onclick=()=>{for(let x of autoProposal?.issues||[])issueIgnored.add(x.id);autoPreview($('autoView').value);reviewRender();autoUI();};
$('autoOnly').onclick=()=>{if(selectedIssue<0||!confirm('Nur diesen Fehler übernehmen? Alle übrigen Vorschläge werden verworfen.'))return;for(let x of autoProposal.issues)if(x.id!==selectedIssue)issueIgnored.add(x.id);else issueIgnored.delete(x.id);autoCommit();};

function autoStatus(s){$('autoStatus').textContent=s;}
function protectionInfo(){let n=0;for(let a of autoProtection.values())for(let v of a)n+=v?1:0;$('autoProtectRead').textContent=n.toLocaleString('de-DE')+' lokal geschützte Dreiecke · '+[...autoLocked].map(k=>'#'+C.hex(k)).join(', ')+(autoLocked.size?' geschützt':'keine global geschützte Farbe');}
function autoUI(){let off=busy||!tri||!enabled||!A||!D||geoEnabled||photoMode()||!!photoProposal, pending=!!autoProposal;for(let id of autoIds)$(id).disabled=off||pending;for(let id of ['autoView','autoApply','autoCancel'])$(id).disabled=off||!pending;$('autoApply').disabled=off||!pending||!activeSummary().count;for(let id of ['autoFocus','autoAll','autoNone'])$(id).disabled=off||!pending;$('autoOnly').disabled=off||!pending||selectedIssue<0;$('autoShowProtect').setAttribute('aria-pressed',String(autoProtectionVisible));if(!A||!D)autoStatus('Korrekturmodul fehlt. Webseite neu laden.');magUI();}
function autoReset(){autoProposal=null;autoDisplayed.clear();autoLocked.clear();autoProtection.clear();autoProtectionVisible=false;seedPoints=[];magReset();seedInfo();reviewReset();$('autoSeedMode').checked=false;$('autoView').value='original';$('autoProtectMode').value='off';protectionInfo();autoStatus('Fehler analysieren, Vorschau prüfen, dann übernehmen.');}
function autoRestore(){for(let c of autoDisplayed)upload(c);autoDisplayed.clear();autoProtectionVisible=false;dirty=true;}
function autoPreview(mode){autoRestore();if(!autoProposal||mode==='original'){dirty=true;return;}for(let e of autoProposal.edits){let tmp=e.c.c.slice();for(let j=0;j<e.ix.length;j++){if((mode==='selected'&&!issueActive(e.issueIds[j]))||(mode==='marked'&&$('autoFocus').checked&&selectedIssue>=0&&e.issueIds[j]!==selectedIssue))continue;let i=e.ix[j]*9,k=mode==='marked'?(C.faceKey(e.c.c,e.ix[j])===0xff00ff?0xffff00:0xff00ff):e.keys[j];C.flatColor(tmp,i,k);}autoDisplayed.add(e.c);upload({...e.c,c:tmp});}dirty=true;}
function autoShowProtection(){if(autoProtectionVisible){autoRestore();autoUI();return;}autoRestore();for(let c of chunks||[]){let mask=autoProtection.get(c.group),tmp=null;for(let i=0;i<c.n;i++){if(!mask?.[c.local+i]&&!autoLocked.has(C.faceKey(c.c,i)))continue;if(!tmp)tmp=c.c.slice();C.flatColor(tmp,i*9,0x00e5c4);}if(tmp){autoDisplayed.add(c);upload({...c,c:tmp});}}autoProtectionVisible=true;dirty=true;autoUI();}
async function autoProtectAt(hit,x,y){autoRestore();let mode=$('autoProtectMode').value;if(mode==='color'){let k=C.faceKey(hit.chunk.c,hit.t);if(autoLocked.has(k))autoLocked.delete(k);else autoLocked.add(k);protectionInfo();autoStatus('Globalen Farbschutz aktualisiert.');return;}let g=hit.group,point=pickPoint(x,y),t=await topology(g),labels=A.colorsOf(g,C),ids=await C.region(t,hit.local,labels,{same:true,angle:Number($('paintAngle').value),radius:Math.max(...lastDims)*Number($('paintRadius').value)/100,point:point||undefined},next);let mask=autoProtection.get(g);if(!mask){mask=new Uint8Array(g.count);autoProtection.set(g,mask);}let v=mask[hit.local]?0:1;for(let i of ids)mask[i]=v;protectionInfo();autoStatus(ids.length.toLocaleString('de-DE')+' Dreiecke '+(v?'geschützt':'freigegeben')+'. Erneut antippen schaltet den Schutz um.');}
function autoDiscard(){autoRestore();autoProposal=null;reviewReset();$('autoView').value='original';autoStatus('Vorschläge verworfen. Modellfarben unverändert.');ui();}
async function autoRun(){if(smartMode()){smartStatus('Für globale Farbkorrektur zuerst ein anderes Farbwerkzeug wählen.');return;}if(sectionPicking)return;if(visibilityScope()){autoStatus('Zuerst alles einblenden und Sichtbegrenzung deaktivieren.');return;}if(photoMode()||photoProposal)return;if(stroke)strokeCancel();if(geoEnabled)return;if(busy||!enabled||!tri||autoProposal||!A||!D)return;let mode=$('autoMode').value,magnetic=mode==='magnetic';if(magnetic&&!M){autoStatus('Magnetisches Korrekturmodul fehlt.');return;}if(magnetic&&$('autoMagLocal').checked&&!magPoints.length){autoStatus('Zuerst Bereichspunkt setzen und die betroffene Stelle antippen.');return;}if(magnetic&&$('autoMagA').value===$('autoMagB').value){autoStatus('Zwei unterschiedliche Farben wählen.');return;}if(magnetic&&!$('autoMagLocal').checked&&!confirm('Alle Grenzen zwischen diesen beiden Farben analysieren? Die Vorschläge werden noch nicht übernommen.'))return;if(mode==='guided'&&!seedPoints.length){autoStatus('Zuerst Referenzpunkte mit der gewünschten Zielfarbe setzen.');return;}busy=true;ui();let e=epoch;try{autoRestore();await readback();isAlive(e);$('autoProtectMode').value='off';$('autoSeedMode').checked=false;magPick='';reviewReset();let opts={mode,spots:$('autoSpots').checked,edges:$('autoEdges').checked,geometry:$('autoGeometry').checked,palette:$('autoPalette').checked,strength:Number($('autoStrength').value),angle:Math.min(75,Number($('paintAngle').value)),locked:autoLocked,radius:Math.max(...lastDims)*Number($('autoReach').value)/100},edits=[],total=0,totalArea=0,changedArea=0,allIssues=[],counts={spots:0,edges:0,palette:0,guided:0},skipped=false,forced=!magnetic&&$('autoFour').checked,keys4=fourKeys(),magStats={band:0,before:0,after:0};
 for(let g of groups){let t=await topology(g),labels=A.colorsOf(g,C),mask=autoProtection.get(g),result=magnetic?await M.analyze(t,labels,{...opts,protectedFaces:mask,colorA:parseInt($('autoMagA').value.slice(1),16),colorB:parseInt($('autoMagB').value.slice(1),16),magnetAngle:Number($('autoMagAngle').value),magnetWidth:Math.max(...lastDims)*Number($('autoMagWidth').value)/100,scope:$('autoMagLocal').checked?magPoints.filter(x=>x.g===g).map(x=>x.pt):undefined,scopeRadius:Math.max(...lastDims)*Number($('autoMagRadius').value)/100},C,A,(stage,p)=>autoStatus(stage+' · '+g.label+' · '+Math.round(p*100)+' %'),next):await D.analyze(t,labels,{...opts,protectedFaces:mask,seeds:seedPoints.filter(x=>x.g===g)},C,A,(stage,p)=>autoStatus(stage+' · '+g.label+' · '+Math.round(p*100)+' %'),next);isAlive(e);if(result.magnet){magStats.band+=result.magnet.band||0;magStats.before+=result.magnet.before?.len||0;magStats.after+=result.magnet.after?.len||0;}
  if(forced&&opts.strength>0){for(let i=0;i<labels.length;i++){if(labels[i]===D.NONE||autoLocked.has(labels[i])||mask?.[i])continue;let k=nearest(result.out[i],keys4);if(k!==result.out[i]){result.out[i]=k;if(!result.reason[i])result.reason[i]=3;}if(result.out[i]===labels[i])result.reason[i]=0;}}
  for(let v of result.reason)if(v)counts[['','spots','edges','palette','guided'][v]]++;skipped||=result.skippedPalette;
  let rev=await D.issues(t,labels,result,C,A,(stage,p)=>autoStatus(stage+' · '+g.label+' · '+Math.round(p*100)+' %'),next);let offset=allIssues.length;for(let x of rev.list)allIssues.push({...x,id:x.id+offset});totalArea+=rev.total;changedArea+=rev.changedArea;
  for(let c of g.chunks){let n=0;for(let i=0;i<c.n;i++)if(result.reason[c.local+i])n++;if(!n)continue;let ix=new Uint32Array(n),keys=new Uint32Array(n),issueIds=new Uint32Array(n),old=new Uint8Array(n*9),j=0;for(let i=0;i<c.n;i++){let k=c.local+i;if(!result.reason[k])continue;ix[j]=i;keys[j]=result.out[k];issueIds[j]=rev.ids[k]+offset;old.set(c.c.subarray(i*9,i*9+9),j*9);j++;}edits.push({c,ix,keys,issueIds,old});total+=n;if(total*21>budget)throw Error('Zu viele Vorschläge für den Rückgängig-Speicher. Reichweite oder Stärke reduzieren.');}}
 if(!total){autoStatus((magnetic?'Keine geeignete Änderung an dieser Farbgrenze. Farben, Bereich und Fangbreite prüfen.':'Keine verdächtigen Flächen nach den gewählten Kriterien.')+(skipped?' Farbabgleich wegen zu vieler Farben übersprungen.':''));return;}
 allIssues.sort((a,b)=>b.area-a.area||b.count-a.count);allIssues.forEach((x,i)=>x.number=i+1);autoProposal={edits,bytes:total*21,total,issues:allIssues,totalArea};for(let x of allIssues)issueIgnored.add(x.id);$('autoView').value='marked';filterMode=0;$('colorMode').value='0';showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');autoPreview('marked');autoStatus(total.toLocaleString('de-DE')+' vorgeschlagene Dreiecke · '+(100*changedArea/Math.max(1e-20,totalArea)).toFixed(3)+' % Oberfläche · '+allIssues.length.toLocaleString('de-DE')+' Bereiche'+(magnetic?'\nMagnetische Vorschau: '+magStats.band.toLocaleString('de-DE')+' Dreiecke im Fangbereich.\nLänge der Zweifarbgrenzen in betroffenen Objektgruppen: '+fmt2(magStats.before)+' → '+fmt2(magStats.after)+' '+unit2(lastUnits)+' (kein Qualitätsnachweis).':'')+'\nFlecken: '+counts.spots.toLocaleString('de-DE')+' · Grenzen: '+counts.edges.toLocaleString('de-DE')+' · Farbtöne: '+counts.palette.toLocaleString('de-DE')+' · Referenz: '+counts.guided.toLocaleString('de-DE')+'\nFehler antippen zum Heranzoomen. Keine Stelle vorausgewählt: nur ausdrücklich gewählte Korrekturen werden übernommen.'+(forced?'\nVier Zielfarben: geschützte und gemischte Flächen können weitere Farben behalten.':'')+(skipped?'\nFarbabgleich bei sehr vielen Farben übersprungen.':''));
 }catch(err){try{autoRestore();}catch(_){}autoProposal=null;reviewReset();autoStatus('Analyse fehlgeschlagen: '+err.message);}finally{busy=false;reviewRender();ui();}}
function autoCommit(){if(visibilityScope()){autoStatus('Zuerst alles einblenden und Sichtbegrenzung deaktivieren.');return;}if(busy||!autoProposal?.total||!activeSummary().count)return;try{autoRestore();let p=autoProposal,edits=[],total=0;for(let e of p.edits){let n=0;for(let id of e.issueIds)if(issueActive(id))n++;if(!n)continue;let ix=new Uint32Array(n),keys=new Uint32Array(n),old=new Uint8Array(n*9),k=0;for(let j=0;j<e.ix.length;j++){if(!issueActive(e.issueIds[j]))continue;ix[k]=e.ix[j];keys[k]=e.keys[j];old.set(e.old.subarray(j*9,j*9+9),k*9);k++;}edits.push({c:e.c,ix,keys,old});total+=n;}let op={edits,bytes:total*17,total};commitColor(op);autoProposal=null;reviewReset();autoStatus(op.total.toLocaleString('de-DE')+' Dreiecke korrigiert. Rückgängig verfügbar. 3MF exportieren zum Speichern.');$('autoView').value='original';}catch(err){autoStatus('Übernahme fehlgeschlagen: '+err.message);}ui();}
$('autoStrength').oninput=e=>$('autoStrengthText').textContent=e.target.value+' %';
$('autoAnalyze').onclick=autoRun;$('autoCancel').onclick=()=>{try{autoDiscard();}catch(e){autoStatus(e.message);}};$('autoApply').onclick=autoCommit;
$('autoView').onchange=e=>{try{autoPreview(e.target.value);}catch(err){autoStatus('Vorschau fehlgeschlagen: '+err.message);}};
$('autoClearProtect').onclick=()=>{try{autoRestore();autoLocked.clear();autoProtection.clear();protectionInfo();autoUI();}catch(e){autoStatus(e.message);}};
$('autoShowProtect').onclick=async()=>{if(busy)return;busy=true;ui();try{await readback();autoShowProtection();}catch(e){autoStatus(e.message);}finally{busy=false;ui();}};
$('autoProtectMode').onchange=e=>{magPick='';sample=false;$('autoSeedMode').checked=false;autoStatus(e.target.value==='off'?'Normaler Farbeditor aktiv.':'Zu schützende Fläche antippen. Erneut antippen entfernt Schutz.');ui();};

function status3(s){$('paintStatus').textContent=s;$('status').textContent=s;}
const MR=window.MeshRepair2133,RF=window.MeshRefine2129;
let repairPlan=null,repairMarks=null,repairUndo=null,repairInfo='';
const crackFilter=RepairWidth214.mount('repairCrack',resetCrackPlan);
function resetCrackPlan(){
 repairPlan=null;
 if(repairMarks?.phase==='planned'){repairMarks=null;repairInfo='';$('repairOverlay').replaceChildren();dirty=true;}
 $('repairStatus').textContent='Rissprüfung geändert. Bitte „Modell prüfen“ wählen.';
 repairUI();
}
function repairOptions(){return {degenerate:$('repairDegenerate').checked,holes:$('repairHoles').checked,cracks:$('repairCracks').checked,smooth:$('repairSmooth').checked,polygons:$('repairPolygons').checked};}
function repairRestriction(){
 if(visibilityScope()||explodeAmount!==0||sectionPicking||geoEnabled)return 'Vor der Reparatur Schnitt, Filter, Explosion und Flächenauswahl beenden.';
 if(autoProtection.size||autoLocked.size)return 'Vor Geometrieänderung expliziten Farb-/Flächenschutz aufheben.';
 if(autoProposal||photoProposal||geoPending())return 'Offene Vorschau zuerst übernehmen oder verwerfen.';
 return '';
}
function repairUI(){
 const restriction=repairRestriction(),off=busy||!!stroke||backupTask||!!backup?.saving||!tri||!MR||!!restriction;
 $('repairNotice').textContent=restriction;
 $('repairCracks').disabled=busy;$('repairCrackOpen').disabled=busy||!!stroke;
 $('repairCrackOptions').hidden=!$('repairCracks').checked;
 crackFilter.refresh(epoch,millimetersPerUnit(),busy);
 const unit=millimetersPerUnit()||Number($('repairCrackUnit').value);
 const maxWidth=tri&&unit&&lastDims?Math.max(...lastDims)*unit*.02/5:0;
 const hint=maxWidth>0&&maxWidth<1?'Bei diesem Modell sind durch Länge und Seitenverhältnis höchstens etwa '+maxWidth.toLocaleString('de-DE',{maximumSignificantDigits:3})+' mm möglich.':'';
 if($('repairCrackCap').textContent!==hint)$('repairCrackCap').textContent=hint;
 $('repairAnalyze').disabled=off;$('repairSmooth').disabled=busy;$('repairPolygons').disabled=busy;
 $('repairPrepare').disabled=off||!repairPlan||!PB||(!($('repairDegenerate').checked&&repairPlan.degenerate)&&!($('repairHoles').checked&&repairPlan.holes)&&!($('repairCracks').checked&&repairPlan.cracks)&&!($('repairSmooth').checked&&repairPlan.smoothing)&&!($('repairPolygons').checked&&repairPlan.polygons))||($('repairSmooth').checked&&!repairPlan?.smoothChecked)||($('repairPolygons').checked&&!repairPlan?.polygonChecked);
 $('repairUndo').disabled=off||!repairUndo||!PB;$('repairUndo').textContent=repairUndo?.kind==='refine'?'Vor Verfeinerung zurück':'Vor Reparatur zurück';refineUI();
 $('repairDeveloperInfo').textContent=repairInfo||'Noch keine Reparaturstellen ermittelt.';$('repairShowMarks').disabled=!repairMarks?.total||!!restriction||busy;$('repairShowMarks').textContent=repairMarks?.total?repairMarks.total.toLocaleString('de-DE')+' Stellen zeigen':'Stellen zeigen';
}
function repairClear(){
 repairPlan=null;repairMarks=null;repairUndo=null;repairInfo='';
 $('refineStatus').textContent='';$('refineStatus').hidden=true;
 $('repairOverlay').replaceChildren();$('repairStatus').textContent='Modell prüfen.';dirty=true;
}
function repairInvalidate(){
 localSurface?.invalidate();
 if(!repairPlan)return;repairPlan=null;
 if(repairMarks?.phase==='planned'){repairMarks=null;repairInfo='Analyse nach Farbänderung ungültig. Erneut prüfen.';$('repairStatus').textContent='Modell erneut prüfen.';}
 dirty=true;
}
function repairReport(p){
 return 'Flächenlose Dreiecke: '+p.degenerate+'\nOffene Kanten: '+p.openEdges+'\nMehrfach belegte Kanten: '+p.nonManifold+'\nOrientierungsfehler: '+p.winding+'\nKleine schließbare Dreieckslöcher: '+p.holes+'\nSchmale schließbare Spalten: '+p.cracks+'\nMehrkantige Lochkandidaten: '+(p.polygonChecked?p.polygons:'nicht geprüft')+(p.polygonNotes?.length?'\nLochhinweise: '+[...new Set(p.polygonNotes)].join(' · '):'')+'\nLokale Glättungsstellen: '+(p.smoothChecked?p.smoothing:'nicht geprüft')+(p.smoothNotes?.length?'\nGlättungshinweise: '+[...new Set(p.smoothNotes)].join(' · '):'')+(p.overflow?'\nZu viele offene Kanten für automatische Lochsuche.':'');
}
function updateRepairMarks(){
 if(repairPlan){repairMarks={...MR.collectMarks(repairPlan.items,repairOptions(),center,Math.max(...lastDims),C),phase:'planned'};repairInfo=repairReport(repairPlan)+'\nVorgesehene Reparaturstellen: '+repairMarks.total+' (nur ausgewählte Reparaturarten).';if(repairMarks.total)$('repairDeveloper').open=true;}
 dirty=true;repairUI();
}
async function repairAnalyze(){
 if($('repairAnalyze').disabled)return;
 repairPlan=null;repairMarks=null;repairInfo='';busy=true;ui();const e=epoch;
 try{
  if(autoProtectionVisible)autoRestore();
  await readback();isAlive(e);
  let items=[],degenerate=0,openEdges=0,nonManifold=0,winding=0,holes=0,cracks=0,smoothing=0,overflow=false,smoothNotes=[],polygonNotes=[],polygons=0;const smoothChecked=$('repairSmooth').checked,polygonChecked=$('repairPolygons').checked;
  const span=Math.max(...lastDims),maxEdge=span*.002;
  const knownUnits=!/STL|OBJ/.test(lastUnits)&&Number.isFinite(sectionFactor())&&sectionFactor()>0;
  const range=$('repairCracks').checked?crackFilter.read('Rissbreite'):null;
  const crackLimit=range?RepairWidth214.crackLimit(span,range):{width:Math.min(span*.0005,knownUnits?.15/sectionFactor():Infinity),length:Math.min(span*.02,knownUnits?3/sectionFactor():Infinity)};
  const smoothLimit=smoothChecked?{shift:Math.min(span*.002,knownUnits?.1/sectionFactor():Infinity),radius:Math.min(span*.08,knownUnits?2/sectionFactor():Infinity)}:null;
  const polygonLimit=polygonChecked?{diameter:Math.min(span*.03,knownUnits?5/sectionFactor():Infinity)}:null;
  for(let i=0;i<groups.length;i++){
   let group=groups[i],top=await topology(group);isAlive(e);
   const colors=t=>{let h=strokeChunk(group,t);if(!h)return null;let j=h.i*9,current=C.faceKey(h.c.c,h.i),original=C.faceKey(h.c.original,h.i);return C.sameFlat(h.c.c,j,current)&&C.sameFlat(h.c.original,j,original)?{current,original}:null;};
   const plan=await MR.analyze(top,C,maxEdge,colors,x=>$('repairStatus').textContent='Netz prüfen · Objekt '+(i+1)+'/'+groups.length+' · '+Math.round(x*100)+' %',next,crackLimit,smoothLimit,polygonLimit);
   if(range)RepairWidth214.filterCracks(plan,range);
   isAlive(e);items.push({group,top,plan});degenerate+=plan.degenerate;openEdges+=plan.openEdges;nonManifold+=plan.nonManifold;winding+=plan.winding;holes+=plan.holes.length;cracks+=plan.cracks.length;polygons+=plan.polygons.length;if(plan.polygonReason)polygonNotes.push(plan.polygonReason);smoothing+=plan.smoothing.length;if(plan.smoothReason)smoothNotes.push(plan.smoothReason);overflow||=plan.overflow;
  }
  const skipped=range?await RepairWidth214.guardCracks(items,next):0;
  isAlive(e);cracks-=skipped;
  repairPlan={items,degenerate,openEdges,nonManifold,winding,holes,cracks,smoothing,smoothChecked,smoothNotes,polygons,polygonChecked,polygonNotes,epoch:e,revision:backup?.revision};
  $('repairStatus').textContent=degenerate+holes+cracks+smoothing+polygons?degenerate+' flächenlose Dreiecke, '+holes+' kleine Löcher, '+cracks+' schmale Spalten'+(polygonChecked?', '+polygons+' mehrkantige Löcher':'')+(smoothChecked?', '+smoothing+' Glättungsstellen':'')+' gefunden.':'Keine automatisch reparierbaren Fehler gefunden.';
  if(range)$('repairStatus').textContent+=' Rissbreite von '+RepairWidth214.label(range.min)+' bis '+RepairWidth214.label(range.max)+
   (skipped?' · '+skipped+' wegen möglicher Berührung oder Prüfgrenze ausgelassen.':'.');
  updateRepairMarks();if(repairMarks?.total){$('repairDeveloper').open=true;dirty=true;}
 }catch(err){$('repairStatus').textContent='Analyse fehlgeschlagen: '+err.message;}
 finally{busy=false;ui();}
}
function repairCamera(){return {center:[...center],radius,az,el,dist,orth,pan:[...pan],focus:focusPoint23?[...focusPoint23]:[0,0,0],scale:focusScale23};}
function restoreRepairCamera(v){
 const factor=v.radius/radius;az=v.az;el=v.el;orth=v.orth;dist=v.dist*factor;pan=v.pan.map(x=>x*factor);
 focusPoint23=v.focus.map((x,i)=>(v.center[i]+v.radius*x-center[i])/radius);focusScale23=v.orth?(v.scale??v.dist*.48)*factor:null;
 $('ortho').textContent=orth?'Orthogonal':'Perspektive';$('ortho').setAttribute('aria-pressed',String(orth));dirty=true;
}
async function ensureRepairBackup(){
 if(!backup)backup=backupNew();
 const s=backup;
 if(!s.initialized||s.saved!==s.revision)await startBackup();
 // An edit during an earlier snapshot can have scheduled a second write.
 while(backup===s&&s.saving)await s.pendingWrite;
 if(backup!==s||!s.initialized||s.saving||s.saved!==s.revision)throw Error('Sicherung des aktuellen Stands fehlgeschlagen. '+(s.error||'Bitte erneut sichern.'));
 const meta={...backupMeta(s),updated:s.at},rows=chunks.map((c,i)=>backupRow(c,i,false));
 return {id:s.id,data:MR.projectData(meta,rows),camera:repairCamera()};
}
function repairReplace(r,camera,adopt,panel='repairPanel'){
 stopImport();requestedSlot=null;activeSlot='Project';compareCamera=null;compareFiles={A:null,B:null};compareMeta={A:null,B:null};
 resetMeasure();hiddenParts.clear();partInfo.clear();filterMode=0;clipAxis=-1;explodeAmount=0;
 $('name').textContent=r.projectMeta.name;$('size').textContent='Projekt · lokaler Stand';
 receive(r);restoreRepairCamera(camera);
 if(adopt){const m=r.projectMeta;backup.id=m.id;backup.revision=m.revision;backup.saved=m.revision;backup.initialized=true;backup.created=m.created;backup.at=m.updated;backup.error='';backup.message='';}
 $(panel).open=true;dockOpen(panel);refreshBackupList(backup.id);
}
function repairRollback(source,previousUndo,err,panel='repairPanel'){
 try{repairReplace(source.data,source.camera,true,panel);repairUndo=previousUndo;return 'Ursprüngliches Modell wieder geladen.';}
 catch(rollbackErr){return 'Wiederanzeigen fehlgeschlagen: '+rollbackErr.message+'. Ursprünglicher Stand ist lokal gesichert (Speichern → Wiederherstellen).';}
}
async function repairPrepare(){
 if($('repairPrepare').disabled)return;const p=repairPlan,opts=repairOptions();
 if(!p||p.epoch!==epoch||p.revision!==backup?.revision)return;
 if(((opts.holes&&p.holes)||(opts.cracks&&p.cracks)||(opts.smooth&&p.smoothing)||(opts.polygons&&p.polygons))&&!confirm('Markierte Löcher, Spalten oder Unebenheiten bearbeiten? Auch absichtliche Öffnungen und kleine Details können betroffen sein. Bitte Markierungen prüfen. Der Vorher-Stand wird gesichert.'))return;
 busy=true;ui();let source=null,swapping=false,previousUndo=repairUndo,previousMarks=repairMarks,previousInfo=repairInfo;
 try{
  $('repairStatus').textContent='Vorher-Stand lokal sichern …';source=await ensureRepairBackup();isAlive(p.epoch);
  const result=MR.copyRows(p.items,opts,C);
  if(!result.removed&&!result.filled&&!result.sealed&&!result.smoothed&&!result.polygonFilled)throw Error('Keine ausgewählte Reparatur möglich.');
  const marks={...MR.collectMarks(p.items,opts,center,Math.max(...lastDims),C),phase:'applied'};
  if(marks.total!==result.removed+result.filled+result.sealed+result.smoothed+result.polygonFilled)throw Error('Reparaturstellen stimmen nicht mit Änderungen überein.');
  const meta={...source.data.projectMeta,id:PB.id(),name:source.data.projectMeta.name.replace(/\.[^.]+$/,'')+'_repariert.u3dv',triangles:result.triangles,count:result.rows.length,revision:0,created:Date.now(),updated:Date.now()};
  const data=MR.projectData(meta,result.rows);
  $('repairStatus').textContent='Reparierten Stand lokal sichern …';
  await PB.save(meta,result.rows.map((r,i)=>({...r,i})),true);isAlive(p.epoch);
  swapping=true;repairReplace(data,source.camera,true);
  repairUndo={id:source.id,name:source.data.projectMeta.name};repairMarks=marks;
  repairInfo='Tatsächlich repariert: '+result.removed+' flächenlose Dreiecke entfernt, '+result.filled+' Dreieckslöcher, '+result.polygonFilled+' mehrkantige Löcher und '+result.sealed+' schmale Spalten geschlossen, '+result.smoothed+' Punkte geglättet'+(result.smoothed?' (max. Verschiebung '+result.maxMove.toPrecision(3)+' Modelleinheiten)':'')+'.\n'+repairReport(p)+' (Analyse vor Reparatur).';
  $('repairStatus').textContent='Repariert: '+(result.removed+result.filled+result.sealed+result.smoothed+result.polygonFilled)+' Stellen. Modell geladen und lokal gesichert. Du kannst direkt weiterarbeiten.';
  $('repairDeveloper').open=false;$('repairOverlay').replaceChildren();dirty=true;
  status3('Reparatur übernommen · '+result.triangles.toLocaleString('de-DE')+' Dreiecke · gesichert.');
 }catch(err){
  let msg=swapping&&source?repairRollback(source,previousUndo,err):'Geöffnetes Modell unverändert.';
  if(swapping&&source&&tri===source.data.projectMeta.triangles&&backup?.id===source.id){repairMarks=previousMarks;repairInfo=previousInfo;}
  if(repairMarks?.total){$('repairDeveloper').open=true;dirty=true;}
  $('repairStatus').textContent='Reparatur nicht übernommen: '+err.message+'. '+msg;
 }finally{busy=false;dirty=true;ui();}
}
async function undoRepair(){
 if($('repairUndo').disabled||!repairUndo)return;
 if(!confirm('Vorher-Stand wiederherstellen? Der aktuelle (auch danach eingefärbte) Stand wird separat lokal gesichert.'))return;
 const undo=repairUndo,panel=undo.kind==='refine'?'paintPanel':'repairPanel';busy=true;ui();let source=null,swapping=false;
 try{
  $('repairStatus').textContent='Aktuellen Stand sichern …';source=await ensureRepairBackup();
  const data=await PB.load(undo.id);data.restoredLocal=true;
  swapping=true;repairReplace(data,source.camera,false,panel);
  const message='Vorher-Stand wiederhergestellt. Bearbeiteter Stand bleibt in lokalen Sicherungen.';if(undo.kind==='refine')refineStatus(message);else $('repairStatus').textContent=message;
 }catch(err){let msg=swapping&&source?repairRollback(source,undo,err,panel):'Geöffnetes Modell unverändert.';let message='Wiederherstellung fehlgeschlagen: '+err.message+'. '+msg;if(undo.kind==='refine')refineStatus(message);else $('repairStatus').textContent=message;}
 finally{busy=false;dirty=true;ui();}
 return $('repairStatus').textContent;
}
function refineStatus(s){$('refineStatus').textContent=s;$('refineStatus').hidden=!s;status3(s);}
function refineUI(){
 const active=!!smartCombined?.total&&smartHighlight(),restricted=repairRestriction(),off=busy||!!stroke||backupTask||!!backup?.saving||!RF||!PB||!MR||!!restricted;
 $('smartSurface').hidden=!active||smartColorMode();$('smartSurface').disabled=!active||smartColorMode()||off;
 $('smartRefine').hidden=!active;$('smartRefine').disabled=!active||off||smartCombined.total>250000;
 $('smartRefine').title=restricted||'Lokale Randdreiecke unterteilen · Farben und Modelloberfläche beibehalten';
 const undo=repairUndo?.kind==='refine';
 $('refineUndo').hidden=!undo;$('refineUndo').disabled=!undo||off||!tri;
}
async function refineSelection(){
 if($('smartRefine').disabled||!smartCombined?.total||!smartHighlight())return;
 const selection=smartCombined,fromEpoch=epoch,selectedColor=$('paintColor').value,priorUndo=repairUndo;
 smartKeep();busy=true;ui();let source=null,swapping=false;
 try{
  refineStatus('Lokale Randkanten prüfen …');
  const plans=[];let totalAdded=0,totalEdges=0;
  for(const [g,ids] of selection.groups){
   const top=await topology(g);isAlive(fromEpoch);
   const p=await RF.plan(g,top,ids,C,next);isAlive(fromEpoch);
   totalAdded+=p.added;totalEdges+=p.edges;
   if(totalAdded>24000)throw Error('Zu viele neue Dreiecke. Bitte kleinere Fläche markieren.');
   if(p.added)plans.push(p);
  }
  if(!totalAdded){refineStatus('Keine sicher teilbaren Randkanten gefunden. Modell und Farben unverändert.');return;}
  if(tri+totalAdded>16777214)throw Error('Modellgrenze für den Farbeditor erreicht.');
  if(!confirm(totalAdded.toLocaleString('de-DE')+' zusätzliche Dreiecke an '+totalEdges.toLocaleString('de-DE')+' gemeinsamen Randkanten erzeugen? Der Vorher-Stand wird gesichert. Anschließend wird der Detailpinsel aktiviert.')){refineStatus('Netzverfeinerung abgebrochen. Modell unverändert.');return;}
  refineStatus('Vorher-Stand sichern …');source=await ensureRepairBackup();isAlive(fromEpoch);
  const result=RF.copyRows(groups,plans);if(result.added!==totalAdded||result.triangles!==tri+totalAdded)throw Error('Dreiecksanzahl der Verfeinerung stimmt nicht.');
  const meta={...source.data.projectMeta,id:PB.id(),name:source.data.projectMeta.name.replace(/\.[^.]+$/,'')+'_fein.u3dv',triangles:result.triangles,count:result.rows.length,revision:0,created:Date.now(),updated:Date.now()};
  const data=MR.projectData(meta,result.rows);
  refineStatus('Verfeinerten Stand sichern …');await PB.save(meta,result.rows.map((r,i)=>({...r,i})),true);isAlive(fromEpoch);
  swapping=true;repairReplace(data,source.camera,true,'paintPanel');
  repairUndo={id:source.id,name:source.data.projectMeta.name,kind:'refine'};
  $('paintColor').value=selectedColor;$('paintMode').value='detail';$('strokeAction').value='draw';$('paintMode').onchange();
  refineStatus(result.added.toLocaleString('de-DE')+' zusätzliche Dreiecke · lokal gesichert. Detailpinsel aktiv; vorhandene Farben unverändert.');
 }catch(err){
  const msg=swapping&&source?repairRollback(source,priorUndo,err,'paintPanel'):'Geöffnetes Modell unverändert.';
  refineStatus('Verfeinerung nicht übernommen: '+err.message+'. '+msg);
 }finally{busy=false;dirty=true;ui();}
}
$('smartRefine').onclick=refineSelection;$('refineUndo').onclick=undoRepair;

function drawRepairMarks(){
 const svg=$('repairOverlay');svg.replaceChildren();
 if(!repairMarks?.total||!$('repairPanel').open||!$('repairDeveloper').open||!lastMVP||!tri||visibilityScope()||explodeAmount!==0)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 const project=pt=>{const v=pt.map((x,i)=>(x-center[i])/radius).concat(1),m=lastMVP,q=[0,0,0,0];for(let i=0;i<4;i++)for(let j=0;j<4;j++)q[i]+=m[j*4+i]*v[j];if(q[3]<=0||Math.abs(q[2]/q[3])>1)return null;return [(q[0]/q[3]+1)*w/2,(1-q[1]/q[3])*h/2];};
 const create=(tag,attrs,text)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(text!==undefined)el.textContent=text;return el;};
 for(const c of MR.screenMarks(repairMarks,project,w,h)){
  const color=repairMarks.phase==='applied'?'#35dfaa':c.smooth&&!c.cracks&&!c.holes&&!c.removed?'#f9df66':c.cracks&&!c.holes&&!c.removed&&!c.smooth?'#dca2ff':c.holes&&!c.removed&&!c.cracks&&!c.smooth?'#50d5ff':'#ffb04e';
  const rx=c.count===1?11:Math.max(17,Math.min(65,Math.max(c.x-c.loX,c.hiX-c.x)+10)),ry=c.count===1?11:Math.max(17,Math.min(65,Math.max(c.y-c.loY,c.hiY-c.y)+10));
  const group=create('g',{}),ellipse=create('ellipse',{cx:c.x,cy:c.y,rx,ry,fill:color,'fill-opacity':'.12',stroke:color,'stroke-width':'2','stroke-dasharray':c.count>1?'4 3':'none'});
  group.append(create('ellipse',{cx:c.x,cy:c.y,rx:rx+2,ry:ry+2,fill:'none',stroke:'#111820','stroke-width':'4'}),ellipse,create('title',{},c.count+' Stellen · '+c.removed+' flächenlose Dreiecke · '+c.holes+' Löcher · '+c.cracks+' Spalten · '+c.smooth+' Glättungspunkte'));if(c.count===1)group.append(create('path',{d:'M'+(c.x-5)+' '+c.y+' H'+(c.x+5)+' M'+c.x+' '+(c.y-5)+' V'+(c.y+5),stroke:color,'stroke-width':'2',fill:'none'}));
  if(c.count>1){let label=c.count.toLocaleString('de-DE')+([c.removed,c.holes,c.cracks,c.smooth].filter(Boolean).length>1?'':c.removed?' D':c.cracks?' R':c.smooth?' G':' L'),x=Math.max(16,Math.min(w-16,c.x)),y=Math.max(13,Math.min(h-6,c.y));group.append(create('text',{x,y,'text-anchor':'middle','dominant-baseline':'middle',fill:color,'font-size':'12'},label));}
  svg.append(group);
 }
}
$('repairOpen').onclick=()=>{if(busy||stroke)return;if(enabled&&!geoEnabled&&!autoProposal&&!photoProposal)toggle();$('repairPanel').open=true;dockOpen('repairPanel');};
$('repairShowMarks').onclick=()=>{if($('repairShowMarks').disabled)return;$('repairPanel').open=true;$('repairDeveloper').open=true;fit();dirty=true;};$('repairAnalyze').onclick=repairAnalyze;$('repairPrepare').onclick=repairPrepare;$('repairUndo').onclick=undoRepair;
for(const id of ['repairDegenerate','repairHoles'])$(id).onchange=updateRepairMarks;
$('repairCracks').onchange=()=>{
 if($('repairCrackLimit').checked)resetCrackPlan();
 else updateRepairMarks();
};
$('repairCrackOpen').onclick=()=>{
 if(busy||stroke)return;
 setExpert(true);$('repairPanel').open=true;$('repairOptions').open=true;
 $('repairCracks').focus({preventScroll:true});$('repairCracks').scrollIntoView({block:'center'});
};
$('repairPolygons').onchange=()=>{updateRepairMarks();if($('repairPolygons').checked&&!repairPlan?.polygonChecked)$('repairStatus').textContent='Für mehrkantige Löcher bitte Modell erneut prüfen.';};
$('repairSmooth').onchange=()=>{updateRepairMarks();if($('repairSmooth').checked&&!repairPlan?.smoothChecked)$('repairStatus').textContent='Für Glättungsstellen bitte Modell erneut prüfen.';};
for(const id of ['repairDeveloper','repairPanel'])$(id).addEventListener('toggle',()=>{dirty=true;});

let modelOriginalColors=[],modelCurrentColors=[],modelPaletteLimited=false,modelPaletteKey='';
function modelPaletteUI(){
 const grid=$('modelColorSwatches'),sel=$('modelColorMore'),keys=WF?WF.mergePalette(modelCurrentColors,modelOriginalColors):[],hex=$('paintColor').value.toUpperCase(),disabled=$('paintColor').disabled||!!stroke;
 $('modelColorPanel').hidden=$('paintMode').value==='eraser'||!tri;
 const signature=keys.join(',')+':'+modelPaletteLimited;
 if(signature!==modelPaletteKey){
  modelPaletteKey=signature;grid.replaceChildren();sel.replaceChildren(new Option('Weitere Modellfarben …',''));
  for(const k of keys.slice(0,12)){const h='#'+C.hex(k),b=document.createElement('button');b.type='button';b.className='model-color';b.dataset.hex=h;b.style.setProperty('--swatch',h);b.title=h;b.setAttribute('aria-label','Modellfarbe '+h);b.onclick=()=>chooseModelColor(h);grid.appendChild(b);}
  for(const k of keys.slice(12)){const h='#'+C.hex(k);sel.add(new Option(h,h));}
  sel.hidden=keys.length<=12;
  $('modelColorNote').textContent=keys.length?keys.length+' exakte RGB-Farben'+(modelPaletteLimited?' (Palette begrenzt)':''):'Keine gespeicherten RGB-Farben.';
 }
 for(const b of grid.querySelectorAll('button')){b.disabled=disabled;b.setAttribute('aria-pressed',String(b.dataset.hex===hex));}
 sel.disabled=disabled;sel.value='';$('selectedColorHex').textContent=hex;
}
function chooseModelColor(hex){
 if($('paintColor').disabled||stroke)return;
 $('paintColor').value=hex;$('paintColor').dispatchEvent(new Event('input',{bubbles:true}));modelPaletteUI();
}
function loadModelPalette(r){
 if(!WF)return;
 const cur=WF.palette(r.chunks||[]),hasOriginal=(r.chunks||[]).some(c=>!!c.original),orig=hasOriginal?WF.palette(r.chunks,true):cur;
 modelCurrentColors=cur.keys;modelOriginalColors=orig.keys;modelPaletteLimited=cur.limited||orig.limited;
 if(!modelCurrentColors.includes(parseInt($('paintColor').value.slice(1),16))&&modelCurrentColors.length)$('paintColor').value='#'+C.hex(modelCurrentColors[0]);
 modelPaletteKey='';modelPaletteUI();
}
$('modelColorMore').onchange=e=>{if(e.target.value)chooseModelColor(e.target.value);e.target.value='';};
$('paintColor').addEventListener('input',modelPaletteUI);

let expertMode=false;
function expertRequired(){return geoEnabled||sectionPicking||clipAxis>=0||visibilityScope()||measureMode||!!autoProposal||!!photoProposal||(strokeMode()&&$('strokeAction').value==='navigate')||!['stroke','detail','eraser','smart'].includes($('paintMode').value);}
function setExpert(v){expertMode=!!v;document.body.classList.toggle('simple-mode',!expertMode);$('expertToggle').setAttribute('aria-pressed',String(expertMode));$('expertToggle').textContent=expertMode?'Einfach':'Experte';localSurface?.modeChanged();}
function simpleUI(){
 if(!expertMode&&expertRequired())setExpert(true);
 const mode=$('paintMode').value,off=busy||!enabled||!tri||!!stroke||!!autoProposal||!!photoProposal||geoEnabled;
 for(const [id,on] of [['simpleBrush',mode==='stroke'],['simpleDetailBrush',mode==='detail'],['simpleErase',mode==='eraser'],['simpleSmart',mode==='smart']]){$(id).disabled=off;$(id).setAttribute('aria-pressed',String(on));}
 $('paintPanel').classList.toggle('simple-eraser',mode==='eraser');$('simpleDetail').checked=mode==='detail';
 $('simpleDetail').disabled=off||!['stroke','detail'].includes(mode);
 $('simpleExport').disabled=busy||!tri||!!stroke||!!autoProposal||!!photoProposal||geoPending();
 repairUI();
}
function chooseSimple(mode){
 if(busy||!enabled||!tri||stroke||geoEnabled||autoProposal||photoProposal)return;
 $('paintMode').value=mode;$('strokeAction').value='draw';$('paintMode').onchange();
}
$('expertToggle').onclick=()=>{if(busy)return;if(expertMode&&expertRequired()){status3('Aktive Expertenfunktion zuerst beenden (z. B. Schnitt, Auswahl oder Filter).');return;}setExpert(!expertMode);ui();};
$('simpleBrush').onclick=()=>chooseSimple('stroke');
$('simpleDetailBrush').onclick=()=>chooseSimple('detail');
$('simpleErase').onclick=()=>chooseSimple('eraser');$('simpleSmart').onclick=()=>chooseSimple('smart');
$('simpleDetail').onchange=()=>chooseSimple($('simpleDetail').checked?'detail':'stroke');
$('simpleExport').onclick=()=>{if($('simpleExport').disabled)return;if(!enabled)toggle();if(enabled){$('exportPanel').open=true;dockOpen('exportPanel');}};

function ui(){let off=busy||!tri||!enabled||!!autoProposal;for(let id of ['paintColor','paintPreset','paintSample','paintMode','paintRadius','paintAngle','paintProtect','paintSave','paintUnit'])$(id).disabled=off;$('paintGapFill').disabled=off||(!geoEnabled&&!['brush','region'].includes($('paintMode').value));$('paintGapCorners').disabled=off||!!stroke||!!photoProposal||(!geoEnabled&&!['brush','region','stroke','smart'].includes($('paintMode').value));$('paintUndo').disabled=off||!history.length;$('paintRedo').disabled=off||!redo.length;$('paintSample').setAttribute('aria-pressed',String(sample));$('paint3').setAttribute('aria-pressed',String(enabled));if(geoEnabled){for(let id of ['paintSample','paintMode','paintRadius','paintAngle','paintProtect'])$(id).disabled=true;}if(geoPending()){for(let id of ['paintUndo','paintRedo','paintSave'])$(id).disabled=true;}autoUI();geoUI();strokeUI();photoUI();exportUI();hideUI();sectionControls();angleControls();smartUI();syncFilePickerButtons();backupUI();simpleUI();modelPaletteUI();localSurface?.refresh();}
function cleared(){localSurface?.reset();colorGpuBroken=false;modelOriginalColors=[];modelCurrentColors=[];modelPaletteLimited=false;modelPaletteKey='';repairClear();backupClear();smartClear(true);hideReset();resetExport('Modell öffnen, dann 3MF erzeugen.');exportOriginalPalette=[];photoReset();strokeReset();epoch++;chunks=null;groups=null;history=[];redo=[];historyBytes=0;edited=false;sample=false;enabled=false;busy=false;sourceWarnings=[];geoReset();autoReset();showPanel('paintPanel',false);ui();}
function loaded(r){exportOriginalPalette=(r.palette||[]).map(s=>C.key(...s.split(',').map(Number)));sourceWarnings=r.warn||[];$('paintUnitWrap').hidden=!/STL|OBJ/.test(lastUnits);backup=backupNew();if(r.projectMeta)hydrateProject(r);loadModelPalette(r);ui();}
function canLeave(){if(busy||stroke||backupTask||backup?.saving){status3('Bearbeitung, Export oder lokale Sicherung läuft. Bitte erst abschließen.');return false;}return !(localSurface?.hasWork()||backupUnsaved()||autoProposal||photoProposal||geoPending())||confirm('Nicht gesicherte Farbänderungen oder Vorschläge gehen verloren. Modell wechseln?');}
function isAlive(e){if(epoch!==e)throw Error('Modell wurde gewechselt.');}
async function readback(check){if(chunks)return;let e=epoch,arr=[],map=new Map();if(tri>=16777215)throw Error('Mehr als 16.777.214 Dreiecke: Face-Picking nicht verfügbar.');for(let m of meshes){isAlive(e);check?.(arr.length,meshes.length);let p=new Float32Array(m.n*3),c=new Uint8Array(m.n*3);gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.getBufferSubData(gl.ARRAY_BUFFER,0,p);if(m.c){gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.getBufferSubData(gl.ARRAY_BUFFER,0,c);}else{for(let i=0;i<c.length;i+=3){c[i]=186;c[i+1]=194;c[i+2]=204;}}
 if(gl.getError()!==gl.NO_ERROR)throw Error('GPU-Daten konnten nicht gelesen werden.');
 let g=map.get(m.part);if(!g){g={part:m.part,label:partInfo.get(m.part)?.label||'Gesamtes Netz',chunks:[],count:0,top:null};map.set(m.part,g);}let chunk={p,c,original:c.slice(),m,base:m.faceBase,n:m.n/3,group:g,local:g.count};g.count+=chunk.n;g.chunks.push(chunk);arr.push(chunk);status3('Originalgeometrie für Editor vorbereiten · '+arr.length+'/'+meshes.length);await next();}
 isAlive(e);check?.(arr.length,meshes.length);chunks=arr;groups=[...map.values()];status3('Bereit. Oberfläche antippen.');}
async function topology(g){if(g.top)return g.top;status3('Gemeinsame Dreieckskanten werden aufgebaut …');let e=epoch;let t=await C.indexGroup(g.chunks,x=>status3('Netzstruktur: '+Math.round(x*100)+' %'),next);isAlive(e);g.top=t;return t;}
function findFace(t){let l=0,h=chunks.length-1;while(l<=h){let k=(l+h)>>1,c=chunks[k];if(t<c.base)h=k-1;else if(t>=c.base+c.n)l=k+1;else return {chunk:c,t:t-c.base,group:c.group,local:c.local+t-c.base};}return null;}
function pickFace(x,y){if(!gl||!tri||gl.isContextLost())return null;dirty=true;render();let r=canvas.getBoundingClientRect(),px=Math.floor((x-r.left)/r.width*canvas.width),py=canvas.height-1-Math.floor((y-r.top)/r.height*canvas.height);if(px<0||py<0||px>=canvas.width||py>=canvas.height)return null;let data=new Uint8Array(4),dither=gl.isEnabled(gl.DITHER);try{gl.disable(gl.DITHER);gl.enable(gl.SCISSOR_TEST);gl.scissor(px,py,1,1);gl.clearColor(0,0,0,1);pickAxis=3;dirty=true;render();gl.readPixels(px,py,1,1,gl.RGBA,gl.UNSIGNED_BYTE,data);let id=data[0]*65536+data[1]*256+data[2];return id?findFace(id-1):null;}finally{pickAxis=-1;gl.disable(gl.SCISSOR_TEST);if(dither)gl.enable(gl.DITHER);gl.clearColor(.075,.105,.14,1);dirty=true;render();}}
function upload(c){if(!gl||gl.isContextLost())throw Error('Grafik nicht verfügbar.');let m=c.m;try{gl.bindVertexArray(m.vao);if(!m.c){m.c=gl.createBuffer();if(!m.c)throw Error('Kein GPU-Farbspeicher.');gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.bufferData(gl.ARRAY_BUFFER,c.c,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(loc.col);gl.vertexAttribPointer(loc.col,3,gl.UNSIGNED_BYTE,true,0,0);}else{gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.bufferSubData(gl.ARRAY_BUFFER,0,c.c);}}finally{gl.bindVertexArray(null);}if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('GPU-Farben konnten nicht aktualisiert werden.');}
function refreshPalette(){const p=WF.palette(chunks);modelCurrentColors=p.keys;modelPaletteLimited||=p.limited;let pal=new Set(p.keys),limited=p.limited;lastPalette=[...pal].map(k=>C.rgb(k).join(','));$('mat').textContent=(limited?'1024+':pal.size)+' Farbwerte';$('swatches').replaceChildren();let sel=$('colorChoice'),old=sel.value;sel.replaceChildren(new Option('Keine Farbe gewählt',''));for(let k of [...pal].slice(0,128)){let hx='#'+C.hex(k),v=C.rgb(k).join(',');let sw=document.createElement('span');sw.className='swatch';sw.style.background=hx;sw.title=hx;$('swatches').append(sw);sel.add(new Option(hx,v));}sel.disabled=false;sel.value=old;if(!sel.value){filterMode=0;$('colorMode').value='0';}modelPaletteUI();dirty=true;}
// Two synchronous passes: count exact changes and check Undo budget before allocation.
// No intermediate boxed array of all permitted face IDs; only final Undo arrays.
function prepareColorSelection(entries,k,visible,byteBudget){
 let plans=[],edits=[],total=0,skipped=0,cut=0,protectedCount=0;
 for(const [c,ids] of entries){
  const mask=autoProtection.get(c.group);let count=0;
  for(const i of ids){
   const gate=colorFaceGate(c,i,visible,mask);
   if(gate){skipped++;if(gate===1)protectedCount++;if(gate===2)cut++;continue;}
   if(!C.sameFlat(c.c,i*9,k))count++;
  }
  if(count){total+=count;if(total*13>byteBudget)throw Error('Auswahl überschreitet das Rückgängig-Speicherlimit. Kleinere Auswahl verwenden.');plans.push({c,ids,mask,count});}
 }
 for(const {c,ids,mask,count} of plans){
  const ix=new Uint32Array(count),old=new Uint8Array(count*9);let n=0;
  for(const i of ids){
   if(colorFaceGate(c,i,visible,mask)||C.sameFlat(c.c,i*9,k))continue;
   if(n>=count)throw Error('Auswahl hat sich während der Vorbereitung geändert.');
   const j=i*9;ix[n]=i;
   for(let v=0;v<9;v++)old[n*9+v]=c.c[j+v];
   n++;
  }
  if(n!==count)throw Error('Auswahl hat sich während der Vorbereitung geändert.');
  edits.push({c,ix,old});
 }
 return {edits,total,bytes:total*13,skipped,cut,protectedCount};
}
function applySelection(entries,k,visibleProof=null){
 const restricted=visibilityScope(),scope=prepareColorSelection(entries,k,visibleProof||(restricted?captureVisible():null),budget),{edits,total,bytes}=scope;
 if(!total){status3(scope.skipped?'Keine Farbe geändert: '+scope.cut+' angeschnitten · '+scope.protectedCount+' geschützt · '+(scope.skipped-scope.cut-scope.protectedCount)+' nicht sichtbar. '+(scope.cut?'Schnitt etwas verschieben.':''):'Keine Änderung: Zielfarbe bereits vorhanden.');return 0;}
 commitColor({edits,k,bytes,total});status3(total.toLocaleString('de-DE')+' Dreiecke eingefärbt.'+(scope.skipped?' '+scope.skipped.toLocaleString('de-DE')+' verdeckte Dreiecke ausgelassen.':''));return total;
}
// Color transactions: validate the inverse before writing any CPU bytes.
function colorOpBytes(op,undo,validate=false){
 for(const {c,ix,old,keys,after} of op.edits){
  if(!(c.c instanceof Uint8Array)||old.length!==ix.length*9||(after&&after.length!==old.length)||(keys&&keys.length!==ix.length))throw Error('Ungültiger Farbblock.');
  for(let n=0;n<ix.length;n++){
   const j=ix[n]*9,k=keys?keys[n]:op.k;
   if(validate&&(!Number.isInteger(ix[n])||j<0||j+9>c.c.length||(!after&&(!Number.isInteger(k)||k<0||k>0xffffff))))throw Error('Ungültiger Farbindex oder Farbwert.');
   for(let v=0;v<9;v++){
    const before=old[n*9+v],next=after?after[n*9+v]:(k>>>(16-8*(v%3)))&255;
    if(validate){if(c.c[j+v]!== (undo?next:before))throw Error('Farbstand stimmt nicht mit der Änderung überein.');}
    else c.c[j+v]=undo?before:next;
   }
  }
 }
}
function applyOp(op,undo){
 if(colorGpuBroken||!gl||gl.isContextLost())throw Error('Grafik nicht verfügbar. Vorhandenes Projekt sichern und Viewer neu laden.');
 colorOpBytes(op,undo,true);
 colorOpBytes(op,undo);
 const affected=[...new Set(op.edits.map(e=>e.c))];
 try{for(const c of affected)upload(c);}
 catch(err){
  colorOpBytes(op,!undo);
  let rollbackFailed=gl.isContextLost();
  if(!rollbackFailed)for(const c of affected){try{upload(c);}catch{rollbackFailed=true;}}
  colorGpuBroken=rollbackFailed;dirty=true;
  throw Error('Farbänderung zurückgenommen; Modellfarben und Undo-Verlauf unverändert. '+(rollbackFailed?'Grafikanzeige nicht zuverlässig. Vorhandenes Projekt sichern und Viewer neu laden.':err.message));
 }
 edited=true;repairInvalidate();smartClear();showPaintColors();resetExport();noteBackup(op);refreshPalette();dirty=true;
}
function commitColor(op){applyOp(op,false);redo=[];while(history.length&&historyBytes+op.bytes>budget)historyBytes-=history.shift().bytes;history.push(op);historyBytes+=op.bytes;}
async function paint(x,y,touch=false){if(busy||!enabled||!tri)return;if(smartActive()){await smartClick(x,y,touch);return;}if(smartMode()&&!geoEnabled&&!sample&&!magPick&&!$('autoSeedMode').checked&&$('autoProtectMode').value==='off'){smartStatus('Automatisches Färben derzeit nicht verfügbar. Schnitt-Auswahl beenden bzw. Explosion ausschalten.');return;}if(photoMode()){if(!photoProposal){if(explodeAmount!==0||visibilityScope()){photoStatus('Alle Teile/Farben einblenden, Schnitt und Explosion ausschalten.');return;}photoHit(x,y);}return;}if(strokeMode()&&!geoEnabled&&!sample&&!magPick&&!$('autoSeedMode').checked&&$('autoProtectMode').value==='off'){strokeStatus('Pinsel: Malen wählen und ziehen oder Navigation verwenden.');return;}if(autoProposal){autoStatus('Vorschau zuerst übernehmen oder verwerfen.');return;}if(explodeAmount!==0){status3('Explosion zuerst auf 0 % setzen.');return;}busy=true;ui();let e=epoch;try{await readback();isAlive(e);if(autoProtectionVisible)autoRestore();let hit=pickFace(x,y);if(!hit){if(geoEnabled)geoStatus('Keine sichtbare Fläche getroffen.');else status3('Keine sichtbare Fläche getroffen.');return;}if(geoEnabled){await geoAt(hit);return;}if($('autoMode').value==='magnetic'&&magPick&&M){magHit(hit);return;}if($('autoMode').value==='guided'&&$('autoSeedMode').checked&&D){pickSeed(hit);return;}if($('autoProtectMode').value!=='off'&&A){await autoProtectAt(hit,x,y);return;}if($('autoMode').value==='magnetic'&&$('autoPanel').open&&!sample){magInfo('Zum Antippen A/B aufnehmen oder Bereichspunkt setzen aktivieren. Für manuelles Färben automatische Farbkorrektur zuklappen.');return;}let from=C.faceKey(hit.chunk.c,hit.t);if(sample){const exact=WF.exactSample(hit.chunk.c,hit.t);$('paintColor').value='#'+C.hex(exact);sample=false;modelPaletteUI();status3('Exakter RGB-Farbwert aufgenommen: #'+C.hex(exact)+(C.sameFlat(hit.chunk.c,hit.t*9,exact)?'':' (Eckpunktfarbe)'));return;}let k=parseInt($('paintColor').value.slice(1),16),mode=$('paintMode').value,entries=[],localRadius=null;
 if(mode==='face')entries=[[hit.chunk,[hit.t]]];
 else if(mode==='part'||mode==='replace'){if(!confirm(mode==='part'?'Gesamte importierte Objektgruppe einfärben?':'Alle Dreiecke mit dieser Ausgangsfarbe im gesamten Modell ersetzen?'))return;for(let c of mode==='part'?hit.group.chunks:chunks){let a=new Uint32Array(c.n),n=0;for(let i=0;i<c.n;i++)if(mode==='part'||C.faceKey(c.c,i)===from)a[n++]=i;if(n)entries.push([c,a.subarray(0,n)]);await next();}}
 else{let point=mode==='brush'?pickPoint(x,y):null,g=hit.group,top=await topology(g),colors=new Uint32Array(g.count);for(let c of g.chunks){for(let i=0;i<c.n;i++)colors[c.local+i]=C.faceKey(c.c,i);await next();}if(mode==='brush'){let origin=point||C.centroid(top,hit.local),r=Math.max(...lastDims)*Number($('paintRadius').value)/100;localRadius=(group,t)=>group===g&&Math.hypot(...C.centroid(top,t).map((v,i)=>v-origin[i]))<=r;}let ids=await C.region(top,hit.local,colors,{same:mode==='region'||$('paintProtect').checked,angle:Number($('paintAngle').value),radius:mode==='brush'?Math.max(...lastDims)*Number($('paintRadius').value)/100:Infinity,point:point||undefined},next);let by=new Map();for(let t of ids){let l=0,h=g.chunks.length-1;while(l<=h){let mid=(l+h)>>1,c=g.chunks[mid];if(t<c.local)h=mid-1;else if(t>=c.local+c.n)l=mid+1;else{if(!by.has(c))by.set(c,[]);by.get(c).push(t-c.local);break;}}}if(mode==='region'&&ids.length>10000&&!confirm(ids.length.toLocaleString('de-DE')+' zusammenhängende Dreiecke einfärben?'))return;entries=[...by];}
 isAlive(e);if($('paintGapFill').checked&&['brush','region'].includes(mode))await applyWithResidual(entries,k,1,{angle:Number($('paintAngle').value),visibleExtras:mode==='brush',allow:localRadius});else applySelection(entries,k);
 }catch(err){if(geoEnabled)geoStatus('Auswahl fehlgeschlagen: '+err.message);else status3('Bearbeitung fehlgeschlagen: '+err.message);}finally{busy=false;ui();}}
function toggle(){dirty=true;if(busy)return;if(sectionPicking){sectionPicking=false;sectionStatus('Flächenauswahl beendet.');}if(photoProposal){photoStatus('Fotovorschau zuerst übernehmen oder verwerfen.');return;}if(stroke)strokeCancel();if(geoEnabled){if(geoPending()&&!confirm('Unübernommene Flächenauswahl verwerfen?'))return;geoStop();}if(autoProposal){autoStatus('Vorschau zuerst übernehmen oder verwerfen.');return;}if(autoProtectionVisible)autoRestore();if(!tri){status3('Bitte zuerst Modell laden.');showPanel('paintPanel',true);return;}enabled=!enabled;showPanel('paintPanel',enabled);if(enabled){measureMode=false;$('measure2').setAttribute('aria-pressed','false');showPanel('measurePanel',false);resetMeasure();showColors=true;$('colors').textContent='Farben an';$('colors').setAttribute('aria-pressed','true');dirty=true;status3('Werkzeug und Farbe wählen, dann Oberfläche antippen.');}else sample=false;ui();}
$('paint3').onclick=toggle;
const measureToggle=$('measure2').onclick;$('measure2').onclick=()=>{dirty=true;if(busy||autoProposal||photoProposal)return;if(geoEnabled){if(geoPending()&&!confirm('Unübernommene Flächenauswahl verwerfen?'))return;geoStop();}if(autoProtectionVisible)autoRestore();if(enabled){enabled=false;sample=false;showPanel('paintPanel',false);ui();}measureToggle();};
$('paintPreset').onchange=e=>{if(e.target.value)chooseModelColor(e.target.value);e.target.value='';};
$('paintRadius').oninput=e=>{$('paintRadiusText').textContent=Number(e.target.value).toLocaleString('de-DE')+' %';};
$('paintSample').onclick=()=>{magPick='';$('autoProtectMode').value='off';$('autoSeedMode').checked=false;sample=!sample;status3(sample?'Farbe auf dem Modell antippen.':'Farbaufnahme beendet.');ui();};
$('paintUndo').onclick=()=>{if(busy||stroke||autoProposal||photoProposal||geoPending()||!history.length)return;try{if(autoProtectionVisible)autoRestore();let op=history[history.length-1];guardHistory(op);applyOp(op,true);history.pop();historyBytes-=op.bytes;redo.push(op);status3('Letzte Farbänderung rückgängig gemacht.');}catch(e){status3(e.message);}ui();};
$('paintRedo').onclick=()=>{if(busy||stroke||autoProposal||photoProposal||geoPending()||!redo.length)return;try{if(autoProtectionVisible)autoRestore();let op=redo[redo.length-1];guardHistory(op);applyOp(op,false);redo.pop();history.push(op);historyBytes+=op.bytes;status3('Farbänderung wiederholt.');}catch(e){status3(e.message);}ui();};
async function prepare3MF(){
 if(busy||!tri||!enabled||autoProposal||photoProposal||geoPending()||stroke)return;
 if(!window.Safe3MF){exportStatus('Exportmodul fehlt. Geöffnetes Modell nicht schließen.');return;}
 if(autoProtectionVisible)autoRestore();
 resetExport('3MF vorbereiten …');busy=true;ui();let e=epoch;
 try{
  await readback();isAlive(e);
  const importWarning=sourceWarnings.length?'Importhinweis: '+sourceWarnings.join('; ')+'. Nur tatsächlich eingelesene Geometrie und Farben enthalten; ursprüngliche Druckprofile und Unterteilungen werden nicht wiederhergestellt.':'';
  let gs=[],bad=0;for(let g of groups){exportStatus('Geometrie für Export vorbereiten · '+g.label);let t=await topology(g);gs.push({label:g.label,xyz:t.xyz,idx:t.idx,chunks:g.chunks});bad+=t.degenerate;}
  const policy=window.ExportPolicy21110;
  const choice=policy?policy.choose(gs,bad,$('exportGeometry')?.value||'keep',window.ExportRepair2119?.repairGroups):{groups:gs,repaired:0,warning:bad?bad+' flächenlose Dreiecke unverändert exportiert. Vor dem Drucken prüfen.':'Export ohne optionalen Reparaturmodus.'};
  gs=choice.groups;
  let unit=/GLB/.test(lastUnits)?'meter':/STL|OBJ/.test(lastUnits)?$('paintUnit').value:lastUnits==='mm'?'millimeter':lastUnits;
  if(!['micron','millimeter','centimeter','inch','foot','meter'].includes(unit))throw Error('Unbekannte Einheit: '+unit);
  if(/STL|OBJ/.test(lastUnits)&&!confirm('Datei besitzt keine feste Maßeinheit. Als '+unit+' exportieren?')){exportStatus('Export abgebrochen. Farbstand weiterhin im geöffneten Modell.');return;}
  exportStatus('3MF wird geschrieben und komprimiert …');
  const opts={mode:$('exportMode').value,preferred:[...fourKeys(),...exportOriginalPalette]},progress=(g,t,n)=>exportStatus('3MF erzeugen · Objekt '+(g+1)+'/'+gs.length+' · '+Math.round(100*t/n)+' %');
  const exported=policy?await policy.create(window.Safe3MF,gs,unit,opts,progress,next):{result:await window.Safe3MF.create(gs,unit,{...opts,mode:'standard'},progress,next),warning:'Standard-3MF als Rückfallformat verwendet.'};
  isAlive(e);
  const name=($('name').textContent.replace(/\.[^.]+$/,'')||'Modell')+'_Farbeditor.3mf';
  setPreparedExport(exported.result,name);
  const warnings=[choice.repaired?choice.repaired.toLocaleString('de-DE')+' flächenlose Dreiecke nur in der Exportkopie entfernt.':'',choice.warning,exported.warning,importWarning].filter(Boolean);
  if(warnings.length)exportStatus($('exportState').textContent+'\n'+warnings.join('\n'));
  $('exportPanel').open=true;dockOpen('exportPanel');
 }catch(err){exportStatus('Export fehlgeschlagen: '+err.message+'. Geöffnetes Modell nicht schließen.');status3('Export fehlgeschlagen: '+err.message);}
 finally{busy=false;ui();}
}
$('paintSave').onclick=prepare3MF;$('exportPrepare').onclick=prepare3MF;

canvas.addEventListener('pointerdown',e=>{if(geoPoly.length&&!geoDrawing){geoPoly=[];geoDrawOverlay();geoUI();}if((!enabled&&!sectionPicking)||busy)return;if(tap){tap.valid=false;return;}tap={id:e.pointerId,x:e.clientX,y:e.clientY,touch:e.pointerType==='touch',valid:e.button===0&&!e.shiftKey&&pts.size<=1};});
canvas.addEventListener('pointermove',e=>{if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>7)tap.valid=false;});
canvas.addEventListener('pointerup',e=>{if(!tap||tap.id!==e.pointerId)return;let t=tap;tap=null;if(t.valid&&Math.hypot(e.clientX-t.x,e.clientY-t.y)<=7){if(sectionPicking)sectionHit(e.clientX,e.clientY);else paint(e.clientX,e.clientY,t.touch);}});
for(let evt of ['pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>{if(tap?.id===e.pointerId)tap=null;});
window.addEventListener('beforeunload',e=>{if(localSurface?.hasWork()||backupUnsaved()||backup?.saving||busy||stroke||autoProposal||photoProposal||geoPending()){e.preventDefault();e.returnValue='';}});
localSurface=window.mountSurfaceRepair214({
 canvas, readback, pickFace, findFace, captureStroke, strokeViewKey, next, core:C, detail:SB, polygon:G,
 get groups(){return groups||[];}, get chunks(){return chunks||[];}, get epoch(){return epoch;},
 get revision(){return backup?.revision;}, get triangles(){return tri;},
 get mmPerUnit(){return millimetersPerUnit();},
 formatDistance:value=>(value*sectionFactor()).toLocaleString('de-DE',{maximumSignificantDigits:4})+' '+sectionUnit(),
 get locked(){return busy||!!stroke||backupTask||backup?.saving;},
 restriction:()=>repairRestriction()||(colorGpuBroken?'Farbzustand neu laden.':''),
 pixelSize:()=>2*radius*(orth?(focusScale23??dist*.48):dist*Math.tan(Math.PI/8))/Math.max(1,canvas.clientHeight),
 surfaceProjection:()=>({origin:Array.from(center),scale:radius}),
 surfaceView(){
  const {x,y,z}=orbitBasis();
  if(orth)return {direction:z};
  // Invert the translation in view() and undo the shader's model normalization.
  const eye=Array.from(center,(origin,i)=>origin+radius*((focusPoint23?.[i]??0)+dist*z[i]-pan[0]*x[i]-pan[1]*y[i]));
  return {eye};
 },
 resumeNavigation(s){const p=s.points.at(-1);pts.set(s.id,{x:s.rect.left+p[0],y:s.rect.top+p[1],pan:false});},
 canUndoRepair:()=>!!repairUndo&&repairUndo.kind!=='refine'&&!!PB, undoRepair,
 setBusy:value=>{busy=value;ui();},
 announce:msg=>{$('status').textContent=msg;},
 prepareInput(){smartClear(true);if(enabled)toggle();if(autoProtectionVisible)autoRestore();
  measureMode=false;$('measure2').setAttribute('aria-pressed','false');},
 makeMesh:(c,row)=>createDisplayMesh(row.p,row.c,c.group.part,c.base),
 freeMesh:m=>{gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.p);if(m.c)gl.deleteBuffer(m.c);},
 displayCheck:()=>{if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Grafikvorschau fehlgeschlagen.');},
 redraw:()=>{dirty=true;},
 async commit(rows,expectedEpoch,revision){
  const valid=()=>{isAlive(expectedEpoch);if(revision!==backup?.revision||repairRestriction())throw Error('Modellstand oder Schutz hat sich geändert.');};
  valid();
  const saveStart=performance.now();
  const previousUndo=repairUndo,camera=repairCamera(),raw=backupMeta(backup),stem=raw.name.replace(/\.[^.]+$/,'');
  const before={...raw,id:PB.id(),name:stem+'_vor-reparatur.u3dv',revision:0,created:Date.now(),updated:Date.now()};
  const oldRows=chunks.map((c,i)=>backupRow(c,i,false)),original=MR.projectData(before,oldRows);
  const triangles=rows.reduce((n,r)=>n+r.p.length/9,0);
  const after={...before,id:PB.id(),name:stem+'_lokal.u3dv',triangles,count:rows.length};
  const data=MR.projectData(after,rows);
  // A fresh snapshot remains recoverable even if a different tab deleted an earlier record.
  await PB.save(before,oldRows,true);
  try{
   valid();await PB.save(after,rows.map((r,i)=>({...r,i})),true);valid();
  }catch(err){
   refreshBackupList(before.id,epoch!==expectedEpoch?'Vorher-Stand der abgebrochenen Reparatur gesichert unter '+before.name:'');
   throw Error(err.message+' · Vorher-Stand unter „Speichern“: '+before.name);
  }
  const renderStart=performance.now();
  try{
   repairReplace(data,camera,true);repairUndo={id:before.id,name:before.name};
  }catch(err){
   try{repairReplace(original,camera,false);repairUndo=previousUndo;}
   catch(reload){
    clearMeshes();dirty=true;$('empty').hidden=false;refreshBackupList(before.id);
    throw Object.assign(Error('Anzeige konnte nicht wiederhergestellt werden. Unter „Speichern“ '+before.name+' laden. '+reload.message),{repairRecovery:true});
   }
   throw Object.assign(Error('Übernahme fehlgeschlagen. Vorher-Stand wieder geladen. '+err.message),{repairRecovery:true});
  }
  $('repairStatus').textContent='Lokale Reparatur gespeichert. Vorher-Stand über „Vor Reparatur zurück“ verfügbar.';
  return {saveMs:renderStart-saveStart,renderMs:performance.now()-renderStart};
 }
});
$('smartSurface').onclick=()=>{
 if($('smartSurface').disabled||!smartHighlight()||!smartCombined||smartColorMode())return;
 smartKeep();
 localSurface.takeSelection(smartCombined.groups,()=>{
  enabled=false;sample=false;smartClear(true);showPanel('paintPanel',false);$('repairPanel').open=true;dockOpen('repairPanel');
 });
};
window.PaintEditor={surfaceMesh:m=>localSurface.displayMesh(m),loaded,cleared,canLeave,openProjectFile,drawSeeds,drawRepairMarks,photoDrawPoints,visibilityChanged,drawClip,drawSectionHover,hoverPlane,smartHighlight,cameraMoved,canAdjustClip,openSection,sectionAxisChanged,updateSurfaceClip,refreshSurfaceClip,syncSection,sectionStopped};seedInfo();magInfo();updateMode();ui();refreshBackupList();
})();
