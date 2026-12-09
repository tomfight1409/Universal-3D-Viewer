/* V2.9.6: conservative whole-triangle section guard and gesture ownership. */
(function(root){
'use strict';
function insideTriangle(p,i,center,radius,axis,n,value,flip){
 if(axis<0)return true;if(!(radius>0)||!Number.isFinite(value)||!p||i<0||i*9+8>=p.length)return false;
 for(let j=i*9;j<i*9+9;j+=3){let d=axis===3?((p[j]-center[0])*n[0]+(p[j+1]-center[1])*n[1]+(p[j+2]-center[2])*n[2])/radius-value:(p[j+axis]-center[axis])/radius-value;if(!Number.isFinite(d)||(flip?d<0:d>0))return false;}return true;
}
function canPaintGesture({active,mode,button,shift,busy,navigating},hit){return !!active&&mode==='draw'&&button===0&&!shift&&!busy&&!navigating&&!!hit();}
root.EditVisibility={insideTriangle,canPaintGesture};
})(globalThis);
