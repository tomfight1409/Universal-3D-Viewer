/* Millimetre ranges for the separate V2.14 beta. */
(function(root){
'use strict';
const label=n=>(n/100).toFixed(2).replace('.',',')+' mm';
function mount(prefix,change=()=>{}){
 const el=id=>document.getElementById(prefix+id);
 const min=el('Min'),max=el('Max'),unit=el('Unit'),toggle=el('Limit');
 let epoch,mmPerUnit,locked=false;
 function draw(){
  el('Settings').hidden=!toggle.checked;
  el('Units').hidden=mmPerUnit!=null;
  toggle.disabled=unit.disabled=locked;
  for(const field of [min,max]){
   const n=field.valueAsNumber,text=label(n);
   field.disabled=locked;
   field.previousElementSibling.disabled=locked||n===0;
   field.nextElementSibling.disabled=locked||n===100;
   if(field.getAttribute('aria-valuetext')===text)continue;
   field.setAttribute('aria-valuetext',text);
   document.getElementById(field.id+'Value').value=text;
  }
 }
 function update(){draw();change();}
 for(const field of [min,max]){
  field.oninput=()=>{
   if(min.valueAsNumber>max.valueAsNumber)(field===min?max:min).value=field.value;
   update();
  };
  field.previousElementSibling.onclick=()=>{field.stepDown();field.oninput();};
  field.nextElementSibling.onclick=()=>{field.stepUp();field.oninput();};
 }
 toggle.onchange=unit.onchange=update;
 return {
  refresh(model,factor,disabled){
   if(epoch!==model){epoch=model;unit.value='';}
   mmPerUnit=factor;locked=disabled;draw();
  },
  read(name){
   if(!toggle.checked)return null;
   const factor=mmPerUnit??Number(unit.value);
   if(!(factor>0&&Number.isFinite(factor)))throw Error('Für die '+name+' bitte die Einheit der Datei wählen.');
   return {min:min.valueAsNumber,max:max.valueAsNumber,mmPerUnit:factor};
  }
 };
}
// Reserve the complete search domain before polygon classification. Narrowing
// a range must never turn an excluded crack into an ordinary polygon patch.
function crackLimit(span,range){
 if(!Number.isFinite(range.mmPerUnit)||range.mmPerUnit<=0||!Number.isInteger(range.min)||
   !Number.isInteger(range.max)||range.min<0||range.max>100||range.min>range.max)
  throw Error('Ungültiger Bereich für die Rissbreite.');
 return {width:1/range.mmPerUnit,length:Math.min(.02*span,6/range.mmPerUnit)};
}
function filterCracks(plan,range){
 plan.cracks=plan.cracks.filter(c=>{
  const mm=c.width*range.mmPerUnit;
  return mm>0&&mm>=range.min/100&&mm<=range.max/100;
 });
}
// Do not bridge another sheet or object with an enlarged crack proposal.
// Bounding boxes deliberately err on the side of skipping a repair.
async function guardCracks(items,pause){
 let budget=12000000,skipped=0;
 const boxes=[];
 for(const {top,plan} of items){
  const keep=[];
  for(const crack of plan.cracks){
   const rim=new Set(crack.vertices),lo=[],hi=[];
   for(let k=0;k<3;k++){
    const coords=crack.vertices.map(v=>top.xyz[3*v+k]);
    lo.push(Math.min(...coords));hi.push(Math.max(...coords));
   }
   let clear=!boxes.some(box=>lo.every((x,k)=>x<=box.hi[k]&&hi[k]>=box.lo[k]));
   if(clear)outer:for(const {top:other} of items){
    const {idx,xyz}=other;
    for(let i=0;i<idx.length;i+=3){
     if(--budget<0){clear=false;break outer;}
     if((budget&65535)===0)await pause();
     if(other===top&&(rim.has(idx[i])||rim.has(idx[i+1])||rim.has(idx[i+2])))continue;
     let axis=0;
     for(;axis<3;axis++){
      const a=xyz[3*idx[i]+axis],b=xyz[3*idx[i+1]+axis],c=xyz[3*idx[i+2]+axis];
      if(Math.max(a,b,c)<lo[axis]||Math.min(a,b,c)>hi[axis])break;
     }
     if(axis===3){clear=false;break outer;}
    }
   }
   if(clear){keep.push(crack);boxes.push({lo,hi});}
   else skipped++;
  }
  plan.cracks=keep;
 }
 return skipped;
}
const api={label,mount,crackLimit,filterCracks,guardCracks};
root.RepairWidth214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
