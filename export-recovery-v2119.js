/* Local emergency recovery. */
function repairGroups(groups){
 const result=[];let removed=0,empty=0,original=0,retained=0;
 const bad=(idx,i)=>idx[i]===idx[i+1]||idx[i]===idx[i+2]||idx[i+1]===idx[i+2];
 for(const g of groups){
  const idx=g.idx,n=idx.length/3;
  if(!Number.isInteger(n)||g.chunks.some(c=>c.c.length%9)||g.chunks.reduce((s,c)=>s+c.c.length/9,0)!==n)throw Error('Dreiecks-/Farbzuordnung stimmt nicht überein.');
  let count=0;for(let i=0;i<idx.length;i+=3)if(bad(idx,i))count++;
  original+=n;removed+=count;retained+=n-count;
  if(!n||count===n){empty++;continue;}
  if(!count){result.push(g);continue;}
  const clean=new Uint32Array((n-count)*3),chunks=[];let offset=0,out=0;
  for(const c of g.chunks){
   const len=c.c.length/9;let start=0;
   for(let t=0;t<len;t++){let i=(offset+t)*3;
    if(bad(idx,i)){if(t>start)chunks.push({c:c.c.subarray(start*9,t*9)});start=t+1;}
    else{clean[out++]=idx[i];clean[out++]=idx[i+1];clean[out++]=idx[i+2];}
   }
   if(start<len)chunks.push({c:c.c.subarray(start*9)});
   offset+=len;
  }
  if(out!==clean.length)throw Error('Interner Export-Zuordnungsfehler.');
  result.push({label:g.label,xyz:g.xyz,idx:clean,chunks});
 }
 if(!retained||!result.length)throw Error('Keine gültigen Dreiecke für 3MF übrig.');
 return {groups:result,removed,empty,original,retained};
}
/* Emergency export for a still-open old beta tab; same-origin, no upload. */
(async function(){
 'use strict';
 if(window.__u3dvRescueRunning)return;
 const $=id=>document.getElementById(id),state=$('exportState'),button=$('exportPrepare');
 const say=s=>{if(state)state.textContent=s;const t=$('status');if(t)t.textContent=s;};
 if(!state||!button||button.disabled||typeof button.onclick!=='function'||!state.textContent.includes('identische Eckpunkte')||!button.onclick.toString().includes('gs.push({label:g.label,xyz:t.xyz,idx:t.idx,chunks:g.chunks})')){alert('Rettung nur im geöffneten alten Viewer nach dem Fehler „identische Eckpunkte“ starten. Kein Modell wird geändert.');return;}
 if(!window.Safe3MF||typeof tri==='undefined'||!tri){alert('Kein geöffnetes Modell gefunden.');return;}
 window.__u3dvRescueRunning=true;
 let captured=null,originalPush=Array.prototype.push,hook=null,shield=null;
 const restore=()=>{if(hook&&Array.prototype.push===hook)Array.prototype.push=originalPush;};
 try{
  hook=function(...items){const ret=Reflect.apply(originalPush,this,items);const x=items[0];
   if(items.length===1&&x&&typeof x.label==='string'&&x.xyz instanceof Float32Array&&x.idx instanceof Uint32Array&&Array.isArray(x.chunks)&&x.chunks.every(c=>c.c instanceof Uint8Array)){
    if(!captured||captured===this){captured=this;if(captured.reduce((s,g)=>s+g.idx.length/3,0)===tri)restore();}
   }
   return ret;
  };
  Array.prototype.push=hook;
  try{await button.onclick();}finally{restore();}
  if(!captured||captured.reduce((s,g)=>s+g.idx.length/3,0)!==tri||!state.textContent.includes('identische Eckpunkte'))throw Error('Der vorhandene Exportzustand konnte nicht eindeutig übernommen werden.');
  const fixed=repairGroups(captured);
  if(!fixed.removed||!confirm(fixed.removed+' Dreiecke mit identischen Eckpunkten nur aus der Exportkopie entfernen? '+fixed.retained.toLocaleString('de-DE')+' übrige Dreiecke und ihre aktuellen Farben bleiben erhalten.'))return;
  shield=document.createElement('div');shield.setAttribute('role','status');shield.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#14202be8;color:white;padding:25px;text-align:center;font:16px system-ui';shield.textContent='Rettungsexport läuft. Seite nicht schließen.';document.body.appendChild(shield);
  const unit=/GLB/.test(lastUnits)?'meter':/STL|OBJ/.test(lastUnits)?$('paintUnit').value:lastUnits==='mm'?'millimeter':lastUnits;
  const preferred=[1,2,3,4].map(i=>parseInt($('autoP'+i)?.value?.slice(1),16)).filter(Number.isFinite);
  const mode=$('exportMode').value;
  const result=await window.Safe3MF.create(fixed.groups,unit,{mode,preferred},(g,t,n)=>{let msg='Rettungsexport · Objekt '+(g+1)+'/'+fixed.groups.length+' · '+Math.round(100*t/n)+' %';say(msg);shield.textContent=msg;});
  if(result.triangles!==fixed.retained)throw Error('Export-Dreiecksanzahl stimmt nicht überein.');
  const name=($('name').textContent.replace(/\.[^.]+$/,'')||'Modell')+'_GERETTET.3mf',url=URL.createObjectURL(result.blob),a=$('exportDownload'),share=$('exportShare');
  a.href=url;a.download=name;$('exportReady').hidden=false;$('exportPanel').open=true;
  const file=new File([result.blob],name,{type:'model/3mf'});
  let can=false;try{can=typeof navigator.share==='function'&&navigator.canShare({files:[file]});}catch(_){}
  share.hidden=!can;share.onclick=()=>navigator.share({files:[file],title:name}).catch(err=>{if(err.name!=='AbortError')say('Teilen fehlgeschlagen. Download weiter verfügbar.');});
  say('Rettungsdatei erzeugt: '+name+' · '+fixed.removed+' fehlerhafte Dreiecke ausgelassen · '+fixed.retained.toLocaleString('de-DE')+' Dreiecke · jetzt herunterladen oder teilen.');alert('Rettungsdatei bereit. Jetzt „3MF herunterladen“ oder „Teilen“ wählen. Noch nicht neu laden!');
 }catch(err){say('Rettung nicht abgeschlossen: '+err.message+'. Tab geöffnet lassen.');alert('Rettung nicht abgeschlossen: '+err.message);}
 finally{restore();shield?.remove();window.__u3dvRescueRunning=false;}
})();
