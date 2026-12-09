/* V2.9.3: projected axis drag for adjustable clipping. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function project(m,p,w,h){let v=[...p,1],q=[0,0,0,0];for(let j=0;j<4;j++)for(let k=0;k<4;k++)q[j]+=m[k*4+j]*v[k];if(q[3]<=1e-6||!q.every(Number.isFinite))return null;return {x:(q[0]/q[3]+1)*w/2,y:(1-q[1]/q[3])*h/2,w:q[3]};}
function fractionToScreen(t,a,b){return t*b.w/((1-t)*a.w+t*b.w);}
function screenToFraction(s,a,b){return s*a.w/((1-s)*b.w+s*a.w);}
function axis(m,axis,half,w,h){let a=[0,0,0],b=[0,0,0];a[axis]=-half;b[axis]=half;let p=project(m,a,w,h),q=project(m,b,w,h);if(!p||!q)return null;let dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy);if(len<55)return null;return {a:p,b:q,dx,dy,len};}
function drag(info,start,dx,dy,height){if(!info)return clamp(start-dy/Math.max(1,height-Math.min(70,height*.4)-40),0,1);let delta=(dx*info.dx+dy*info.dy)/(info.len*info.len);let s=clamp(fractionToScreen(start,info.a,info.b)+delta,0,1);return clamp(screenToFraction(s,info.a,info.b),0,1);}
function plane(m,axis,value,half,w,h){let a=(axis+1)%3,b=(axis+2)%3;return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{let p=[0,0,0];p[axis]=value;p[a]=half[a]*u;p[b]=half[b]*v;return project(m,p,w,h);});}
root.ClipDrag={project,axis,drag,plane,fractionToScreen,screenToFraction};
})(globalThis);
