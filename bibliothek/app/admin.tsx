import {useEffect,useRef,useState} from 'react';
import {Check,CloudUpload,Copy,FileBox,Link2,Trash2,X} from 'lucide-react';
import {admin,api,errorText,expired,modeNames,read,size,thumbnail,upload,url,verifier,type Model,type Prepared} from './client';

type Props={model?:Model;folders:string[];close:()=>void;update:(m?:Model)=>void};
export default function Administration({model,folders,close,update}:Props){
 const input=useRef<HTMLInputElement>(null),modal=useRef<HTMLDialogElement>(null);
 const active=useRef<AbortController|null>(null);
 const [title,name]=useState(model?.title||''),[folder,setFolder]=useState(model?.folder||'');
 const [prepared,preview]=useState<Prepared>(),[src,image]=useState(''),[mode,setMode]=useState(model?.access||'private');
 const [busy,wait]=useState(false),[error,fail]=useState(''),[msg,status]=useState('');
 const [drag,over]=useState(false),[confirm,ask]=useState(false),[copied,copy]=useState(false);
 const [date,setDate]=useState(model?.expiry?new Date(model.expiry-1-new Date(model.expiry-1).getTimezoneOffset()*60000).toISOString().slice(0,10):'');
 const [renew,rotate]=useState(false),[password,pass]=useState('');
 useEffect(()=>{const dialog=modal.current!;dialog.showModal();return ()=>{dialog.close();active.current?.abort();};},[]);
 useEffect(()=>()=>{if(src)URL.revokeObjectURL(src);},[src]);
 const link=model&&model.access!=='private'&&!expired(model)?location.origin+url(model):'';
 async function choose(file?:File){
  if(!file||busy)return;
  wait(true);fail('');status('Vorschau vorbereiten …');preview(undefined);image('');
  const c=active.current=new AbortController();
  try{
   const mesh=await read(file,true,c.signal,status);
   mesh.files.png=await thumbnail(mesh);
   if(c.signal.aborted)return;
   image(URL.createObjectURL(mesh.files.png));
   preview({files:mesh.files,dimensions:mesh.dimensions,triangles:mesh.triangles,warnings:mesh.warnings});
   name(file.name.replace(/\.[^.]+$/,'').slice(0,100));
  }catch(e){if(!c.signal.aborted)fail(errorText(e));}
  finally{wait(false);status('');}
 }
 async function save(){
  if(busy)return;wait(true);fail('');
  const c=active.current=new AbortController();
  try{
   if(!model){
    if(!prepared)return;
    status('Upload starten …');
    const r=await upload(prepared,title,folder,c.signal,status);
    update(r);
   }else if(confirm){
    await api(admin+'/'+model.id,'DELETE',{revision:model.revision});update();
   }else{
    const expiry=mode!=='private'&&date?new Date(date+'T00:00:00'):null;
    if(expiry)expiry.setDate(expiry.getDate()+1);
    const credentials=mode==='password'&&password?await verifier(password):{};
    const data={title,folder,access:mode,expiry:expiry?.getTime()||0,revision:model.revision,renew,...credentials};
    const r=await api<{model:Model}>(admin+'/'+model.id,'PATCH',data);
    update(r.model);
   }
  }catch(e){if(!c.signal.aborted)fail(errorText(e));}
  finally{wait(false);status('');}
 }
 return <dialog ref={modal} onCancel={e=>{e.preventDefault();close();}} aria-labelledby="modalHeading">
  <form onSubmit={e=>{e.preventDefault();save();}}>
  <header><h2 id="modalHeading">{confirm?'Modell löschen?':model?'Modell verwalten':'Modell hochladen'}</h2>
   <button type="button" className="square" onClick={close} aria-label="Schließen"><X/></button></header>
  {!confirm&&model?.access==='private'&&<p role="status" className="success">Privat gespeichert. Wähle den Zugriff, um das Modell zu teilen.</p>}
  {confirm?<p>„{title}“ und beide Downloads werden gelöscht. Alle Links zu diesem Modell werden ungültig.</p>:<>
   {!model&&<>
    <input type="file" ref={input} hidden tabIndex={-1} accept=".3mf,.stl,.obj,.glb" onChange={e=>{choose(e.target.files?.[0]);e.target.value='';}}/>
    <button type="button" className={'drop '+(drag?'over':'')} disabled={busy} onClick={()=>input.current?.click()}
     onDragOver={e=>{e.preventDefault();over(true);}} onDragLeave={()=>over(false)}
     onDrop={e=>{e.preventDefault();over(false);choose(e.dataTransfer.files[0]);}}>
     {prepared?<><img src={src} alt="Vorschau"/><span>Andere Datei wählen</span><small>{prepared.triangles.toLocaleString('de-DE')} Dreiecke · {size(prepared.files['3mf'].size+prepared.files.stl.size)} gesamt</small></>:
       <><FileBox size={34}/>Datei auswählen oder hier ablegen<small>3MF, STL, OBJ oder GLB</small></>}
    </button>
    <p className="hint">Vor dem Upload lokal prüfen. STL und OBJ werden in mm gelesen. Die neue 3MF enthält Geometrie und erkannte Farben, keine Druckprofile oder Texturen.</p>
    {prepared?.warnings.map((s,i)=><p key={i} className="warning">{s}</p>)}
   </>}
   {(model||prepared)&&<>
   <label>Name<input required value={title} onChange={e=>name(e.target.value)} maxLength={100}/></label>
   <label>Ordner<input list="folders" placeholder="Optional" value={folder} onChange={e=>setFolder(e.target.value)} maxLength={60}/></label>
   <datalist id="folders">{folders.map(x=><option key={x} value={x}/>)}</datalist>
   </>}
   {model&&<>
    <label>Zugriff<select value={mode} onChange={e=>setMode(e.target.value)}>{Object.entries(modeNames).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
    <p className="hint">{{private:'Nur du kannst das Modell öffnen.',link:'Wer den Link hat, kann das Modell ansehen und herunterladen.',public:'Das Modell erscheint in der öffentlichen Bibliothek.',password:'Besucher brauchen den Link und das Passwort.'}[mode]}</p>
    {mode==='password'&&<label>{model.access==='password'?'Neues Passwort (leer lassen zum Beibehalten)':'Passwort'}<input type="password" autoComplete="new-password" value={password} onChange={e=>pass(e.target.value)} minLength={8} required={model.access!=='password'} placeholder="Mindestens 8 Zeichen"/></label>}
    {mode!=='private'&&<label>Freigabe bis einschließlich (optional)<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>}
    {link&&mode===model.access&&!password&&<>
     <label className="check"><input type="checkbox" checked={renew} onChange={e=>rotate(e.target.checked)}/>Bisherigen Link ersetzen</label>
     {!renew&&<><label>Aktiver Freigabelink<input readOnly onFocus={e=>e.target.select()} value={link}/></label>
      <button type="button" className="copy" onClick={async()=>{try{await navigator.clipboard.writeText(link);copy(true);}catch{fail('Bitte den Link im Feld kopieren.');}}}>{copied?<Check/>:<Copy/>}{copied?'Link kopiert':'Link kopieren'}</button></>}
    </>}
    {link&&(mode!==model.access||password||renew)&&<p className="warning">Beim Speichern wird der bisherige Link ungültig.</p>}
    {expired(model)&&mode!=='private'&&<p className="warning">Abgelaufen. Für einen neuen Link das Datum ändern oder entfernen.</p>}
   </>}
  </>}
  {busy&&msg&&<p role="status">{msg}</p>}
  {error&&<p role="alert">{error}</p>}
  <footer>
   {model&&!confirm?<button type="button" disabled={busy} className="danger" onClick={()=>ask(true)}><Trash2/>Löschen</button>:
    <button type="button" onClick={()=>confirm?ask(false):close()}>Abbrechen</button>}
   <button className={confirm?'delete':'primary'} type="submit" disabled={busy||(!confirm&&(!title.trim()||(!model&&!prepared)))}>
    {confirm?'Endgültig löschen':model?<><Link2/>{busy?'Speichern …':'Speichern'}</>:<><CloudUpload/>Privat hochladen</>}
   </button>
  </footer></form>
 </dialog>;
}
