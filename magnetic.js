/* V2.5: pairwise geometry-weighted binary cut in a bounded boundary band. */
(function(root){
'use strict';
const NONE=0xffffffff,pause=()=>new Promise(r=>setTimeout(r,0)),EPS=1e-10;
function center(g,t){let p=g.xyz,a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3;return [(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3];}
function normal(g,t){let p=g.xyz,a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);return l?[x/l,y/l,z/l]:[0,0,0];}
function length(g,t,e){let a=g.idx[t*3+e]*3,b=g.idx[t*3+(e+1)%3]*3,p=g.xyz;return Math.hypot(p[a]-p[b],p[a+1]-p[b+1],p[a+2]-p[b+2]);}
function bend(g,t,u){let a=normal(g,t),b=normal(g,u);return Math.acos(Math.min(1,Math.max(0,Math.abs(a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))))*180/Math.PI;}
class Heap{constructor(){this.i=[];this.d=[];}push(id,d){let k=this.i.length;this.i.push(id);this.d.push(d);while(k){let p=(k-1)>>1;if(this.d[p]<=d)break;this.i[k]=this.i[p];this.d[k]=this.d[p];k=p;}this.i[k]=id;this.d[k]=d;}pop(){let id=this.i[0],d=this.d[0],v=this.i.pop(),w=this.d.pop(),n=this.i.length;if(n){let k=0;while(k*2+1<n){let j=k*2+1;if(j+1<n&&this.d[j+1]<this.d[j])j++;if(this.d[j]>=w)break;this.i[k]=this.i[j];this.d[k]=this.d[j];k=j;}this.i[k]=v;this.d[k]=w;}return [id,d];}get size(){return this.i.length;}}
class Cut{constructor(n,cap){this.n=n;this.head=new Int32Array(n).fill(-1);this.to=new Int32Array(cap);this.next=new Int32Array(cap);this.w=new Float64Array(cap);this.m=0;}pair(a,b,w,v=0){if(this.m+2>this.to.length)throw Error('Kantengraph zu groß');for(let [x,y,z] of [[a,b,w],[b,a,v]]){let e=this.m++;this.to[e]=y;this.w[e]=z;this.next[e]=this.head[x];this.head[x]=e;}}
 async run(s,t,report,yieldFn){let n=this.n,level=new Int32Array(n),q=new Int32Array(n),ptr=new Int32Array(n),vs=new Int32Array(n),es=new Int32Array(n),mins=new Float64Array(n),ops=0,tick=0,flow=0,round=0;const {head,to,next,w}=this;
  while(true){level.fill(-1);let end=1;q[0]=s;level[s]=0;for(let i=0;i<end;i++){let v=q[i];for(let e=head[v];e>=0;e=next[e])if(w[e]>EPS&&level[to[e]]<0){level[to[e]]=level[v]+1;q[end++]=to[e];}}if(level[t]<0){let reachable=new Uint8Array(n);for(let i=0;i<end;i++)reachable[q[i]]=1;return {reachable,flow};}ptr.set(head);let d=0;vs[0]=s;mins[0]=Infinity;round++;
   while(d>=0){let v=vs[d];if(v===t){let f=mins[d];flow+=f;for(let i=0;i<d;i++){let e=es[i];w[e]-=f;w[e^1]+=f;}d=0;}else{let e=ptr[v];while(e>=0&&(w[e]<=EPS||level[to[e]]!==level[v]+1))e=next[e];ptr[v]=e;if(e<0){level[v]=-1;d--;if(d>=0)ptr[vs[d]]=next[es[d]];}else{es[d]=e;mins[d+1]=Math.min(mins[d],w[e]);vs[++d]=to[e];}}if(++ops>100000000)throw Error('Optimierung zu aufwendig. Kleinere Fangbreite wählen.');if(++tick>=65536){tick=0;report('Farbkante optimieren · Durchlauf '+round,Math.min(.99,ops/100000000));await yieldFn();}}
  }
 }
}
function pairColor(x,a,b){return x===a||x===b;}
async function metrics(g,nb,labels,a,b,angle,yieldFn=pause){let len=0,sharp=0,weighted=0,edges=0;for(let t=0;t<labels.length;t++){if(t%65536===0)await yieldFn();if(!pairColor(labels[t],a,b))continue;for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<=t||!pairColor(labels[u],a,b)||labels[t]===labels[u])continue;let l=length(g,t,e),ang=bend(g,t,u);len+=l;if(ang>=angle)sharp+=l;weighted+=l*(.07+.93*Math.exp(-2*(ang/angle)**2));edges++;}}return {len,sharp,weighted,edges};}
async function analyze(g,labels,opts,C,A,report=()=>{},yieldFn=pause){
 let n=labels.length,out=labels.slice(),reason=new Uint8Array(n),counts={spots:0,edges:0,palette:0,guided:0},a=opts.colorA,b=opts.colorB,angle=Number(opts.magnetAngle)||25,width=Number(opts.magnetWidth),s=Math.max(0,Math.min(1,Number(opts.strength)/100||0)),locked=opts.locked||new Set(),mask=opts.protectedFaces;
 if(a===b||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>0xffffff||b>0xffffff||!Number.isFinite(width)||width<=0)throw Error('Zwei unterschiedliche Farben und eine gültige Fangbreite wählen.');
 if(!s||!n)return {out,reason,counts,skippedPalette:false};
 let graph=await A.graph(g,180,C,x=>report('Kantennetz',x),yieldFn),{nb,area}=graph;
 let scope=opts.scope,scopeRadius=Number(opts.scopeRadius),inScope=null;
 if(Array.isArray(scope)){if(!Number.isFinite(scopeRadius)||scopeRadius<=0)throw Error('Ungültiger lokaler Bereich.');inScope=new Uint8Array(n);let r2=scopeRadius*scopeRadius;for(let t=0;t<n;t++){if(t%65536===0)await yieldFn();if(!pairColor(labels[t],a,b))continue;let p=center(g,t);for(let q of scope){let x=p[0]-q[0],y=p[1]-q[1],z=p[2]-q[2];if(x*x+y*y+z*z<=r2){inScope[t]=1;break;}}}}
 let fixed=t=>!pairColor(labels[t],a,b)||locked.has(labels[t])||!!mask?.[t]||!area[t]||(inScope&&!inScope[t])||nb[t*3]<0||nb[t*3+1]<0||nb[t*3+2]<0;
 let distances=new Float64Array(n).fill(Infinity),heap=new Heap(),ids=[],local=new Int32Array(n).fill(-1),limit=240000;
 for(let t=0;t<n;t++){if(t%65536===0){report('Farbgrenze suchen',t/n);await yieldFn();}if(fixed(t))continue;for(let e=0;e<3;e++){let u=nb[t*3+e];if(pairColor(labels[u],a,b)&&labels[u]!==labels[t]){distances[t]=0;heap.push(t,0);break;}}}
 while(heap.size){let [t,d]=heap.pop();if(d!==distances[t]||local[t]>=0)continue;local[t]=ids.length;ids.push(t);if(ids.length>limit)throw Error('Mehr als 240.000 Dreiecke im Fangbereich. Fangbreite verkleinern.');let p=center(g,t);for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<0||fixed(u)||local[u]>=0)continue;let q=center(g,u),nd=d+Math.max(width*1e-8,Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]));if(nd<=width&&nd<distances[u]){distances[u]=nd;heap.push(u,nd);}}if(ids.length%32768===0){report('Fangbereich',ids.length/limit);await yieldFn();}}
 if(!ids.length)return {out,reason,counts,skippedPalette:false,magnet:{band:0,changedArea:0}};
 const source=ids.length,sink=source+1,cut=new Cut(ids.length+2,ids.length*10+8),lambda=(1.5-1.25*s)/width;
 function cost(t,u,e){let ang=bend(g,t,u);return length(g,t,e)*(.07+.93*Math.exp(-2*(ang/angle)**2));}
 for(let i=0;i<ids.length;i++){let t=ids[i],pa=labels[t]===a?0:area[t]*lambda,pb=labels[t]===b?0:area[t]*lambda;for(let e=0;e<3;e++){let u=nb[t*3+e];if(u<0||!pairColor(labels[u],a,b))continue;let j=local[u];if(j>=0){if(j>i){let w=cost(t,u,e);cut.pair(i,j,w,w);}}else{let w=cost(t,u,e);if(labels[u]===a)pb+=w;else pa+=w;}}cut.pair(source,i,pb);cut.pair(i,sink,pa);if(i%32768===0){report('Optimierung vorbereiten',i/ids.length);await yieldFn();}}
 let r=await cut.run(source,sink,report,yieldFn),changedArea=0;for(let i=0;i<ids.length;i++){let t=ids[i],k=r.reachable[i]?a:b;if(k!==labels[t]){out[t]=k;reason[t]=2;counts.edges++;changedArea+=area[t];}}
 const before=await metrics(g,nb,labels,a,b,angle,yieldFn),after=await metrics(g,nb,out,a,b,angle,yieldFn);
 return {out,reason,counts,skippedPalette:false,magnet:{band:ids.length,changedArea,before,after,flow:r.flow}};
}
root.MagneticColor={analyze,Cut,metrics};
})(globalThis);
