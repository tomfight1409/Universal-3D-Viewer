/* V2.3: intensive mesh color correction and bounded reference propagation. */
(function(root){
'use strict';
const NONE=0xffffffff,pause=()=>new Promise(r=>setTimeout(r,0));
function edge(g,t,e){let a=g.idx[3*t+e]*3,b=g.idx[3*t+(e+1)%3]*3,p=g.xyz;return Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);}
function center(g,t){let p=g.xyz,a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3;return [(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3];}
function expand(g,t,lo,hi){for(let j=0;j<3;j++){let v=g.idx[t*3+j]*3;for(let k=0;k<3;k++){let x=g.xyz[v+k];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x;}}}
function spanOf(g){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<g.xyz.length;i++){let k=i%3,x=g.xyz[i];if(x<lo[k])lo[k]=x;if(x>hi[k])hi[k]=x;}return Math.max(...hi.map((x,i)=>x-lo[i]));}
class Heap{constructor(){this.i=[];this.d=[];}push(id,d){let k=this.i.length;this.i.push(id);this.d.push(d);while(k){let p=(k-1)>>1;if(this.d[p]<=d)break;this.i[k]=this.i[p];this.d[k]=this.d[p];k=p;}this.i[k]=id;this.d[k]=d;}pop(){let id=this.i[0],d=this.d[0],v=this.i.pop(),w=this.d.pop(),n=this.i.length;if(n){let k=0;while(k*2+1<n){let j=k*2+1;if(j+1<n&&this.d[j+1]<this.d[j])j++;if(this.d[j]>=w)break;this.i[k]=this.i[j];this.d[k]=this.d[j];k=j;}this.i[k]=v;this.d[k]=w;}return [id,d];}get size(){return this.i.length;}}
async function analyze(g,labels,opts,C,A,report=()=>{},yieldFn=pause){
 const mode=opts.mode||'gentle',n=labels.length,s=Math.max(0,Math.min(1,Number(opts.strength)/100||0)),out=labels.slice(),reason=new Uint8Array(n),locked=opts.locked||new Set(),mask=opts.protectedFaces,blocked=t=>labels[t]===NONE||locked.has(labels[t])||!!mask?.[t],counts={spots:0,edges:0,palette:0,guided:0};let skippedPalette=false;
 if(!s||!n)return {out,reason,counts,skippedPalette};
 if(mode==='gentle'){const r=await A.analyze(g,labels,opts,C,report,yieldFn);return {...r,counts:{...r.counts,guided:0}};}
 const {nb,area,total}=await A.graph(g,mode==='guided'?Math.min(75,opts.angle||45):opts.geometry===false?180:opts.angle||45,C,x=>report('Kantennetz',x),yieldFn),span=spanOf(g);
 if(mode==='guided'){
  let limit=(opts.radius||span*.07)*(.35+.65*s),dist=new Float64Array(n).fill(Infinity),owner=new Uint32Array(n).fill(NONE),heap=new Heap();
  for(let {t,k} of opts.seeds||[]){if(t<0||t>=n||blocked(t)||!area[t])continue;dist[t]=0;owner[t]=k;heap.push(t,0);}let steps=0;
  while(heap.size){let [t,d]=heap.pop();if(d!==dist[t]||d>limit)continue;let p=center(g,t);for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<0||blocked(u))continue;let q=center(g,u),nd=d+Math.max(span*1e-8,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));if(nd<=limit&&nd<dist[u]){dist[u]=nd;owner[u]=owner[t];heap.push(u,nd);}}if(++steps%16384===0){report('Referenzflächen',Math.min(1,steps/n));await yieldFn();}}
  for(let t=0;t<n;t++)if(owner[t]!==NONE&&owner[t]!==labels[t]&&!blocked(t)){out[t]=owner[t];reason[t]=4;}
 }else{
  if(opts.spots){let seen=new Uint8Array(n),q=new Uint32Array(n),maxArea=total*(.00035+.009*s*s),maxFaces=Math.round(150+22000*s*s),maxSpan=span*(.035+.15*s),tick=0;
   for(let seed=0;seed<n;seed++){if(seen[seed])continue;let col=labels[seed];seen[seed]=1;if(col===NONE)continue;let end=1,sum=0,unsafe=false,border=0,barrier=0,weights=new Map(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];q[0]=seed;
    for(let h=0;h<end;h++){let t=q[h],i=t*3;sum+=area[t];if(blocked(t)||!area[t])unsafe=true;expand(g,t,lo,hi);
     for(let e=0;e<3;e++){let u=nb[i+e];if(u<0){barrier+=edge(g,t,e);continue;}if(labels[u]===col){if(!seen[u]){seen[u]=1;q[end++]=u;}continue;}let w=edge(g,t,e);border+=w;if(labels[u]!==NONE)weights.set(labels[u],(weights.get(labels[u])||0)+w);}if(h&&h%32768===0)await yieldFn();}
    let diameter=Math.hypot(...hi.map((v,i)=>v-lo[i]));if(!unsafe&&sum<=maxArea&&end<=maxFaces&&diameter<=maxSpan&&border>0&&barrier/(barrier+border)<=.08+.10*s){let best=NONE,w=0;for(let [k,v] of weights)if(v>w){best=k;w=v;}if(best!==NONE&&w/border>=.93-.10*s)for(let h=0;h<end;h++){out[q[h]]=best;reason[q[h]]=1;}}
    if((tick+=end)>=32768){report('Größere Farbflächen',seed/n);tick=0;await yieldFn();}
   }
  }
  if(opts.edges){const passes=2+Math.round(10*s);for(let pass=0;pass<passes;pass++){let changed=0;for(let t=0;t<n;t++){if(t%65536===0){report('Grenzen '+(pass+1)+'/'+passes,t/n);await yieldFn();}if(blocked(t)||!area[t])continue;let i=t*3,a=nb[i],b=nb[i+1],c=nb[i+2];if(a<0||b<0||c<0||out[a]===NONE||out[b]===NONE||out[c]===NONE)continue;let ca=out[a],cb=out[b],cc=out[c],own=out[t],target=ca===cb||ca===cc?ca:cb===cc?cb:NONE;if(target===NONE||target===own)continue;let w0=edge(g,t,0),w1=edge(g,t,1),w2=edge(g,t,2),sum=w0+w1+w2,match=(ca===target?w0:0)+(cb===target?w1:0)+(cc===target?w2:0);if(sum&&match/sum>=.79-.19*s){out[t]=target;if(!reason[t])reason[t]=2;changed++;}}if(!changed)break;}}
  if(opts.palette){let pm=await A.paletteMap(out,area,locked,s*100,yieldFn);skippedPalette=pm.skipped;for(let t=0;t<n;t++){if(!blocked(t)&&pm.map.has(out[t])){out[t]=pm.map.get(out[t]);if(!reason[t])reason[t]=3;}if(t&&t%65536===0)await yieldFn();}}
 }
 for(let t=0;t<n;t++){if(blocked(t)||out[t]===labels[t]){out[t]=labels[t];reason[t]=0;}else counts[['','spots','edges','palette','guided'][reason[t]]]++;}
 return {out,reason,counts,skippedPalette};
}
async function issues(g,labels,result,C,A,report=()=>{},yieldFn=pause){let {nb,area,total}=await A.graph(g,180,C,x=>report('Fehler gruppieren',x),yieldFn),n=labels.length,ids=new Int32Array(n).fill(-1),q=new Uint32Array(n),list=[],changedArea=0;for(let seed=0;seed<n;seed++){if(seed%65536===0)await yieldFn();if(!result.reason[seed]||ids[seed]>=0)continue;let id=list.length,end=1,ar=0,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],target=result.out[seed],from=labels[seed],mixed=false;q[0]=seed;ids[seed]=id;
  for(let h=0;h<end;h++){let t=q[h];ar+=area[t];if(labels[t]!==from)mixed=true;expand(g,t,lo,hi);for(let j=0;j<3;j++){let u=nb[t*3+j];if(u>=0&&ids[u]<0&&result.reason[u]&&result.out[u]===target){ids[u]=id;q[end++]=u;}}if(h&&h%32768===0)await yieldFn();}
  list.push({id,count:end,area:ar,lo,hi,from:mixed?NONE:from,target});changedArea+=ar;
 }return {ids,list,changedArea,total};}
root.ColorAdvanced={analyze,issues,NONE};
})(globalThis);
