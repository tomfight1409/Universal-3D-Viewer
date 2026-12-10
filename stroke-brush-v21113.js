/* V2.9.8: screen-space stroke sampling and connected visible-face selection. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
function resample(points,step,limit=1800){if(!points.length)return [];let out=[points[0]],prev=points[0],carry=0;for(let i=1;i<points.length;i++){let p=points[i],dx=p[0]-prev[0],dy=p[1]-prev[1],d=Math.hypot(dx,dy);if(!d)continue;let at=step-carry;while(at<=d){out.push([prev[0]+dx*at/d,prev[1]+dy*at/d]);if(out.length>limit)throw Error('Pinselstrich zu lang. Bitte in kürzeren Strichen arbeiten.');at+=step;}carry=d-(at-step);prev=p;}let end=points[points.length-1];if(Math.hypot(end[0]-out[out.length-1][0],end[1]-out[out.length-1][1])>.1)out.push(end);return out;}
function idAt(data,w,h,x,y){x=Math.floor(x);y=Math.floor(y);if(x<0||y<0||x>=w||y>=h)return -1;let i=(y*w+x)*4;return data[i]*65536+data[i+1]*256+data[i+2]-1;}
function disk(data,w,h,x,y,r){let out=new Set(),r2=r*r;for(let j=Math.max(0,Math.floor(y-r));j<Math.min(h,Math.ceil(y+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<Math.min(w,Math.ceil(x+r));i++){if((i+.5-x)**2+(j+.5-y)**2>r2)continue;let id=idAt(data,w,h,i,j);if(id>=0)out.add(id);}return out;}
function connected(seed,allowed,nb,blocked=()=>false){let result=new Set();if(!allowed.has(seed)||blocked(seed))return result;let q=[seed];result.add(seed);for(let i=0;i<q.length;i++){let t=q[i];for(let j=0;j<3;j++){let u=nb[t*3+j];if(u>=0&&allowed.has(u)&&!result.has(u)&&!blocked(u)){result.add(u);q.push(u);}}}return result;}
async function collect(data,w,h,points,r,lookup,graph,block,color,opts={},progress=()=>{},yieldFn=pause){
 if(!Number.isFinite(r)||r<=0||r>300)throw Error('Ungültiger Pinselradius.');let samples=resample(points,Math.max(1,r*.35)),result=new Map(),cache=new Map(),pool=new Map(),ops=0,total=0,poolCount=0,coverageCount=0,poolOverflow=false,coverageOverflow=false;
 for(let si=0;si<samples.length;si++){ops+=Math.ceil(Math.PI*r*r)*2;if(ops>25000000)throw Error('Pinselstrich zu groß. Kürzeren Strich oder kleineren Radius wählen.');if(si%12===0){progress(si/samples.length);await yieldFn();}let [x,y]=samples[si],seed=lookup(idAt(data,w,h,x,y));if(!seed)continue;let group=seed.g,base=color(group,seed.t),allowed=new Set();for(let id of disk(data,w,h,x,y,r)){let h=lookup(id);if(!h||h.g!==group)continue;if(opts.coverage&&!coverageOverflow){let fp=opts.coverage.get(group);if(!fp){fp=new Set();opts.coverage.set(group,fp);}if(!fp.has(h.t)){fp.add(h.t);if(++coverageCount>350000){opts.coverage.clear();coverageOverflow=true;}}}if((!opts.same||color(group,h.t)===base)&&!block(group,h.t))allowed.add(h.t);}if(block(group,seed.t)){if(!allowed.size)continue;let best=Infinity,chosen=-1;for(let j=Math.max(0,Math.floor(y-r));j<Math.min(h,Math.ceil(y+r));j++)for(let i=Math.max(0,Math.floor(x-r));i<Math.min(w,Math.ceil(x+r));i++){let d=(i+.5-x)**2+(j+.5-y)**2;if(d>=best||d>r*r)continue;let hit=lookup(idAt(data,w,h,i,j));if(hit&&hit.g===group&&allowed.has(hit.t)){best=d;chosen=hit.t;}}if(chosen<0)continue;seed={g:group,t:chosen};}else allowed.add(seed.t);
 if(!poolOverflow){let p=pool.get(group);if(!p){p=new Set();pool.set(group,p);}for(const t of allowed)if(!p.has(t)){p.add(t);if(++poolCount>350000){pool.clear();poolOverflow=true;break;}}}
 if(!cache.has(group))cache.set(group,await graph(group));let found=connected(seed.t,allowed,cache.get(group),t=>block(group,t));let dest=result.get(group);if(!dest){dest=new Set();result.set(group,dest);}for(let t of found){if(!dest.has(t)){dest.add(t);total++;}}if(total>350000)throw Error('Pinselstrich zu groß. Kürzeren Strich oder kleineren Radius wählen.');}
 // Recover fragments disconnected within a single disk but connected through the complete stroke.
 if(!poolOverflow)for(const [g,dest] of result){let p=pool.get(g),nb=cache.get(g);if(!p||!nb)continue;let q=[...dest];for(let i=0;i<q.length;i++){for(let e=0;e<3;e++){let t=nb[q[i]*3+e];if(t<0||dest.has(t)||!p.has(t)||block(g,t))continue;dest.add(t);q.push(t);if(++total>350000)throw Error('Pinselstrich zu groß. Kürzeren Strich wählen.');}if(i&&i%32768===0)await yieldFn();}}
 return result;
}
function completeGaps(graph,selected,footprint,isTarget,blocked,limits={}){
 const {nb,area}=graph,maxFaces=limits.faces??64,maxTotal=limits.total??2048;
 if(!selected.size||!footprint?.size)return [];
 let baseArea=0;for(const t of footprint)baseArea+=area[t]||0;
 const maxArea=Math.min(baseArea*.04,limits.area??Infinity);
 if(!(maxArea>0))return [];
 const seen=new Set(),added=[];
 const target=t=>selected.has(t)||isTarget(t);
 for(const t of selected)for(let e=0;e<3;e++){
  let seed=nb[t*3+e];
  if(seed<0||target(seed)||seen.has(seed)||!footprint.has(seed)||blocked(seed))continue;
  const q=[seed],local=new Set(q);let sum=0,unsafe=false;
  for(let h=0;h<q.length&&!unsafe;h++){
   let u=q[h];sum+=area[u]||0;
   if(!footprint.has(u)||blocked(u)||!(area[u]>0)||sum>maxArea||q.length>maxFaces){unsafe=true;break;}
   for(let j=0;j<3;j++){
    let v=nb[3*u+j];
    if(v<0){unsafe=true;break;}
    if(target(v)||local.has(v))continue;
    if(seen.has(v)||!footprint.has(v)||blocked(v)){unsafe=true;break;}
    local.add(v);q.push(v);if(q.length>maxFaces){unsafe=true;break;}
   }
  }
  for(const u of q)seen.add(u);
  if(!unsafe){if(added.length+q.length>maxTotal)return [];added.push(...q);}
 }
 return added;
}
async function collectDetail(data,w,h,points,r,lookup,blocked,progress=()=>{},yieldFn=()=>Promise.resolve()){
 if(!Number.isFinite(r)||r<=0||r>300||!points.length||!points.every(p=>p.length===2&&p.every(Number.isFinite)))throw Error('Ungültiger Detailpinsel.');
 const result=new Map();let total=0,work=0,steps=0;
 const r2=r*r;
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),parts=Math.max(1,Math.ceil(length/Math.max(1,r)));
  if(steps+parts>3000)throw Error('Detailstrich zu lang. Kürzeren Strich wählen.');
  for(let k=0;k<parts;k++){
   const x0=a[0]+dx*k/parts,y0=a[1]+dy*k/parts,x1=a[0]+dx*(k+1)/parts,y1=a[1]+dy*(k+1)/parts,vx=x1-x0,vy=y1-y0,d=vx*vx+vy*vy;
   const xmin=Math.max(0,Math.floor(Math.min(x0,x1)-r)),xmax=Math.min(w,Math.ceil(Math.max(x0,x1)+r)),ymin=Math.max(0,Math.floor(Math.min(y0,y1)-r)),ymax=Math.min(h,Math.ceil(Math.max(y0,y1)+r));
   work+=Math.max(0,xmax-xmin)*Math.max(0,ymax-ymin);
   if(work>25000000)throw Error('Detailstrich zu groß. Kürzeren Strich wählen.');
   for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
    let px=x+.5-x0,py=y+.5-y0,t=d?Math.max(0,Math.min(1,(px*vx+py*vy)/d)):0;
    if((px-t*vx)**2+(py-t*vy)**2>r2)continue;
    const id=idAt(data,w,h,x,y);if(id<0)continue;
    const hit=lookup(id);if(!hit||blocked(hit.g,hit.t))continue;
    let dest=result.get(hit.g);if(!dest){dest=new Set();result.set(hit.g,dest);}
    if(!dest.has(hit.t)){dest.add(hit.t);if(++total>350000)throw Error('Detailstrich zu groß. Kürzeren Strich wählen.');}
   }
   if(++steps%16===0){progress(i/points.length);await yieldFn();}
  }
 }
 progress(1);return result;
}
root.StrokeBrush={resample,idAt,disk,connected,collect,completeGaps,collectDetail};
})(globalThis);
