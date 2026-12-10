/* Save first: geometry warnings are not export blockers. */
(function(root){
'use strict';
function choose(groups,bad,mode,repair){
 if(!bad)return {groups,repaired:0,warning:''};
 const keep=reason=>({groups,repaired:0,warning:(reason?reason+' ':'')+bad.toLocaleString('de-DE')+' flächenlose Dreiecke unverändert exportiert. Vor dem Drucken prüfen.'});
 if(mode!=='repair')return keep('');
 try{
  if(typeof repair!=='function')throw Error('Reparaturmodul fehlt');
  const fix=repair(groups);
  if(fix.removed!==bad||!fix.groups.length)throw Error('Fehleranzahl stimmt nicht überein');
  return {groups:fix.groups,repaired:fix.removed,warning:''};
 }catch(err){return keep('Optionale Exportreparatur nicht möglich ('+err.message+').');}
}
async function create(writer,groups,unit,opts,report,yieldFn){
 try{return {result:await writer.create(groups,unit,opts,report,yieldFn),warning:''};}
 catch(err){
  if(opts.mode!=='bambu'||!String(err.message).includes('Bambu-Modus benötigt'))throw err;
  return {result:await writer.create(groups,unit,{...opts,mode:'standard'},report,yieldFn),warning:'Bambu-Farbformat nicht möglich: als Standard-3MF mit allen Farben gesichert.'};
 }
}
root.ExportPolicy21110={choose,create};
})(globalThis);
