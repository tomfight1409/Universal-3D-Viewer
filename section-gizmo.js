/* V2.9.7: fixed-size section angle grips and independent drag coordinates. */
(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function layout(x,y,w,h){if(![x,y,w,h].every(Number.isFinite)||w<160||h<125)return null;
 // Keep the 44px touch targets away from the translation grip and stage edges.
 let side=x<=w/2?1:-1,cx=clamp(x+side*64,28,w-28),cy=clamp(y-26,25,h-77);return {yaw:{x:cx,y:cy},tilt:{x:cx,y:cy+52}};
}
function angle(kind,start,dx,dy,fine=false){let v=start+(kind==='yaw'?dx:-dy)*(fine?.12:.65),limit=kind==='yaw'?180:90;return Math.round(clamp(v,-limit,limit)*10)/10;}
function parseDecimal(value){let s=String(value).trim();if(!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s))return NaN;return Number(s.replace(',','.'));}
root.SectionGizmo={layout,angle,parseDecimal};
})(globalThis);
