/* V2.9.4: surface-anchored section plane, normalized model coordinates. */
(function(root){
'use strict';
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,k)=>a.map(x=>x*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function unit(v){let l=Math.hypot(...v);if(!Number.isFinite(l)||l<1e-12)throw Error('Keine eindeutige Flächennormale.');return mul(v,1/l);}
function orient(n,eye){n=unit(n);return dot(n,eye)<0?mul(n,-1):n;}
function localNormal(g,seed,G,angle=25){let f=G.face(g,seed);if(!f.area)throw Error('Fläche ohne Flächeninhalt. Andere Stelle wählen.');let n=unit(f.n),sum=mul(n,f.area),seen=new Set([seed]),front=[seed],cos=Math.cos(angle*Math.PI/180);
 for(let ring=0;ring<2;ring++){let next=[];for(let t of front){for(let j=0;j<3;j++){let v=g.idx[t*3+j],w=g.idx[t*3+(j+1)%3],other=-1,found=0;for(let k=g.offsets[v];k<g.offsets[v+1];k++){let u=g.inc[k];if(u===t)continue;let i=u*3;if(g.idx[i]!==w&&g.idx[i+1]!==w&&g.idx[i+2]!==w)continue;if(++found>1)break;other=u;}if(found!==1||seen.has(other))continue;seen.add(other);let a=G.face(g,other);if(a.area&&dot(a.n,n)>=cos){sum=add(sum,mul(a.n,a.area));next.push(other);}}}front=next;}
 return unit(sum);}
function make(anchor,normal,half){if(!anchor.every(Number.isFinite)||!half.every(v=>Number.isFinite(v)&&v>=0))throw Error('Ungültige Schnittposition.');let n=unit(normal),base=dot(n,anchor),extent=dot(n.map(Math.abs),half),pad=Math.max(1e-5,extent*.001);return {anchor:anchor.slice(),n,base,min:-extent-base-pad,max:extent-base+pad,offset:0};}
function at(p,d){return add(p.anchor,mul(p.n,d));}
function ratio(p,d){return (d-p.min)/(p.max-p.min);}
function offset(p,r){return p.min+Math.max(0,Math.min(1,r))*(p.max-p.min);}
function polygon(p,d,half){let n=p.n,u=unit(cross(n,Math.abs(n[2])<.9?[0,0,1]:[0,1,0])),v=cross(n,u),c=at(p,d),ext=axis=>{let e=0;for(let i=0;i<3;i++)e+=Math.abs(axis[i])*(half[i]+Math.abs(c[i]));return Math.max(.02,e)*1.03;},a=ext(u),b=ext(v);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>add(c,add(mul(u,x*a),mul(v,y*b))));}
function screenAxis(p,m,w,h,CD){let a=CD.project(m,at(p,p.min),w,h),b=CD.project(m,at(p,p.max),w,h);if(!a||!b)return null;let dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);return len>=55?{a,b,dx,dy,len}:null;}
function signed(p,x,d){return dot(p.n,x)-p.base-d;}
root.SurfaceSection={dot,unit,orient,localNormal,make,at,ratio,offset,polygon,screenAxis,signed};
})(globalThis);
