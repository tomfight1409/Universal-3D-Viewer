/* V2.8: screen-space stroke sampling and connected visible-face selection. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
function resample(points,step,limit=1800){if(!points.length)return [];let out=[points[0]],prev=points[0],carry=0;for(let i=1;i<points.length;i++){let p=points[i],dx=p[0]-prev[0],dy=p[1]-prev[1],d=Math.hypot(dx,dy);if(!d)continue;let at=step-carry;while(at<=d){out.push([prev[0]+dx*at/d,prev[1]+dy*at/d]);if(out.length>limit)throw Error('Pinselstrich zu lang. Bitte in kürzeren Strichen arbeiten.');at+=step;}carry=d-(at-step);prev=p;}let end=points[points.length-1];if(Math.hypot(end[0]-out[out.length-1][0],end[1]-out[out.length-1][1])>.1)out.push(end);return out;}
function idAt(data,w,h,x,y){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=w||y>=h)return -1;let i=(y*w+x)*4;return data[i]*65536+data[i+1]*256+data[i+2]-1;}
function disk(data,w,h,x,y,r){let out=new Set(),r2=r*r;for(let j=Math.max(0,Math.floor(y-r));j<Math.min(h,Math.ceil(y+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<Math.min(w,Math.ceil(x+r));i++){if((i+.5-x)**2+(j+.5-y)**2>r2)continue;let id=idAt(data,w,h,i,j);if(id>=0)out.add(id);}return out;}
function connected(seed,allowed,nb,blocked=()=>false){let result=new Set();if(!allowed.has(seed)||blocked(seed))return result;let q=[seed];result.add(seed);for(let i=0;i<q.length;i++){let t=q[i];for(let j=0;j<3;j++){let u=nb[t*3+j];if(u>=0&&allowed.has(u)&&!result.has(u)&&!blocked(u)){result.add(u);q.push(u);}}}return result;}
async function collect(data,w,h,points,r,lookup,graph,block,color,opts={},progress=()=>{},yieldFn=pause){
 if(!Number.isFinite(r)||r<=0||r>300)throw Error('Ungültiger Pinselradius.');let samples=resample(points,Math.max(1,r*.35)),result=new Map(),cache=new Map(),ops=0,total=0;
 for(let si=0;si<samples.length;si++){let [x,y]=samples[si],seed=lookup(idAt(data,w,h,x,y));if(!seed||block(seed.g,seed.t))continue;let group=seed.g,base=color(group,seed.t),allowed=new Set();for(let id of disk(data,w,h,x,y,r)){let h=lookup(id);if(h&&h.g===group&&(!opts.same||color(group,h.t)===base)&&!block(group,h.t))allowed.add(h.t);}allowed.add(seed.t);
 if(!cache.has(group))cache.set(group,await graph(group));let found=connected(seed.t,allowed,cache.get(group),t=>block(group,t));let dest=result.get(group);if(!dest){dest=new Set();result.set(group,dest);}for(let t of found){if(!dest.has(t)){dest.add(t);total++;}}ops+=Math.ceil(Math.PI*r*r);if(total>350000||ops>25000000)throw Error('Pinselstrich zu groß. Kürzeren Strich oder kleineren Radius wählen.');if(si%12===0){progress(si/samples.length);await yieldFn();}}
 return result;
}
root.StrokeBrush={resample,idAt,disk,connected,collect};
})(globalThis);
