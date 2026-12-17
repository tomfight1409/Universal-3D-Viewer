import {useEffect,useRef,useState} from 'react';
import {Rotate3D,Maximize2,Minimize2,Download,Minus,Plus,Scan,Box,Move3d,Layers} from 'lucide-react';
import {api,endpoint,errorText,read,size,type Model} from './client';
import {renderer} from './render';

export default function Viewer({token}:{token:string}){
 const canvas=useRef<HTMLCanvasElement>(null),stage=useRef<HTMLDivElement>(null);
 const view=useRef<ReturnType<typeof renderer>|null>(null);
 const [full,expand]=useState(false);
 const [item,setItem]=useState<Model>(),[demo,setDemo]=useState<Record<string,string>>({});
 const [error,fail]=useState('');
 const [status,setStatus]=useState('3D-Modell wird geladen …');
 useEffect(()=>{
  const ctrl=new AbortController(),{signal}=ctrl;
  const urls:Record<string,string>={};
  let dispose=()=>{};
  async function load(){
   setStatus('3D-Modell wird geladen …');fail('');
   let file=null;
   if(token){
    const row=await api<Model>('/api/model/'+token,'GET',undefined,signal);
    setItem(row);
    const f=await fetch(endpoint(row)+'/3mf',{signal,cache:'no-store'});
    if(!f.ok)throw Error('Das Modell ist nicht mehr verfügbar.');
    file=new File([await f.blob()],'Modell.3mf');
   }
   const mesh=await read(file,!token,signal,setStatus);
   if(signal.aborted)return;
   if(!token){
    for(const [k,v] of Object.entries(mesh.files))urls[k]=URL.createObjectURL(v);
    setDemo(urls);
    setItem({title:'Spiralvase',dimensions:mesh.dimensions,triangles:mesh.triangles,
      sizes:Object.fromEntries(Object.entries(mesh.files).map(([k,b])=>[k,b.size]))} as Model);
   }
   const control=renderer(canvas.current!,mesh);
   view.current=control;dispose=control.dispose;setStatus('');
  }
  load().catch(e=>{if(!signal.aborted){setStatus('');fail(errorText(e));}});
  return ()=>{ctrl.abort();dispose();Object.values(urls).forEach(s=>URL.revokeObjectURL(s));};
 },[token]);
 useEffect(()=>{
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')expand(false);};
  window.addEventListener('keydown',key);return ()=>window.removeEventListener('keydown',key);
 },[]);
 if(!item&&error)return <section className="notice"><Box/><h1>Modell nicht verfügbar</h1><p role="alert">{error}</p><a className="button" href="/">Zur Bibliothek</a></section>;
 return <section className="viewer">
   <div ref={stage} className={'stage gridpaper'+(full?' fullscreen':'')}>
    <canvas aria-label="3D-Modell drehen mit Ziehen oder Pfeiltasten, zoomen mit Plus und Minus" tabIndex={0} ref={canvas}/>
    <div className="tag"><Rotate3D size={17}/>3D-Ansicht</div>
    <button className="square fullscreenButton" aria-label={full?'Verkleinern':'Vollbild'} onClick={()=>expand(!full)}>{full?<Minimize2/>:<Maximize2/>}</button>
    {(status||error)&&<p className="overlay" role="status">{status||error}</p>}
    <div className="viewTools">
      <button className="square" aria-label="Verkleinern" onClick={()=>view.current?.magnify(.8)}><Minus/></button>
      <button className="square" aria-label="Vergrößern" onClick={()=>view.current?.magnify(1.25)}><Plus/></button>
      <button className="square" aria-label="Ansicht zurücksetzen" onClick={()=>view.current?.reset()}><Scan/></button>
    </div>
   </div>
   <aside>
    <span className="eyebrow">{!token?'Beispielmodell':item?.folder||'3D-Modell'}</span>
    <h1>{item?.title||'Modell laden …'}</h1>
    <p>{!token?'Dieses Beispiel entsteht direkt in deinem Browser. ':''}Zum Drehen ziehen. Mit zwei Fingern oder dem Mausrad zoomen.</p>
    {item&&<>
      <dl>
       <div><dt><Move3d/>Maße in mm</dt><dd>{item.dimensions.map(x=>x.toLocaleString('de-DE',{maximumFractionDigits:2})).join(' × ')}</dd></div>
       <div><dt><Layers/>Dreiecke</dt><dd>{item.triangles.toLocaleString('de-DE')}</dd></div>
      </dl>
      <h2>Herunterladen</h2>
      {['3mf','stl'].map(k=><a key={k} className={'button file '+(k==='3mf'?'primary':'')} download={item.title+'.'+k}
        href={token?endpoint(item)+'/'+k:demo[k]}><Download/>{k.toUpperCase()}<small>{size(item.sizes[k])}</small></a>)}
      <p className="hint">3MF enthält die Modellfarben. STL enthält die Geometrie in Millimetern.</p>
     </>}
   </aside>
 </section>;
}
