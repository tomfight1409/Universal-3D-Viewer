'use strict';
const assert=require('node:assert/strict');

// Two independently colored object groups in an actual portable project. The
// second instance can coincide with the first to test the cross-group veto.
async function loadProject(flat,overlap,count,rowsOnly=false){
  const pb=window.ProjectBackup2135,rows=[];
  const vertex=(i,j,part)=>{
    const x=(i-32)*.25,y=(j-32)*.25;
    const basin=(dx,dy,a,b)=>Math.max(0,1-((x-dx)/a)**2-((y-dy)/b)**2)**2;
    const z=flat?0:.008*x*x-.4*basin(-.85,0,.95,.74)-.26*basin(1.6,.7,.77,.61);
    return [x+(overlap&&part===1?0:24*part),y,z];
  };
  for(let part=0;part<count;part++){
    const p=new Float32Array(64*64*18);let at=0;
    for(let i=0;i<64;i++)for(let j=0;j<64;j++){
      const a=vertex(i,j,part),b=vertex(i+1,j,part),c=vertex(i+1,j+1,part),d=vertex(i,j+1,part);
      for(const point of [a,b,d,b,c,d]){p.set(point,at);at+=3;}
    }
    const c=new Uint8Array(p.length),original=new Uint8Array(p.length);
    for(let i=0;i<c.length;i+=3){c.set(part?[17,139,92]:[212,20,31],i);original.set(part?[20,54,164]:[198,108,31],i);}
    rows.push({p,c,original,part,label:'Fläche '+(part+1)});
  }
  if(rowsOnly)return rows;
  const meta={version:1,name:'Gesamtmodell.u3dv',units:'millimeter',triangles:count*8192,count};
  await PaintEditor.openProjectFile(new File([pb.pack(meta,rows)],meta.name));
}

