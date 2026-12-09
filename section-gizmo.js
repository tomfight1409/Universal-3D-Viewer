/* V2.9.7: fixed-size section angle grips and independent drag coordinates. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function layout(x,y,w,h){if(![x,y,w,h].every(Number.isFinite)||w<150||h<125)return null;
 // Keep the 44px touch targets away from the translation grip and stage edges.
 let side=x+102<=w-8?1:-1,yy=y-64>=24?y-64:y+64;
 let cx=clamp(x+side*64,28,w-28),cy=clamp(yy,25,h-25);
 let a={x:cx,y:cy},b={x:cx,y:clamp(y+(yy<y?0:0),25,h-25)};
 if(Math.abs(b.y-a.y)<48)b.y=clamp(a.y+(a.y< h/2?52:-52),25,h-25);
 return {yaw:a,tilt:b};
}
function angle(kind,start,dx,dy,fine=false){let v=start+(kind==='yaw'?dx:-dy)*(fine?.12:.65),limit=kind==='yaw'?180:90;return Math.round(clamp(v,-limit,limit)*10)/10;}
function parseDecimal(value){let s=String(value).trim();if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s))return NaN;return Number(s.replace(',','.'));}
root.SectionGizmo={layout,angle,parseDecimal};
})(globalThis);
