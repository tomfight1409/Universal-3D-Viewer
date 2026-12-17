'use client';
import {useEffect,useState} from 'react';
import {Box,CloudUpload,Folder,LogIn,LogOut,Search,Settings2,Trash2,UserRound} from 'lucide-react';
import {admin,api,endpoint,errorText,expired,manage,modeNames,url,type Model} from './client';
import Viewer from './viewer';
import Administration from './admin';

export default function Library({login,logout,settings,leave}:{login:string;logout:string;settings:React.ReactNode;leave:()=>void}){
 const [route,go]=useState(''),[rows,list]=useState<Model[]>([]),[loading,load]=useState(true);
 const [problem,fail]=useState(''),[code,setCode]=useState(0),[filter,search]=useState(''),[folder,select]=useState('');
 const [dialog,open]=useState<Model|true>(),[version,refresh]=useState(0),[note,notify]=useState('');
 useEffect(()=>{
   function navigate(){
     const hash=location.hash;
     go(hash.startsWith('#modell/')?'view:'+(/^[a-f0-9]{48}$/.test(hash.slice(8))?hash.slice(8):'invalid'):hash==='#beispiel'?'demo':new URLSearchParams(location.search).has('verwaltung')?'admin':'home');
     open(undefined);search('');select('');notify('');window.scrollTo(0,0);
   }
   navigate();window.addEventListener('hashchange',navigate);
   return ()=>window.removeEventListener('hashchange',navigate);
 },[]);
 const owner=route==='admin';
 useEffect(()=>{
  if(route!=='home'&&!owner)return;
  const abort=new AbortController();
  load(true);list([]);setCode(0);fail('');
  api<{rows:Model[]}>(owner?admin:'/api/gallery','GET',undefined,abort.signal)
    .then(({rows})=>{if(!abort.signal.aborted)list(rows);})
    .catch(e=>{if(!abort.signal.aborted){fail(errorText(e));setCode(e.status);}})
    .finally(()=>{if(!abort.signal.aborted)load(false);});
  return ()=>abort.abort();
 },[owner,version,route]);
 const folders=Array.from(new Set(rows.map(r=>r.folder).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'de'));
 const visible=rows.filter(m=>(!folder||m.folder===folder)&&m.title.toLowerCase().includes(filter.trim().toLowerCase()));
 const single=route.startsWith('view:')||route==='demo';
 const sample=!!settings&&route==='home'&&!loading&&!problem&&!rows.length;
 return <>
  <nav><div className="bar">
    <a className="logo" href="/"><img src="/favicon.svg" alt="" width="39" height="39"/>Universal 3D Viewer</a>
    {owner?<div className="actions"><a href="/" className="button">Galerie</a>{!problem&&!loading&&<a href={logout} target="_top" aria-label="Abmelden" title="Abmelden" className="square"><LogOut/></a>}</div>:
     <div className="actions">
       {single&&<a className="button" href="/">Bibliothek</a>}
       {settings?<a className="account" title="Zur Verwaltung" href={manage}><UserRound/>Verwaltung</a>:
       <button className="account" onClick={leave} aria-label="Abmelden"><LogOut/>{!single&&'Abmelden'}</button>}
     </div>}
   </div></nav>
  <main>
   {single?<Viewer key={route} token={route.slice(5)}/>:problem?
    <section className="notice"><UserRound/><h1>{owner?'Meine Modelle':'Modellbibliothek'}</h1><p>{problem}</p>
     {code===401?<a target="_top" className="button primary" href={login}><LogIn/>Mit ChatGPT anmelden</a>:
      code===403?<a target="_top" className="button" href={logout}>Abmelden</a>:<button onClick={()=>refresh(v=>v+1)}>Erneut versuchen</button>}
    </section>:<>
    <div className="heading">
     <div><h1>{owner?'Meine Modelle':'Modellbibliothek'}</h1>
     {owner?<p>Hier verwaltest du deine Dateien und Freigaben.</p>:sample?<p>Noch keine Modelle in der Bibliothek. Hier siehst du ein Beispiel.</p>:null}</div>
     {owner&&!loading&&<button className="primary" onClick={()=>{notify('');open(true);}}><CloudUpload/>Modell hochladen</button>}
    </div>
    {owner&&settings}
    {!owner&&settings&&<p className="ownerNote">Eigentümeransicht · Gäste benötigen das gemeinsame Passwort.</p>}
    {note&&<p className="success" role="status">{note}</p>}
    {loading?<p role="status">Bibliothek wird geladen …</p>:
     sample?<Viewer token=""/>:
     rows.length===0&&!owner?<section className="notice"><Box/><h2>Noch keine Modelle freigegeben</h2></section>:rows.length===0?<section className="notice"><Box/><h2>Dein erstes Modell</h2><p>Wähle eine Datei aus. Du siehst zuerst eine Vorschau und entscheidest nach dem Upload, wer sie öffnen darf.</p></section>:<>
      <div className="filters">
       <label className="inline"><Search/><input type="search" value={filter} onChange={e=>search(e.target.value)} placeholder="Modelle suchen" aria-label="Modelle suchen"/></label>
       <label className="inline"><Folder/><select value={folder} aria-label="Ordner filtern" onChange={e=>select(e.target.value)}><option value="">Alle Ordner</option>{folders.map(s=><option key={s}>{s}</option>)}</select></label>
      </div>
      {!visible.length&&<p>Keine passenden Modelle gefunden.</p>}
      <div className="cards">{visible.map(m=><article key={m.token}>
       {m.state&&m.state!=='ready'?<div className="incomplete"><p>{m.title}</p>Unvollständiger Upload</div>:<>
        <a href={url(m)} target={owner?'_blank':undefined} rel="noreferrer">
         <div className="gridpaper thumb"><img loading="lazy" alt="" src={endpoint(m)+'/png'}/></div>
         <div className="cardText"><h2>{m.title}</h2><p>{m.folder||'3D-Modell'}</p></div>
        </a></>}
       {owner&&<div className="row"><small>{expired(m)?'Abgelaufen':modeNames[m.access]}</small>
        {m.state==='ready'?<button onClick={()=>{notify('');open(m);}}><Settings2/>Verwalten</button>:
         <button onClick={async()=>{if(!confirm('Unvollständigen Upload löschen?'))return;
          try{await api(admin+'/'+m.id,'DELETE',{revision:m.revision});refresh(v=>v+1);}catch(e){fail(errorText(e));}}}><Trash2/>Löschen</button>}</div>}
      </article>)}</div>
     </>}
   </>}
  </main>
  {owner&&dialog&&<Administration key={dialog===true?'upload':dialog.id+'-'+dialog.revision}
   model={dialog===true?undefined:dialog} folders={folders} close={()=>open(undefined)} update={m=>{
     notify(!m?'Modell gelöscht.':dialog===true?'Privat hochgeladen. Du kannst jetzt den Zugriff festlegen.':m.access==='private'?'Privat gespeichert.':'Freigabe gespeichert.');
     open(m&&(dialog===true||m.access!=='private')?m:undefined);select('');search('');refresh(v=>v+1);
   }}/>}
 </>;
}
