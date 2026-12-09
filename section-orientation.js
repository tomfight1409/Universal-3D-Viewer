/* V2.9.5: surface hover geometry and two-axis section orientation. */
(function(root){
'use strict';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v){let l=Math.hypot(...v);if(!Number.isFinite(l)||l<1e-12)throw Error('Keine eindeutige Richtung.');return mul(v,1/l);}
function frame(n){n=unit(n);let up=Math.abs(n[2])<.95?[0,0,1]:[0,1,0],right=unit(cross(up,n));return {n,right,up:cross(n,right)};}
function rotate(v,axis,degrees){let a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return add(add(mul(v,c),mul(cross(axis,v),s)),mul(axis,dot(axis,v)*(1-c)));}
function normal(base,yaw,tilt){let f=frame(base),n=rotate(f.n,f.up,yaw),right=rotate(f.right,f.up,yaw);return unit(rotate(n,right,tilt));}
function triangle(p,m,w,h,x,y,CD){let a=p.slice(0,3),b=p.slice(3,6),c=p.slice(6,9),n=unit(cross(sub(b,a),sub(c,a))),q=[a,b,c].map(v=>CD.project(m,v,w,h));if(!q.every(Boolean))return {n,anchor:mul(add(add(a,b),c),1/3)};let [u,v,z]=q,den=(v.y-z.y)*(u.x-z.x)+(z.x-v.x)*(u.y-z.y);if(Math.abs(den)<1e-10)return {n,anchor:mul(add(add(a,b),c),1/3)};let l=((v.y-z.y)*(x-z.x)+(z.x-v.x)*(y-z.y))/den,k=((z.y-u.y)*(x-z.x)+(u.x-z.x)*(y-z.y))/den,weights=[l,k,1-l-k].map((v,i)=>Math.max(0,Math.min(1,v))/q[i].w),sum=weights.reduce((a,b)=>a+b,0);return {n,anchor:a.map((v,i)=>(weights[0]*v+weights[1]*b[i]+weights[2]*c[i])/sum)};}
function hiddenDirection(n,flip){return mul(n,flip?-1:1);}
function hidden(p,n,value,flip){let d=dot(p,n)-value;return flip?d<0:d>0;}
root.SectionOrientation={frame,rotate,normal,triangle,hiddenDirection,hidden};
})(globalThis);