module.exports=async function testModelScan({ev,wait,send,port}){
  await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/viewer-v214-beta.html'});
  await wait('!!window.PaintEditor');
  assert(await ev("$('surfaceEasyAll').disabled"));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  const load=async(flat=false,overlap=false,n=2)=>{
    await ev('('+loadProject.toString()+')('+[flat,overlap,n].join()+')');
    await wait("tri==="+(8192*n)+" && !$('repairOpen').disabled");
    await ev("if(!document.body.classList.contains('simple-mode'))$('expertToggle').click();$('repairOpen').click()");
    await wait("!$('surfaceEasyAll').disabled");
  };
  const countBackups=()=>ev('ProjectBackup2135.list().then(a=>a.length)');
  const tap=async()=>{
    const p=await ev(`(async()=>{const e=$('surfaceEasyAll');e.scrollIntoView({block:'center',behavior:'instant'});
      const end=performance.now()+1500;
      do{await new Promise(requestAnimationFrame);const r=e.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
        if(!e.disabled&&r.width>0&&r.width<=innerWidth&&document.elementFromPoint(x,y)===e)return {x,y};
      }while(performance.now()<end);throw Error('Gesamtmodell-Taste nicht erreichbar '+JSON.stringify(e.getBoundingClientRect()));})()`);
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  const ready=()=>wait("!$('surfaceEasyAll').disabled",60000);
  const status=()=>ev("$('surfaceStatus').textContent");
  const savedBeforeReadback=await countBackups();
  // Two GLB nodes give the original reader two GPU chunks. Cancel at the
  // first yield, then verify the next attempt rereads *both* position buffers.
  await ev(`(()=>{
    const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0,1]}],nodes:[{mesh:0},{mesh:0,translation:[2,0,0]}],
      meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],
      bufferViews:[{buffer:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}]};
    const json=new TextEncoder().encode(JSON.stringify(doc)),pad=4*Math.ceil(json.length/4),bytes=new Uint8Array(28+pad+36);
    const d=new DataView(bytes.buffer);
    for(const [offset,v] of [[0,0x46546c67],[4,2],[8,bytes.length],[12,pad],[16,0x4e4f534a],[20+pad,36],[24+pad,0x004e4942]])d.setUint32(offset,v,true);
    bytes.fill(32,20,20+pad);bytes.set(json,20);bytes.set(new Uint8Array(Float32Array.of(0,0,0,1,0,0,0,1,0).buffer),28+pad);
    openFile(new File([bytes],'Zwei-Flächen.glb'));})()`);
  await wait('tri===2&&!worker');
  await ev(`if(!document.body.classList.contains('simple-mode'))$('expertToggle').click();$('repairOpen').click();
    window.modelReadbacks=[];window.modelNativeRead=gl.getBufferSubData;
    gl.getBufferSubData=function(...args){
      const buffer=gl.getParameter(gl.ARRAY_BUFFER_BINDING),i=meshes.findIndex(m=>m.p===buffer);
      if(i>=0){modelReadbacks.push(i);if(modelReadbacks.length===1)queueMicrotask(()=>$('surfaceCancel').click());}
      return modelNativeRead.apply(this,args);};
    $('surfaceEasyAll').click();`);
  await wait("$('surfaceStatus').textContent.includes('abgebrochen')&&!$('surfaceEasyAll').disabled");
  assert.deepEqual(await ev('modelReadbacks'),[0]);
  await tap();await ready();assert.deepEqual(await ev('modelReadbacks'),[0,0,1]);
  await ev('gl.getBufferSubData=modelNativeRead');assert.equal(await countBackups(),savedBeforeReadback);
  await load(true);
  assert(await ev("$('surfaceEasyRepair').disabled && $('surfaceEasySensitivity').value==='100' && $('surfaceEasySensitivity').max==='300'"));
  const levels=await ev(`(()=>{
    const panel=$('surfaceLevels');panel.open=true;
    const inputs=[...panel.querySelectorAll('input[type=range]')],initial=inputs.map(e=>Number(e.value));
    const set=(e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}));};
    for(const input of inputs)set(input,0);
    const allOff=$('surfaceEasyAll').disabled&&$('surfaceStatus').textContent.includes('aus');
    const labels=inputs.map(e=>e.labels[0].textContent);
    set(inputs[0],25);const low=inputs[0].getAttribute('aria-valuetext');
    set(inputs[0],100);const high=inputs[0].getAttribute('aria-valuetext');
    const widths=inputs.map(e=>e.getBoundingClientRect().width);
    inputs.forEach((e,i)=>set(e,initial[i]));panel.open=false;
    return {initial,labels,allOff,low,high,widths,ready:!$('surfaceEasyAll').disabled};
  })()`);
  assert.deepEqual(levels.initial,[0,100,0,100]);
  assert.deepEqual(levels.labels,['Glätten','Auffüllen','Abtragen','Rekonstruktion']);
  assert.ok(levels.allOff&&levels.ready&&levels.low.includes('Wenig')&&levels.high.includes('Sehr grob'));
  assert.ok(levels.widths.every(n=>n>80&&n<390));
  const initial=await countBackups();
  await ev("$('clipAxis2').value='0';$('clipAxis2').dispatchEvent(new Event('change'))");
  assert(await ev("$('surfaceEasyAll').disabled"));
  await ev("$('clipReset').click();if(!document.body.classList.contains('simple-mode'))$('expertToggle').click();$('repairOpen').click()");await ready();
  await tap();await ready();
  assert.match(await status(),/16\.384 Dreiecke in 2 Objekten untersucht.*Keine sichere Änderung/);
  assert.equal(await countBackups(),initial);
  await load();
  await ev("$('surfaceEasySensitivity').value='300';$('surfaceEasySensitivity').dispatchEvent(new Event('input'))");
  assert.equal(await ev(`(()=>{$('surfaceEasyAll').click();
    const locked=$('surfaceEasyAll').disabled&&$('surfaceEasySensitivity').disabled&&!$('surfaceCancel').hidden;
    $('surfaceCancel').click();return locked})()`),true);
  await ready();assert.match(await status(),/abgebrochen/i);assert.equal(await countBackups(),initial);
  await ev(`window.modelScanStages=[];new MutationObserver(()=>modelScanStages.push($('surfaceStatus').textContent))
    .observe($('surfaceStatus'),{childList:true});
    window.modelScanSaveLocked=[];window.realModelScanSave=ProjectBackup2135.save;
    ProjectBackup2135.save=function(...args){modelScanSaveLocked.push($('surfaceEasyAll').disabled&&$('surfaceEasyRepair').disabled&&$('surfaceCancel').hidden);return realModelScanSave.apply(this,args)};`);
  await tap();await ready();
  const applied=await status();assert.match(applied,/16\.384 Dreiecke in 2 Objekten untersucht.*Punkte angehoben und gesichert/);
  assert(await ev("modelScanStages.some(x=>x.includes('Objekt 1 von 2'))&&modelScanStages.some(x=>x.includes('Objekt 2 von 2'))"));
  assert.deepEqual(await ev('modelScanSaveLocked'),[true,true]);
  const snapshots=await ev(`(async()=>{
    const items=(await ProjectBackup2135.list()).filter(v=>v.name.startsWith('Gesamtmodell_')),a=items.find(v=>v.name.endsWith('_vor-reparatur.u3dv')),b=items.find(v=>v.name.endsWith('_lokal.u3dv'));
    if(!a||!b||a.id===b.id)throw Error('Eigenständige Vorher-/Nachher-Sicherungen fehlen');
    const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v))).join();
    window.modelScanGpu=async()=>Promise.all(meshes.map(async m=>{
      const p=new Float32Array(m.n*3),c=new Uint8Array(m.n*3);
      gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.getBufferSubData(gl.ARRAY_BUFFER,0,p);
      gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.getBufferSubData(gl.ARRAY_BUFFER,0,c);
      return [await digest(p),await digest(c)];}));
    const data=async m=>Promise.all((await ProjectBackup2135.load(m.id)).chunks.map(async chunk=>[await digest(chunk.p),await digest(chunk.c),await digest(chunk.original)]));
    const old=await data(a),next=await data(b),gpu=await modelScanGpu();
    window.modelScanBefore=old.map(r=>r.slice(0,2));
    return {changed:next.map((r,i)=>r[0]!==old[i][0]),colors:next.every((r,i)=>r[1]===old[i][1]&&r[2]===old[i][2]&&r[1]!==r[2]),gpu:JSON.stringify(gpu)===JSON.stringify(next.map(r=>r.slice(0,2))),fresh:$('surfaceEasyRepair').disabled&&!$('surfaceEasyUndo').hidden};})()`);
  assert.deepEqual(snapshots,{changed:[true,true],colors:true,gpu:true,fresh:true});
  await ev("$('surfaceEasyUndo').click()");await wait("$('surfaceEasyUndo').hidden && !$('surfaceEasyAll').disabled");
  assert(await ev('modelScanGpu().then(g=>JSON.stringify(g)===JSON.stringify(modelScanBefore))'));
  await load(false,true);const saved=await countBackups();await tap();await ready();
  assert.match(await status(),/2 Objekte wegen möglicher Berührung ausgelassen/);
  assert.equal(await countBackups(),saved);assert(await ev("$('surfaceEasyUndo').hidden"));
  await load(false,true,3);await tap();await ready();
  assert.match(await status(),/24\.576 Dreiecke in 3 Objekten untersucht.*angehoben und gesichert.*2 Objekte wegen möglicher Berührung ausgelassen/);
  const partial=await ev(`(async()=>{
    const all=await ProjectBackup2135.list(),pair=await Promise.all(['_vor-reparatur.u3dv','_lokal.u3dv'].map(s=>ProjectBackup2135.load(all.find(x=>x.count===3&&x.name.endsWith(s)).id)));
    return pair[0].chunks.map((c,i)=>c.p.every((v,n)=>v===pair[1].chunks[i].p[n]));
  })()`);assert.deepEqual(partial,[true,true,false]);
  // Fail the display load *after* both commits. The rollback reloads the
  // original model and its diagnostic must survive the resulting epoch change.
  await load();
  await ev(`(async()=>{window.modelScanRollbackBefore=await modelScanGpu();
    ProjectBackup2135.save=async function(meta,...rest){
      const saved=await realModelScanSave.call(this,meta,...rest);
      if(meta.name.endsWith('_lokal.u3dv')){
        ProjectBackup2135.save=realModelScanSave;
        const create=gl.createVertexArray;gl.createVertexArray=function(){gl.createVertexArray=create;throw Error('Grafikprobe');};
      }
      return saved;
    };})()`);
  await tap();await ready();
  assert.match(await status(),/Übernahme fehlgeschlagen.*Vorher-Stand wieder geladen.*Grafikprobe/);
  assert(await ev("modelScanGpu().then(g=>JSON.stringify(g)===JSON.stringify(modelScanRollbackBefore))"));
  // The 21-sector mouth admits a smooth cap at a measured original shoulder.
  const folded=require('./surface-folded-fixture.cjs').closedFoldedCrater(21);
  const expanded=Array.from(folded.idx).flatMap(v=>Array.from(folded.xyz.subarray(3*v,3*v+3)));
  async function loadFold(withNeighbor){
    await ev(`(async()=>{
      const folded=Float32Array.from(${JSON.stringify(expanded)}),sheet=(await (${loadProject.toString()})(false,false,1,true))[0].p;
      const positions=new Float32Array(folded.length+sheet.length);positions.set(folded);
      for(let i=0;i<sheet.length;i++)positions[folded.length+i]=sheet[i]+(i%3===0?32:0);
      const buffers=[positions];
      if(${withNeighbor})buffers.push(Float32Array.of(-.015,-.015,-.21,.015,-.015,-.21,0,.015,-.21));
      const rows=buffers.map((p,part)=>{
        const c=new Uint8Array(p.length),original=new Uint8Array(p.length);
        for(let i=0;i<p.length;i+=3){const far=p[i]>12;c.set(far?[32,142,88]:[193,35,27],i);original.set(far?[77,68,124]:[141,73,25],i);}
        return {p,c,original,part,label:part?'Nachbar':'Gefaltete Tasche'};
      });
      const name='Faltentasche.u3dv',meta={version:1,name,units:'millimeter',triangles:buffers.reduce((n,p)=>n+p.length/9,0),count:rows.length};
      await PaintEditor.openProjectFile(new File([ProjectBackup2135.pack(meta,rows)],name));
      if(!document.body.classList.contains('simple-mode'))$('expertToggle').click();
      $('repairOpen').click();
    })()`);
    await ready();
  }
  await loadFold(false);
  const original=await ev('modelScanGpu()'),oldFaces=await ev('tri');await tap();await ready();
  const rebuilt=await status();assert.match(rebuilt,/\d+ Punkte angehoben, 1 Kratertasche rekonstruiert und gesichert/);
  assert.notEqual(await ev('tri'),oldFaces);
  assert(await ev(`(async()=>{const m=(await ProjectBackup2135.list()).find(r=>r.name==='Faltentasche_lokal.u3dv');
    const row=(await ProjectBackup2135.load(m.id)).chunks[0];
    return row.p.length===9*tri&&row.c.every((v,i)=>v===(row.p[i-i%3]>12?[32,142,88]:[193,35,27])[i%3])&&
      row.original.every((v,i)=>v===(row.p[i-i%3]>12?[77,68,124]:[141,73,25])[i%3]);
  })()`));
  await ev("$('surfaceEasyUndo').click()");await wait("$('surfaceEasyUndo').hidden && !$('surfaceEasyAll').disabled");
  assert.deepEqual(await ev('modelScanGpu()'),original);
  await loadFold(true);const safelySaved=await countBackups();await tap();await ready();
  assert.match(await status(),/1 Objekt wegen möglicher Berührung ausgelassen/);
  assert.equal(await countBackups(),safelySaved);
  // The wall lies below the entire final surface in another object. Only
  // the clearance envelope (beyond contact) can stop this inward cut.
  for(const wall of [false,true]){
    await ev(`(async()=>{
      const heights=new Map([['0,0',1.6],['0,1',.65],['1,0',.3],['-1,0',.1],['0,-1',.14],['1,-1',.5],['-1,1',.5]]);
      const p=[],point=(x,y)=>[x,y,heights.get(x+','+y)||0];
      for(let y=-12;y<12;y++)for(let x=-12;x<12;x++)
        p.push(...point(x,y),...point(x+1,y),...point(x,y+1),...point(x+1,y),...point(x+1,y+1),...point(x,y+1));
      const parts=[Float32Array.from(p)];
      if(${wall})parts.push(Float32Array.of(0,0,-.08,.03,0,-.08,0,.03,-.08));
      const rows=parts.map((p,part)=>({p,c:new Uint8Array(p.length).fill(192),original:new Uint8Array(p.length).fill(127),part,label:'Teil '+part}));
      const name='Kantenschutz.u3dv',meta={version:1,name,units:'millimeter',triangles:parts.reduce((n,p)=>n+p.length/9,0),count:rows.length};
      await PaintEditor.openProjectFile(new File([ProjectBackup2135.pack(meta,rows)],name));
      $('repairOpen').click();
      for(const [suffix,level] of [['Smooth',0],['Fill',0],['Remove',100],['Reconstruct',0]]){
        const e=$('surfaceLevel'+suffix);e.value=level;e.dispatchEvent(new Event('input',{bubbles:true}));
      }
    })()`);
    const before=await countBackups();await tap();await ready();
    if(wall){
      assert.match(await status(),/1 Objekt wegen möglicher Berührung ausgelassen/);
      assert.equal(await countBackups(),before);
    }else assert.match(await status(),/abgetragen.*gesichert/);
  }
  // A full closed slab has a rough bump. A tiny separate part just below
  // the repaired plane must block the cut, even between sample rays.
  const {g}=require('./surface-slab-v214.cjs')('plane',1,-1);
  const slab=Array.from(g.idx).flatMap(v=>Array.from(g.xyz.subarray(3*v,3*v+3)));
  for(const neighbor of [true,false]){
    await ev(`(async()=>{
      const parts=[Float32Array.from(${JSON.stringify(slab)})];
      if(${neighbor})parts.push(Float32Array.of(.09,.04,-.08,.12,.04,-.08,.09,.07,-.08));
      const rows=parts.map((p,part)=>({p,c:new Uint8Array(p.length).fill(192),original:new Uint8Array(p.length).fill(127),part,label:'Teil '+part}));
      const name='Kuppe.u3dv',meta={version:1,name,units:'millimeter',triangles:parts.reduce((n,p)=>n+p.length/9,0),count:rows.length};
      await PaintEditor.openProjectFile(new File([ProjectBackup2135.pack(meta,rows)],name));
      $('repairOpen').click();
      $('surfaceMethod').value='deep';$('surfaceMethod').dispatchEvent(new Event('change'));
    })()`);
    const before=await countBackups();
    assert(await ev("$('surfaceRepairExcess').checked && !$('surfaceDeepSettings').hidden && $('surfaceControls').scrollWidth<=$('surfaceControls').clientWidth+2"));
    if(!neighbor){
      await ev("$('surfaceRepairExcess').click()");
      await tap();await wait("$('surfaceStatus').textContent.includes('Keine sichere Änderung gefunden')");await ready();
      assert.equal(await countBackups(),before);
      await ev("$('surfaceRepairExcess').click()");
    }
    await tap();await ready();
    if(neighbor){
      assert.match(await status(),/1 Objekt wegen möglicher Berührung ausgelassen/);
      assert.equal(await countBackups(),before);
    }else{
      assert.match(await status(),/1 weitere Stelle rekonstruiert.*1 mit Abtrag.*gesichert/);
      assert.match(await ev("$('surfaceContourReport').textContent"),/Neu aufgebaut · 1 ebene/);
      assert.equal(await countBackups(),before+2);
    }
  }
  await send('Emulation.clearDeviceMetricsOverride');
  return {applied,rebuilt,automaticBumpAndWallVeto:true,foldNeighborVeto:true,unchangedFlat:true,cancelled:true,readbackRestart:[0,0,1],overlapRejected:true,unaffectedGroups:partial,gpuFailureRollback:true,snapshots};
};
