'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,LockKeyhole,LogIn,ShieldCheck,UserRound} from 'lucide-react';
import {api,errorText,manage,verifier} from './client';
import Library from './library';

type Owner={role:'owner';generation:string;enabled:boolean};
type State=Owner|{role:'guest';expires:number}|{role:'locked';salt:string};
const endpoint='/api/access';

export function PasswordSettings({owner,changed}:{owner:Owner;changed:(v:Owner)=>void}){
 const [edit,toggle]=useState(!owner.enabled),[busy,setBusy]=useState(false);
 const [message,setMessage]=useState(''),[error,fail]=useState('');
 async function save(form:HTMLFormElement|null){
  if(busy)return;
  fail('');setMessage('');
  if(!form&&!confirm('Alle Gäste abmelden und den Zugang sperren? Deine Modelle bleiben gespeichert.'))return;
  setBusy(true);
  try{
   let data:object={disable:true};
   if(form){
    const fields=new FormData(form),password=String(fields.get('password'));
    if(password.trim().length<10)throw Error('Bitte mindestens zehn Zeichen verwenden.');
    if(password!==fields.get('repeat'))throw Error('Die Passwörter stimmen nicht überein.');
    data=await verifier(password);
   }
   const next=await api<Owner>('/api/admin/access','PUT',{...data,generation:owner.generation});
   form?.reset();changed(next);toggle(!next.enabled);
   setMessage(next.enabled?'Passwort gespeichert. Gäste können sich jetzt damit anmelden.':'Gästezugang gesperrt.');
  }catch(e){fail(errorText(e));}finally{setBusy(false);}
 }
 return <section className="settings">
   <h2><ShieldCheck/>Gästepasswort</h2>
   <p>{owner.enabled?'Ein Passwort gilt für alle freigegebenen Modelle und Downloads.':'Der Gästezugang ist gesperrt. Lege ein gemeinsames Passwort für deine Besucher fest.'}</p>
   {message&&<p role="status" className="success">{message}</p>}
   {edit?<form onSubmit={e=>{e.preventDefault();save(e.currentTarget);}}>
     <label>Neues Passwort<input name="password" type="password" autoComplete="new-password" placeholder="Mindestens 10 Zeichen" minLength={10} maxLength={256} required/></label>
     <label>Passwort wiederholen<input name="repeat" type="password" autoComplete="new-password" minLength={10} maxLength={256} required/></label>
     {owner.enabled&&<p>Beim Speichern werden alle bisherigen Gäste abgemeldet.</p>}
     <div className="actions"><button className="primary" type="submit" disabled={busy}>Passwort speichern</button>
     {owner.enabled&&<button type="button" disabled={busy} onClick={()=>{fail('');toggle(false);}}>Abbrechen</button>}</div>
   </form>:<div className="actions">
     <button onClick={()=>{toggle(true);setMessage('');fail('');}}>Passwort ändern</button>
     <button className="danger" disabled={busy} onClick={()=>save(null)}>Zugang sperren</button>
   </div>}
   {error&&<p className="warning" role="alert">{error}</p>}
 </section>;
}

export default function Access({login,logout}:{login:string;logout:string}){
 const [state,update]=useState<State>(),[error,fail]=useState(''),[busy,wait]=useState(false);
 const [admin,managePage]=useState(false);
 const serial=useRef(0);
 async function check(afterLogin=false){
  const n=++serial.current;
  try{
    const next=await api<State>(endpoint);
    if(serial.current!==n)return;
    update(next);fail(afterLogin&&next.role==='locked'?'Sitzung konnte nicht gespeichert werden. Bitte Cookies zulassen.':'');
  }catch(e){if(serial.current===n){update(undefined);fail(errorText(e));}}
 }
 useEffect(()=>{
   managePage(new URLSearchParams(location.search).has('verwaltung'));
   check();
   const restore=(event:PageTransitionEvent)=>{if(event.persisted){update(undefined);check();}};
   const recheck=()=>{if(!document.hidden)check();};
   const lock=()=>{update(undefined);check();};
   window.addEventListener('pageshow',restore);
   window.addEventListener('library-locked',lock);
   document.addEventListener('visibilitychange',recheck);
   return ()=>{++serial.current;window.removeEventListener('pageshow',restore);window.removeEventListener('library-locked',lock);document.removeEventListener('visibilitychange',recheck);};
 },[]);
 useEffect(()=>{
   if(state?.role!=='guest')return;
   const timer=setTimeout(()=>check(),Math.max(5000,Math.min(60000,state.expires-Date.now()+500)));
   return ()=>clearTimeout(timer);
 },[state]);
 async function leave(){
   wait(true);fail('');++serial.current;
   try{await api(endpoint,'DELETE');location.replace('/');}
   catch(e){update(undefined);fail('Abmeldung fehlgeschlagen. '+errorText(e));wait(false);}
 }
 if(state&&(state.role==='owner'||(!admin&&state.role==='guest'))){
   return <Library login={login} logout={logout} settings={state.role==='owner'?<PasswordSettings owner={state} changed={update}/>:null} leave={leave}/>;
 }
 return <><nav><div className="bar">
    <a className="logo" href="/"><img src="/favicon.svg" alt="" width="39" height="39"/>Universal 3D Viewer</a>
    {admin?<a href="/" className="button">Bibliothek</a>:<a href={manage} className="account"><UserRound/>Verwaltung</a>}
   </div></nav>
   <main><section className="notice gate">
    <div className="lock"><LockKeyhole/></div>
    <h1>{admin?'Meine Modelle':'Private Modellbibliothek'}</h1>
    {!state?error?<button onClick={()=>check()}>Erneut versuchen</button>:<p role="status">Zugang wird geprüft …</p>:
     admin?<><p>Nur der Eigentümer kann Modelle hochladen und das gemeinsame Passwort festlegen.</p>
       <a target="_top" className="button primary" href={login}><LogIn/>Mit ChatGPT anmelden</a>
       <a href={logout} target="_top">Konto wechseln</a></>:
     state.role==='locked'&&state.salt?<form onSubmit={async e=>{
       e.preventDefault();const password=String(new FormData(e.currentTarget).get('password'));fail('');wait(true);
       try{await api(endpoint,'POST',await verifier(password,state.salt));await check(true);}
       catch(e){fail(errorText(e));}finally{wait(false);}
     }}>
       <p>Mit dem gemeinsamen Passwort kannst du Modelle ansehen und als 3MF oder STL herunterladen.</p>
       <label>Passwort<input type="password" name="password" required maxLength={256} autoComplete="current-password"/></label>
       <button className="primary" disabled={busy}>{busy?'Wird geprüft …':'Bibliothek öffnen'}<ArrowRight/></button>
     </form>:<p>Der Gästezugang ist zurzeit gesperrt.</p>}
    {error&&<p className="warning" role="alert">{error}</p>}
   </section></main></>;
}
