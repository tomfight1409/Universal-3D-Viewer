/* Explicit desktop WebGL + IndexedDB acceptance run.
   node tests/surface-browser-v214.cjs [path-to-chrome]
   Set SURFACE_MODEL to inspect an existing file locally instead of running the synthetic transaction test. */
'use strict';
const fs=require('node:fs/promises'),path=require('node:path');
const http=require('node:http'),{spawn}=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),bin=process.argv[2]||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(n=32){
  const lines=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
    const x=i*32/n,y=j*32/n,z=-.6*Math.max(0,1-((x-16)**2+(y-16)**2)/16)**2;
    lines.push('v '+[x,y,z,.24,.63,.35].join(' '));
  }
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=1+i*(n+1)+j,b=a+n+1;
    lines.push('f '+[a,b,b+1].join(' '),'f '+[a,b+1,a+1].join(' '));
  }
  return lines.join('\n');
}
async function main(){
  await fs.access(bin);
  const scratch=path.join(root,'.private-v214');
  const created=await fs.mkdir(scratch,{recursive:true});
  const temp=await fs.mkdtemp(path.join(scratch,'surface-browser-'));
  const server=http.createServer(async(req,res)=>{
    const n=req.url.split('?')[0].slice(1)||'index.html';
    if(!/^[a-zA-Z0-9._-]+\.(js|html|webmanifest|png)$/.test(n)){res.writeHead(404).end();return;}
    try{
      const data=await fs.readFile(path.join(root,n));
      res.writeHead(200,{'Content-Type':n.endsWith('.html')?'text/html':n.endsWith('.js')?'application/javascript':n.endsWith('.png')?'image/png':'application/manifest+json'}).end(data);
    }catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const port=server.address().port,profile=path.join(temp,'profile');
  const chrome=spawn(bin,['--headless=new','--remote-debugging-port=0','--user-data-dir='+profile,
    '--no-first-run','--disable-extensions','--disable-background-networking','--disable-sync',
    '--disable-breakpad','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--window-size=1280,920','about:blank'],{stdio:'ignore',env:{...process.env,TMPDIR:temp}});
  let socket,ev,dialog,responseText='';
  try{
    let debug;
    for(let i=0;i<100&&!debug;i++){
      if(chrome.exitCode!==null)throw Error('Chrome konnte nicht starten.');
      try{debug=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);}catch{await sleep(100);}
    }
    const page=(await (await fetch('http://127.0.0.1:'+debug+'/json/list')).json()).find(p=>p.type==='page');
    socket=new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
    let seq=0;const waiting=new Map(),errors=[];
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      const id=++seq;waiting.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));
    });
    socket.onmessage=({data})=>{
      const r=JSON.parse(data),p=waiting.get(r.id);
      if(p){waiting.delete(r.id);if(r.error)p.reject(Error(r.error.message));else p.resolve(r.result);}
      else if(r.method==='Runtime.exceptionThrown')errors.push(r.params.exceptionDetails.exception?.description||r.params.exceptionDetails.text);
      else if(r.method==='Page.javascriptDialogOpening'){dialog=r.params.message;send('Page.handleJavaScriptDialog',{accept:true});}
    };
    ev=async expression=>{
      const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
      if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
      return r.result.value;
    };
    const wait=async(expression,timeout=10000)=>{
      for(let end=Date.now()+timeout;Date.now()<end;){
        if(await ev(expression))return;
        await sleep(60);
      }
      throw Error('Zeitlimit bei '+expression);
    };
    await send('Runtime.enable');await send('Page.enable');
    await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/viewer-v214-beta.html'});
    await wait('!!window.PaintEditor');
    assert(await ev('!!gl&&!!prog'),'WebGL2/Shader');
    async function tubeStripAcceptance(){
      const rows=60,cols=48,lines=[],stroke=[];
      function point(i,angle){
        const k=(i-30)/30,t=k*.35;
        const arc=Math.min(angle,2*Math.PI-angle)*cols/(2*Math.PI);
        const pit=.22*Math.max(0,1-(arc/4)**2-((i-28)/4)**2)**2;
        const r=(.95+.10*k)*(1-pit),l=r*Math.sin(angle);
        return [16*Math.sin(t)+l*Math.sin(t),16*(1-Math.cos(t))-l*Math.cos(t),r*1.12*Math.cos(angle)];
      }
      for(let i=0;i<rows;i++){
        for(let j=0;j<cols;j++)lines.push('v '+point(i,j*2*Math.PI/cols).join(' ')+' .3 .65 .48');
        if(i>=10&&i<=49)stroke.push(point(i,Math.PI/24));
      }
      for(let i=0;i<rows-1;i++)for(let j=0;j<cols;j++){
        const a=1+i*cols+j,b=1+i*cols+(j+1)%cols;
        lines.push('f '+[a,b,b+cols].join(' '),'f '+[a,b+cols,a+cols].join(' '));
      }
      const fixture=path.join(temp,'Bogenrohr-Strichtest.obj');
      await fs.writeFile(fixture,lines.join('\n'));
      const doc=await send('DOM.getDocument'),input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'});
      const original=(rows-1)*cols*2;
      await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[fixture]});
      await wait('tri==='+original+' && !worker');
      await ev("if(document.body.classList.contains('simple-mode'))$('expertToggle').click();document.getElementById('repairOpen').click();document.querySelector('[data-view=top]').click();if(!orth)document.getElementById('ortho').click();");
      await ev(`(()=>{const tool=document.getElementById('surfaceTool');tool.value='tube-band';tool.dispatchEvent(new Event('input',{bubbles:true}));tool.dispatchEvent(new Event('change',{bubbles:true}));for(const [id,value] of [['surfaceStrength',100],['surfaceShift',.35],['surfaceSize',.17]]){const el=document.getElementById(id);el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}));}})()`);
      assert.equal(await ev("document.getElementById('surfaceMode').value"),'strip');
      const gpuDigest=`(()=>{let pos=0xffffffff,rgb=0xffffffff;for(const m of meshes){const bytes=new Uint8Array(m.n*12);gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.getBufferSubData(gl.ARRAY_BUFFER,0,bytes);pos=PaintCore.crcUpdate(pos,bytes);if(m.c){const colors=new Uint8Array(m.n*3);gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.getBufferSubData(gl.ARRAY_BUFFER,0,colors);rgb=PaintCore.crcUpdate(rgb,colors);}}return {pos,rgb,faces:tri};})()`;
      const before=await ev(gpuDigest);
      await ev("document.getElementById('surfaceSelect').click()");
      await wait("document.getElementById('surfaceSelect').getAttribute('aria-pressed')==='true' && !document.getElementById('surfaceSelect').disabled");
      const pixels=await ev(`(()=>{dirty=true;render();const m=lastMVP,b=canvas.getBoundingClientRect();return ${JSON.stringify(stroke)}.map(q=>{const p=q.map((v,k)=>(v-center[k])/radius);const row=j=>m[j]*p[0]+m[4+j]*p[1]+m[8+j]*p[2]+m[12+j];return {x:b.left+(1+row(0)/row(3))*b.width/2,y:b.top+(1-row(1)/row(3))*b.height/2};});})()`);
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...pixels[0]});
      for(const p of pixels.slice(1))await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,...p});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pixels.at(-1)});
      await wait("!document.getElementById('surfacePreview').disabled");
      const selected=await ev("parseInt(document.getElementById('surfaceCount').textContent.replaceAll('.',''))");
      assert(selected>4*cols&&selected<original);
      const marked=await ev(`(()=>{const ids=[${2*(30*cols)},${2*(30*cols+24)},${2*cols}];return ids.map(f=>{const m=meshes.find(m=>m.faceBase<=f&&f<m.faceBase+m.n/3),v=PaintEditor.surfaceMesh(m);if(!v)return false;const rgb=new Uint8Array(3);gl.bindBuffer(gl.ARRAY_BUFFER,v.c);gl.getBufferSubData(gl.ARRAY_BUFFER,(f-m.faceBase)*9,rgb);return [[255,191,71],[38,152,206],[0,215,180]].some(c=>c.every((x,k)=>x===rgb[k]));});})()`);
      assert.deepEqual(marked,[true,true,false],'Front, verdeckte Rückseite, außerhalb des Streifens');
      await ev("document.getElementById('surfacePreview').click()");
      await wait("!document.getElementById('surfaceApply').disabled",20000);
      const note=await ev("document.getElementById('surfaceStatus').textContent");
      assert(await ev("meshes.some(m=>!!PaintEditor.surfaceMesh(m))"));
      const camera=await ev('Array.from(lastMVP)');
      await ev("document.getElementById('surfaceCompare').click()");
      assert(await ev("meshes.every(m=>!PaintEditor.surfaceMesh(m))"));
      await ev("document.getElementById('surfaceCompare').click()");
      assert.deepEqual(await ev('Array.from(lastMVP)'),camera);
      await ev("document.getElementById('surfaceApply').click()");
      await wait("!document.getElementById('repairUndo').disabled",20000);
      const after=await ev(gpuDigest);assert.notEqual(before.pos,after.pos);
      assert(await ev("document.getElementById('surfaceCount').textContent.startsWith('0 ')"));
      const backups=await ev(`(async()=>{const saved=(await ProjectBackup2135.list()).filter(m=>m.name.includes('Bogenrohr-Strichtest'));return Promise.all(saved.map(async m=>({triangles:m.triangles,readable:(await ProjectBackup2135.load(m.id)).chunks.length===m.count})));})()`);
      assert.deepEqual(backups.map(b=>b.triangles).sort((a,b)=>a-b),[original,after.faces].sort((a,b)=>a-b));
      assert(backups.every(b=>b.readable));
      await ev("document.getElementById('repairUndo').click()");
      await wait("document.getElementById('repairStatus').textContent.includes('Vorher-Stand wiederhergestellt')");
      assert.deepEqual(await ev(gpuDigest),before);
      return {selected,original,after:after.faces,restored:true,marked,preview:note};
    }
    async function mobilePreviewFeedback(){
      await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/viewer-v214-beta.html'});
      await wait('!!window.PaintEditor');
      assert.equal(await ev("$('surfaceMode').value"),'detail');
      assert.equal(await ev("$('surfaceSelect').textContent"),'Markieren');
      await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
      await send('Emulation.setTouchEmulationEnabled',{enabled:true});
      const file=path.join(temp,'Pinsel-Krater.obj');
      await fs.writeFile(file,fixture(128));
      const doc=await send('DOM.getDocument'),input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'});
      await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[file]});
      await wait('tri===32768 && !worker');
      await ev("$('expertToggle').click();$('repairOpen').click();document.querySelector('[data-view=top]').click();if(!orth)$('ortho').click();$('surfaceRadius').value=110;$('surfaceMode').value='brush';$('surfaceSelect').click()");
      await wait("$('surfaceSelect').getAttribute('aria-pressed')==='true' && !$('surfaceSelect').disabled");
      const tap=async pt=>{
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
        await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      };
      await tap(await ev("(()=>{const b=canvas.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};})()"));
      await wait("!$('surfacePreview').disabled");
      const chosen=await ev("$('surfaceCount').textContent"),n=parseInt(chosen.replaceAll('.',''));
      assert(n>6000,chosen);
      // A chosen interior patch has no open rim. Rejecting the hole tool must
      // explain the outcome beside the tapped button and preserve its selection.
      await ev("$('surfaceTool').value='hole';$('surfaceTool').dispatchEvent(new Event('input'))");
      const tapButton=async id=>{
        const pt=await ev(`(async()=>{const el=$(${JSON.stringify(id)});
          let covering;
          for(let frame=0;frame<60;frame++){
            el.scrollIntoView({block:'center',behavior:'instant'});
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
            covering=document.elementFromPoint(x,y);
            if(!el.disabled&&covering===el)return {x,y};
          }
          throw Error('Taste '+el.id+' nicht erreichbar, Treffer '+(covering?.id||covering?.tagName));})()`);
        await tap(pt);
      };
      await tapButton('surfaceAnalyze');
      await wait("$('surfaceStatus').textContent.includes('Analyse abgeschlossen')");
      const startWatch=()=>ev("window.__started=false;$('surfacePreview').addEventListener('click',()=>{window.__started=$('surfacePreview').getAttribute('aria-busy')==='true'&&$('surfaceStatus').textContent.includes('wird berechnet');},{once:true})");
      await startWatch();await tapButton('surfacePreview');
      await wait("$('surfaceStatus').dataset.state==='error' && !$('surfacePreview').disabled");
      assert(await ev("window.__started && $('surfaceApply').disabled && $('surfacePreview').textContent.includes('erneut')"));
      assert.equal(await ev("$('surfaceCount').textContent"),chosen);
      const visible=await ev("(()=>{const s=$('surfaceStatus').getBoundingClientRect(),d=$('dockScroll').getBoundingClientRect();return s.top>=d.top && s.bottom<=d.bottom && $('surfaceStatus').scrollHeight<=$('surfaceStatus').clientHeight+1;})()");
      assert(visible,'Der vollständige Ablehnungsgrund soll nach dem Antippen im mobilen Dock sichtbar sein.');
      const rejection=await ev("$('surfaceStatus').textContent");
      await ev("$('surfaceTool').value='fill';$('surfaceTool').dispatchEvent(new Event('input'))");
      await startWatch();await tapButton('surfacePreview');
      await wait("$('surfaceStatus').dataset.state==='ready' && !$('surfaceApply').disabled",30000);
      assert(await ev('window.__started'));assert.equal(await ev("$('surfaceCount').textContent"),chosen);
      assert(await ev("(()=>{const d=$('dockScroll').getBoundingClientRect();return $('surfaceStatus').getBoundingClientRect().top>=d.top-1 && $('surfaceApply').getBoundingClientRect().bottom<=d.bottom+1;})()"),'Vorschautext und Übernehmen sollen nach dem Tippen zusammen im Werkzeugdock sichtbar sein.');
      const preview=await ev("$('surfaceStatus').textContent");
      await tapButton('expertToggle');
      assert(await ev("document.body.classList.contains('simple-mode') && !$('surfaceEasyRepair').disabled && getComputedStyle($('surfaceApply')).display==='none' && !$('surfaceTool').getClientRects().length"));
      assert(await ev("$('surfaceEasySensitivity').value==='100' && $('surfaceEasySensitivity').max==='300'"));
      // Reuse the confirmed mask after switching to simple. A failed backup
      // must leave it available for retry, without an extra preview or Apply.
      await ev("const saveOriginal=ProjectBackup2135.save;ProjectBackup2135.save=async()=>{ProjectBackup2135.save=saveOriginal;throw Error('Speicherprobe fehlgeschlagen');}");
      await tapButton('surfaceEasyRepair');
      await wait("$('surfaceStatus').textContent.includes('Speicherprobe fehlgeschlagen') && !$('surfaceEasyRepair').disabled");
      assert.equal(await ev("$('surfaceCount').textContent"),chosen);
      await ev("$('surfaceEasySensitivity').value=75;$('surfaceEasySensitivity').dispatchEvent(new Event('input'))");
      await tapButton('surfaceEasyRepair');
      await wait("!$('surfaceEasyUndo').hidden && !$('surfaceEasyUndo').disabled && $('surfaceStatus').textContent.includes('aufgefüllt')");
      const simpleResult=await ev("$('surfaceStatus').textContent");
      assert(await ev("$('surfaceEasyValue').textContent==='75 %' && $('surfaceCount').textContent.startsWith('0 ')"));
      await tapButton('surfaceEasyUndo');
      await wait("$('surfaceStatus').textContent.includes('Vorher-Stand wiederhergestellt')");
      // Start again from a fingertip on the model. Hidden expert controls
      // must not leak the tube-strip, subtract or disabled-protection settings.
      await ev("$('surfaceMode').value='strip';$('surfaceTool').value='tube-band';$('surfaceSubtract').setAttribute('aria-pressed','true');$('surfaceEasySensitivity').value=300;$('surfaceEasySensitivity').dispatchEvent(new Event('input'))");
      assert(await ev("$('surfaceEasyValue').textContent==='300 %'"));
      await tapButton('surfaceSelect');
      await wait("$('surfaceSelect').getAttribute('aria-pressed')==='true' && !$('surfaceSelect').disabled");
      assert.equal(await ev("$('surfaceSelect').textContent"),'Markieren');
      await ev(`(()=>{const post=Worker.prototype.postMessage;
        Worker.prototype.postMessage=function(m,...args){
          if(m.type==='select'){window.__detailPick={mode:m.mode,radius:m.footprint.radius,sensitivity:m.sensitivity};Worker.prototype.postMessage=post;}
          return post.call(this,m,...args);
        };})()`);
      const centerTap=await ev("(()=>{const b=canvas.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};})()");
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[centerTap]});
      const width=await ev("Number($('surfacePath').firstElementChild.getAttribute('stroke-width'))");
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await wait("!$('surfaceEasyRepair').disabled && $('surfaceEasyUndo').hidden && $('surfaceStatus').textContent.includes('Bereich markiert')");
      const detail=await ev('window.__detailPick');
      assert.equal(detail.mode,'detail');
      assert.equal(detail.sensitivity,1);
      assert(Math.abs(detail.radius-11.2)<1e-6 && Math.abs(2*detail.radius-width)<1e-6);
      // Simulate the end validator vetoing only the extra detail. The same
      // selection must run through the whole baseline plan before one commit.
      await ev(`(()=>{window.__repairLevels=[];const post=Worker.prototype.postMessage;
        Worker.prototype.postMessage=function(m,...args){
          if(m.type==='preview'&&m.options.restoreRounding){
            window.__repairLevels.push(m.options.fillSensitivity);
            if(window.__repairLevels.length===1){
              queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:{id:m.id,error:'Farbgrenze in der Ersatzfläche.',retryAtDefault:true}})));return;
            }
            Worker.prototype.postMessage=post;
          }
          return post.call(this,m,...args);
        };})()`);
      await tapButton('surfaceEasyRepair');
      await wait("!$('surfaceEasyUndo').disabled && !$('surfaceEasyUndo').hidden && $('surfaceStatus').textContent.includes('aufgefüllt')");
      assert.deepEqual(await ev('window.__repairLevels'),[3,1]);
      assert(await ev("$('surfaceStatus').textContent.includes('100 %') && $('surfaceEasyValue').textContent==='300 %'"));
      const savedCount=()=>ev("ProjectBackup2135.list().then(items=>items.length)");
      const saved=await savedCount();
      await tapButton('surfaceSelect');
      await wait("$('surfaceSelect').getAttribute('aria-pressed')==='true' && !$('surfaceSelect').disabled");
      const flatPoint=await ev(`(()=>{dirty=true;render();const m=lastMVP,b=canvas.getBoundingClientRect();
        const p=[6,6,0].map((v,i)=>(v-center[i])/radius);
        const row=j=>m[j]*p[0]+m[4+j]*p[1]+m[8+j]*p[2]+m[12+j];
        return {x:b.left+(1+row(0)/row(3))*b.width/2,y:b.top+(1-row(1)/row(3))*b.height/2};
      })()`);
      await tap(flatPoint);
      await wait("!$('surfaceEasyRepair').disabled && $('surfaceStatus').textContent.includes('Bereich markiert')");
      const flatMark=await ev("$('surfaceCount').textContent");
      await tapButton('surfaceEasyRepair');
      await wait("$('surfaceStatus').textContent.includes('Das Modell ist unverändert.') && !$('surfaceEasyRepair').disabled");
      const flatResult=await ev("$('surfaceStatus').textContent");
      assert(!flatResult.includes('mehr Fläche'));
      assert.equal(await ev("$('surfaceCount').textContent"),flatMark);
      assert.equal(await savedCount(),saved);
      // The optional depth pass must reject a planar mark without consuming
      // the selection or saving a new project. Test the narrow dock as well.
      assert.equal(await ev("$('surfaceMethod').value"),'standard');
      const method=value=>ev(`(()=>{const e=$('surfaceMethod');e.value='${value}';e.dispatchEvent(new Event('change'));})()`);
      await method('contour');
      assert(await ev("!$('surfaceContourSettings').hidden && $('surfaceDeepSettings').hidden && $('surfaceLevels').hidden && $('surfaceEasyRange').hidden"));
      await ev("$('surfaceContourStrength').value=45;$('surfaceContourStrength').dispatchEvent(new Event('input'))");
      assert.equal(await ev("$('surfaceContourValue').textContent"),'45 %');
      assert(await ev(`(()=>{const s=$('surfaceContourStrength');s.scrollIntoView({block:'center'});
        const r=s.getBoundingClientRect();return r.width>0&&r.right<=innerWidth&&
        document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)===s&&
        $('surfaceContourSettings').scrollWidth<=$('surfaceContourSettings').clientWidth+1;})()`));
      await method('deep');
      assert(await ev("$('surfaceContourSettings').hidden && !$('surfaceEasyRange').hidden"));
      await ev("$('surfaceDeepStrength').value=25;$('surfaceDeepStrength').dispatchEvent(new Event('input'))");
      assert(await ev("!$('surfaceDeepSettings').hidden && $('surfaceLevels').hidden && $('surfaceDeepValue').textContent==='25 %'"));
      assert(await ev("$('surfaceFillHeight').value==='0' && !$('surfaceFillHeight').disabled"));
      await ev("$('surfaceFillHeight').value=75;$('surfaceFillHeight').dispatchEvent(new Event('input'))");
      assert(await ev("$('surfaceFillHeightValue').textContent==='75 %' && $('surfaceDeepStrength').value==='25'"));
      assert(await ev("$('surfaceCraterSettings').hidden && !$('surfaceCraterLimit').checked"));
      await tapButton('surfaceCraterLimit');
      await wait("!$('surfaceCraterSettings').hidden && !$('surfaceCraterUnits').hidden");
      assert(await ev("$('surfaceCraterMaxValue').value==='1,00 mm' && $('surfaceCraterMinValue').value==='0,00 mm'"));
      await ev("$('surfaceCraterMax').previousElementSibling.click()");
      assert.equal(await ev("$('surfaceCraterMax').getAttribute('aria-valuetext')"),'0,99 mm');
      await ev("$('surfaceCraterMin').value='100';$('surfaceCraterMin').dispatchEvent(new Event('input'))");
      assert.equal(await ev("$('surfaceCraterMax').value"),'100');
      await ev("$('surfaceCraterMax').value='0';$('surfaceCraterMax').dispatchEvent(new Event('input'))");
      assert.equal(await ev("$('surfaceCraterMin').value"),'0');
      // OBJ has no declared units. Do not silently interpret the range as mm.
      await tapButton('surfaceEasyAll');
      await wait("$('surfaceStatus').textContent.includes('Einheit der Datei wählen') && !$('surfaceEasyAll').disabled");
      assert.equal(await ev("$('surfaceCount').textContent"),flatMark);
      assert.equal(await savedCount(),saved);
      assert(await ev("$('surfaceControls').scrollWidth<=$('surfaceControls').clientWidth+2 && $('surfaceSelect').textContent==='Markieren'"));
      await tapButton('surfaceCraterLimit');
      await tapButton('surfaceGrooveLimit');
      assert(await ev("!$('surfaceGrooveSettings').hidden && !$('surfaceGrooveUnits').hidden"));
      await ev("$('surfaceGrooveMax').previousElementSibling.click()");
      assert.equal(await ev("$('surfaceGrooveMaxValue').value"),'0,99 mm');
      assert.equal(await ev("$('surfaceCraterMax').value"),'0');
      await tapButton('surfaceEasyAll');
      await wait("$('surfaceStatus').textContent.includes('Rinnenbreite bitte die Einheit') && !$('surfaceEasyAll').disabled");
      assert.equal(await ev("$('surfaceCount').textContent"),flatMark);
      assert.equal(await savedCount(),saved);
      await tapButton('surfaceGrooveLimit');
      await tapButton('surfaceEasyRepair');
      await wait("!$('surfaceEasyRepair').disabled && !$('surfaceContourDetails').hidden && $('surfaceStatus').textContent.includes('Prüfbericht')");
      const deepResult=await ev("$('surfaceContourReport').textContent");
      assert.match(deepResult,/0 zusammenhängende Rohrabschnitte/);
      assert.equal(await ev("$('surfaceCount').textContent"),flatMark);
      assert.equal(await savedCount(),saved);
      await method('standard');
      assert(await ev("$('surfaceContourDetails').hidden && $('surfaceDeepSettings').hidden && !$('surfaceLevels').hidden"));
      return {selected:n,rejection,preview,simpleResult,flatResult,deepResult};
    }
    const wholeModel=()=>require('./surface-model-all-browser.cjs')({ev,wait,send,port});
    if(process.env.SURFACE_WHOLE_ONLY==='1'){
      console.log(await wholeModel());assert.deepEqual(errors,[]);return;
    }
    if(process.env.SURFACE_FEEDBACK_ONLY==='1'){
      const mobile=await mobilePreviewFeedback();assert.deepEqual(errors,[]);
      console.log(JSON.stringify(mobile,null,2));return;
    }
    if(process.env.SURFACE_TUBE_ONLY==='1'){
      const tube=await tubeStripAcceptance();assert.deepEqual(errors,[]);
      console.log(JSON.stringify({browser:(await send('Browser.getVersion')).product,tube},null,2));return;
    }
    if(process.env.SURFACE_MODEL){
      const file=path.resolve(process.env.SURFACE_MODEL);
      await fs.access(file);
      const doc=await send('DOM.getDocument'),input=await send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:'#file'});
      const start=performance.now();
      await send('DOM.setFileInputFiles',{nodeId:input.nodeId,files:[file]});
      await wait('tri>0 && !worker',120000);
      const opened=performance.now();
      await ev("if(document.body.classList.contains('simple-mode'))$('expertToggle').click();document.getElementById('repairOpen').click();document.getElementById('surfaceAnalyze').click()");
      await wait("document.getElementById('surfaceStatus').textContent.includes('Analyse abgeschlossen')",120000);
      const summary=await ev(`(()=>({faces:tri,groups:partInfo.size,palette:lastPalette.length,
        report:document.getElementById('surfaceReport').textContent,marked:meshes.some(m=>!!PaintEditor.surfaceMesh(m))}))()`);
      assert(summary.marked&&summary.report.includes('Dreiecke'));
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({browser:(await send('Browser.getVersion')).product,loadMs:Math.round(opened-start),analysisMs:Math.round(performance.now()-opened),...summary},null,2));
      return;
    }
    await ev(`(()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(fixture())}],'Krater.obj'));document.getElementById('stage').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));})()`);
    await wait('tri===2048');
    await ev("if(document.body.classList.contains('simple-mode'))$('expertToggle').click();document.getElementById('repairOpen').click();document.querySelector('[data-view=top]').click();document.getElementById('ortho').click();");
    await ev("document.getElementById('surfaceAnalyze').click();document.getElementById('surfaceCancel').click();");
    await wait("!document.getElementById('surfaceAnalyze').disabled");
    await ev("document.getElementById('surfaceAnalyze').click()");
    await wait("document.getElementById('surfaceStatus').textContent.includes('Analyse abgeschlossen')");
    assert(await ev("document.getElementById('surfaceReport').textContent.includes('Vertiefung')"));
    async function selectPatch(){
      await ev("document.getElementById('surfaceMode').value='lasso';document.getElementById('surfaceSelect').click()");
      await wait("!document.getElementById('surfaceSelect').disabled");
      // Project a known patch perimeter through the actual viewer camera. GPU IDs
      // are collected by the application's pointer and visibility code.
      const corners=await ev(`(()=>{dirty=true;render();const m=lastMVP,b=canvas.getBoundingClientRect();return [[8,8],[24,8],[24,24],[8,24],[8,8]].map(([x,y])=>{const p=[(x-center[0])/radius,(y-center[1])/radius,-center[2]/radius,1];const row=j=>m[j]*p[0]+m[4+j]*p[1]+m[8+j]*p[2]+m[12+j];return {x:b.left+(1+row(0)/row(3))*b.width/2,y:b.top+(1-row(1)/row(3))*b.height/2};});})()`);
      await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,...corners[0]});
      for(const p of corners.slice(1))await send('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,...p});
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...corners.at(-1)});
      await wait("!document.getElementById('surfacePreview').disabled");
    }
    await selectPatch();
    const selection=await ev("document.getElementById('surfaceCount').textContent");
    await ev("document.getElementById('surfacePreview').click()");
    await wait("!document.getElementById('surfaceApply').disabled");
    const preview=await ev("document.getElementById('surfaceStatus').textContent");
    const mvp=await ev('Array.from(lastMVP)');
    assert(await ev("meshes.some(m=>!!window.PaintEditor.surfaceMesh(m))"));
    await ev("document.getElementById('surfaceCompare').click()");
    assert(await ev("meshes.every(m=>!window.PaintEditor.surfaceMesh(m))"));
    await ev("document.getElementById('surfaceCompare').click()");
    assert.deepEqual(await ev('Array.from(lastMVP)'),mvp);
    // Simulate each save rejecting in turn. Both failures must leave the live
    // mesh and retryable proposal intact. All successful writes use real IDB.
    for(const stage of ['before','after']){
      await ev(`(()=>{const save=ProjectBackup2135.save;ProjectBackup2135.save=async function(meta,...rest){if(meta.name.includes('_lokal')===${stage==='after'}){ProjectBackup2135.save=save;throw Error('Test-Sicherungsfehler ${stage}');}return save.call(this,meta,...rest);};document.getElementById('surfaceApply').click();})()`);
      await wait("document.getElementById('surfaceStatus').textContent.includes('Test-Sicherungsfehler') && !document.getElementById('surfaceApply').disabled");
      assert(await ev("tri===2048 && document.getElementById('name').textContent==='Krater.obj' && document.getElementById('repairUndo').disabled"));
      assert.deepEqual(await ev('Array.from(lastMVP)'),mvp);
    }
    await ev("document.getElementById('surfaceApply').click()");
    await wait("!document.getElementById('repairUndo').disabled",15000);
    const measure=await ev(`(async()=>{const rows=await ProjectBackup2135.list();const meta=rows.find(m=>m.name.includes('_lokal'));if(!meta)throw Error('Kein Nachher-Stand');const before=rows.find(m=>m.id!==meta.id);const a=await ProjectBackup2135.load(before.id),b=await ProjectBackup2135.load(meta.id);let minA=0,minB=0,changed=0,outside=0,colorDiff=0;for(let j=0;j<a.chunks.length;j++){const u=a.chunks[j],v=b.chunks[j];for(let i=0;i<u.p.length;i+=3){minA=Math.min(minA,u.p[i+2]);minB=Math.min(minB,v.p[i+2]);if(u.p[i+2]!==v.p[i+2]){changed++;if(u.p[i]<8||u.p[i]>24||u.p[i+1]<8||u.p[i+1]>24)outside++;}for(let k=0;k<3;k++)if(u.c[i+k]!==v.c[i+k]||u.original[i+k]!==v.original[i+k])colorDiff++;}}return {records:rows.length,minA,minB,changed,outside,colorDiff,faceCount:meta.triangles};})()`);
    assert(measure.records>=2&&measure.changed&&measure.minB>measure.minA+.15);
    assert.equal(measure.colorDiff,0);assert.equal(measure.outside,0);assert.equal(measure.faceCount,2048);
    await ev("document.getElementById('repairUndo').click()");
    await wait("document.getElementById('repairStatus').textContent.includes('Vorher-Stand wiederhergestellt')");
    assert(dialog?.includes('Vorher-Stand'));
    const restored=await ev(`(()=>{let min=Infinity;for(const m of meshes){const p=new Float32Array(m.n*3);gl.bindBuffer(gl.ARRAY_BUFFER,m.p);gl.getBufferSubData(gl.ARRAY_BUFFER,0,p);for(let i=2;i<p.length;i+=3)min=Math.min(p[i],min);}return min;})()`);
    assert.equal(restored,measure.minA);
    // A real topology replacement must drop the old face selection and restore
    // both render and export geometry under the ordinary project controls.
    await ev("document.getElementById('surfaceTool').value='reconstruct'");
    await selectPatch();
    await ev("document.getElementById('surfacePreview').click()");
    await wait("!document.getElementById('surfaceApply').disabled");
    await ev("document.getElementById('surfaceApply').click()");
    await wait("tri>2048 && !document.getElementById('repairUndo').disabled");
    const reconstructed=await ev('tri');
    assert(await ev("document.getElementById('surfaceCount').textContent.startsWith('0 ') && document.getElementById('surfaceApply').disabled"));
    // Select a real rendered face on the reindexed geometry. Check the GPU
    // bytes across paint, Undo and Redo before restoring the preceding mesh.
    await ev("document.getElementById('paintMode').value='face';document.getElementById('paintMode').onchange();document.getElementById('paintColor').value='#4d22ef';");
    const colorPoint=await ev("(()=>{const r=canvas.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5};})()");
    for(const type of ['mousePressed','mouseReleased'])await send('Input.dispatchMouseEvent',{type,...colorPoint,button:'left',clickCount:1});
    await wait("!document.getElementById('paintUndo').disabled");
    const colored=`(()=>{let faces=0;for(const m of meshes){const c=new Uint8Array(m.n*3);gl.bindBuffer(gl.ARRAY_BUFFER,m.c);gl.getBufferSubData(gl.ARRAY_BUFFER,0,c);for(let i=0;i<c.length;i+=9)if(PaintCore.sameFlat(c,i,0x4d22ef))faces++;}return faces;})()`;
    assert.equal(await ev(colored),1);
    await ev("document.getElementById('paintUndo').click()");assert.equal(await ev(colored),0);
    await ev("document.getElementById('paintRedo').click()");assert.equal(await ev(colored),1);
    await wait("!document.getElementById('repairUndo').disabled");
    await ev("document.getElementById('repairUndo').click()");
    await wait("tri===2048 && document.getElementById('repairUndo').disabled");
    // Transfer a real MeshSplitter candidate through the paint panel. No color
    // transaction is performed when only the original Face-IDs are requested.
    await ev("if(document.getElementById('simpleSmart').disabled)document.getElementById('paint3').click();document.getElementById('simpleSmart').click()");
    const target=await ev("(()=>{const r=canvas.getBoundingClientRect();return {x:r.left+r.width*.53,y:r.top+r.height*.54};})()");
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',...target});
    await wait("!document.getElementById('smartSurface').disabled && !document.getElementById('smartSurface').hidden",20000);
    await ev("document.getElementById('smartSurface').click()");
    await wait("document.getElementById('surfaceStatus').textContent.includes('geometrischen Formauswahl')");
    assert(await ev("!document.getElementById('surfaceCount').textContent.startsWith('0 ') && !document.getElementById('surfacePreview').disabled"));
    await ev("document.getElementById('surfaceClear').click()");
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
    const taps=async(mode,subtract)=>{
      await ev("document.getElementById('surfaceMode').value="+JSON.stringify(mode));
      if(await ev("document.getElementById('surfaceSelect').getAttribute('aria-pressed')!=='true'"))await ev("document.getElementById('surfaceSelect').click()");
      if((await ev("document.getElementById('surfaceSubtract').getAttribute('aria-pressed')==='true'"))!==subtract)await ev("document.getElementById('surfaceSubtract').click()");
      const pt=await ev("(()=>{const r=canvas.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5};})()");
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await wait("document.getElementById('surfaceStatus').textContent.includes('Dreiecke getroffen') && !document.getElementById('surfaceSelect').disabled");
      return await ev("parseInt(document.getElementById('surfaceCount').textContent.replaceAll('.',''))");
    };
    const brushCount=await taps('brush',false);
    assert(brushCount>3);
    const restCount=await taps('detail',true);
    assert(restCount>=0 && restCount<brushCount);
    await ev("document.getElementById('surfaceClear').click()");
    const layout=await ev(`(()=>{const dock=document.querySelector('#toolDock .dockScroll'),panel=document.getElementById('surfaceControls');return {viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,available:dock.clientHeight,content:dock.scrollHeight,panelScroll:panel.scrollWidth,panelWidth:panel.clientWidth};})()`);
    assert(layout.scrollWidth<=layout.viewport&&layout.available>0&&layout.content>layout.available&&layout.panelScroll<=layout.panelWidth+2,JSON.stringify(layout));
    await ev("document.getElementById('clipAxis2').value='0';document.getElementById('clipAxis2').dispatchEvent(new Event('change'));");
    assert(await ev("clipAxis===0 && document.getElementById('surfaceSelect').disabled && document.getElementById('surfaceApply').disabled"));
    await ev("document.getElementById('clipReset').click()");
    assert(await ev("clipAxis===-1"));
    const imports=await ev(`(async()=>{
      async function drop(file,n){
        const dt=new DataTransfer();dt.items.add(file);
        document.getElementById('stage').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
        for(let i=0;i<200&&(tri!==n||worker);i++)await new Promise(r=>setTimeout(r,20));
        if(tri!==n)throw Error('Import '+file.name+' fehlgeschlagen');
      }
      const stl=new Uint8Array(134),s=new DataView(stl.buffer);s.setUint32(80,1,true);s.setFloat32(84+24,1,true);s.setFloat32(84+40,1,true);
      await drop(new File([stl],'Einzelteil.stl'),1);
      const positions=Float32Array.of(0,0,0,1,0,0,0,1,0);
      const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0,1]}],nodes:[{mesh:0},{mesh:0,translation:[2,0,0]}],
        meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],
        bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}]};
      const text=new TextEncoder().encode(JSON.stringify(doc)),pad=4*Math.ceil(text.length/4),glb=new Uint8Array(28+pad+36);
      glb.fill(32,20,20+pad);glb.set(text,20);const d=new DataView(glb.buffer);
      for(const [offset,v] of [[0,0x46546c67],[4,2],[8,glb.length],[12,pad],[16,0x4e4f534a],[20+pad,36],[24+pad,0x004e4942]])d.setUint32(offset,v,true);
      glb.set(new Uint8Array(positions.buffer),28+pad);
      await drop(new File([glb],'Zwei Teile.glb'),2);
      return {stlFaces:1,glbFaces:tri,glbGroups:partInfo.size};
    })()`);
    assert.deepEqual(imports,{stlFaces:1,glbFaces:2,glbGroups:2});
    // A real open slot, exactly 5 x 1 mm. Verify that neither an unknown unit
    // nor editing the range leaves a prior proposal available to commit.
    await ev(`(()=>{
      const points=[[0,0],[5,0],[5,1],[0,1],[-200,-10],[200,-10],[200,10],[-200,10]];
      const lines=points.map(([x,y])=>'v '+x+' '+y+' 0');
      for(let i=0;i<4;i++){const j=(i+1)%4;lines.push('f '+[i+5,j+5,j+1].join(' '),'f '+[i+5,j+1,i+1].join(' '));}
      const dt=new DataTransfer();dt.items.add(new File([lines.join('\\n')],'Spalt.obj'));
      $('stage').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
    })()`);
    await wait("tri===8 && !$('repairAnalyze').disabled");
    await ev("if(!document.body.classList.contains('simple-mode'))$('expertToggle').click();$('repairPanel').open=true;$('repairCrackOpen').click();$('repairCracks').click();$('repairCrackLimit').click()");
    assert(await ev("$('repairOptions').open && !$('repairCrackSettings').hidden && !$('repairCrackUnits').hidden"));
    await ev("$('repairAnalyze').click()");
    await wait("!$('repairAnalyze').disabled");
    assert(await ev("$('repairStatus').textContent.includes('Einheit der Datei') && $('repairPrepare').disabled"));
    await ev("$('repairCrackUnit').value='1';$('repairCrackUnit').dispatchEvent(new Event('change'));$('repairAnalyze').click()");
    await wait("!$('repairAnalyze').disabled");
    assert(await ev("$('repairDeveloperInfo').textContent.includes('Spalten: 1') && !$('repairPrepare').disabled"));
    await ev("$('repairCrackMax').previousElementSibling.click()");
    assert(await ev("$('repairShowMarks').disabled && $('repairPrepare').disabled"));
    await ev("$('repairAnalyze').click()");
    await wait("!$('repairAnalyze').disabled");
    assert(await ev("$('repairDeveloperInfo').textContent.includes('Spalten: 0') && $('repairPrepare').disabled"));
    await ev("$('repairCrackMax').nextElementSibling.click();$('repairAnalyze').click()");
    await wait("!$('repairAnalyze').disabled");
    assert(await ev("$('repairDeveloperInfo').textContent.includes('Spalten: 1') && !$('repairPrepare').disabled"));
    await ev("(async()=>{const saved=window.confirm;try{window.confirm=()=>true;$('repairPrepare').click();}finally{window.confirm=saved;}})()");
    await wait("tri===10 && !$('repairUndo').disabled");
    await ev("(()=>{const saved=window.confirm;try{window.confirm=()=>true;$('repairUndo').click();}finally{window.confirm=saved;}})()");
    await wait("tri===8 && !$('repairAnalyze').disabled");
    // localhost is a secure context; registration is otherwise automatic at
    // the production HTTPS address. Simulate a network outage and navigate to
    // both exact saved beta URLs through the installed service worker.
    await ev("navigator.serviceWorker.register('./sw.js');");
    await wait("!!navigator.serviceWorker.controller");
    const cacheAssets=await ev("(async()=>{const keys=await caches.keys();const urls=await (await caches.open(keys.find(k=>k.startsWith('universal-3d-viewer-')))).keys();return urls.length;})()");
    assert(cacheAssets>=10);
    await send('Network.enable');
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    for(const [page,label] of [['viewer-v2135-beta.html','V2.13.5 Beta'],['viewer-v214-beta.html','V2.14 Beta']]){
      await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/'+page});
      await wait("document.querySelector('header h1')?.textContent.includes("+JSON.stringify(label)+") && !!window.PaintEditor");
    }
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
    await send('Emulation.clearDeviceMetricsOverride');
    const tube=await tubeStripAcceptance();
    const mobileFeedback=await mobilePreviewFeedback();
    const whole=await wholeModel();
    assert.deepEqual(errors,[]);
    const version=await send('Browser.getVersion');
    console.log(JSON.stringify({browser:version.product,platform:process.platform,selection,preview,measure,restored,reconstructed,brushCount,restCount,imports,tube,mobileFeedback,whole,simulatedSaveFailures:2,cacheAssets,layout},null,2));
  }catch(e){
    if(ev)try{responseText=await ev("['status','surfaceStatus','surfaceCount','repairStatus'].map(id=>document.getElementById(id)?.textContent).join(' | ')");}catch{}
    throw Error(e.message+' '+responseText);
  }finally{
    socket?.close();chrome.kill();
    if(chrome.exitCode===null)await Promise.race([new Promise(r=>chrome.once('exit',r)),sleep(1500)]);
    server.close();await fs.rm(temp,{recursive:true,force:true,maxRetries:4,retryDelay:120});
    if(created)await fs.rmdir(scratch).catch(()=>{});
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
