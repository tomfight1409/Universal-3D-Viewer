/* Local charts for a connected tubular surface. No world-axis, material or camera prior. */
(function(root){
'use strict';
const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a), unit=a=>a.map(x=>x/(norm(a)||1));
const point=(g,v)=>[g.xyz[v*3],g.xyz[v*3+1],g.xyz[v*3+2]];
const tri=(g,f)=>g.idx.subarray(f*3,f*3+3);
const quant=(a,t=.5)=>a.slice().sort((x,y)=>x-y)[Math.floor(t*(a.length-1))];
const tau=2*Math.PI,N=96;
const directions=Array.from({length:N},(_,i)=>[Math.cos(tau*i/N),Math.sin(tau*i/N)]);
function note(b,k){b.reasons[k]=(b.reasons[k]||0)+1;return null;}
function budget(){return {work:6000000,profiles:6800,reasons:{}};}
// The least energetic direction of the local area-weighted normal tensor.
// Symmetric Jacobi sweeps also reveal ambiguous planar/spherical spectra.
function principal(g,seed,limit,b){
 const fs=[seed],seen=new Set(fs),M=new Float64Array(9),Q=[1,0,0,0,1,0,0,0,1];
 for(let i=0;i<fs.length&&i<limit;i++){
  if(--b.work<0)return null;
  const f=fs[i],n=3*f;
  for(let k=0;k<3;k++){
   const h=g.neighbors[n+k];
   if(h>=0&&!seen.has(h)){seen.add(h);fs.push(h);}
   for(let j=0;j<3;j++)M[3*k+j]+=g.areas[f]*g.normals[n+k]*g.normals[n+j];
  }
 }
 for(let it=0;it<7;it++)for(const [p,q] of [[0,1],[0,2],[1,2]]){
  if(!M[p*3+q])continue;
  const a=.5*Math.atan2(2*M[p*3+q],M[4*q]-M[4*p]),c=Math.cos(a),s=Math.sin(a);
  function rotate(A,i,j){const x=A[i],y=A[j];A[i]=c*x-s*y;A[j]=s*x+c*y;}
  for(let k=0;k<3;k++){rotate(M,k*3+p,k*3+q);rotate(Q,k*3+p,k*3+q);}
  for(let k=0;k<3;k++)rotate(M,3*p+k,3*q+k);
 }
 const [i,j,k]=[0,1,2].sort((a,b)=>M[4*a]-M[4*b]);
 if(!(M[4*j]>.025*M[4*k]&&M[4*i]<.79*M[4*j]))return null;
 return [Q[i],Q[i+3],Q[i+6]];
}
function frame(g,seed,n){
 const ids=tri(g,seed),p=Array.from(ids,v=>point(g,v));
 const origin=p[0].map((x,k)=>.347*x+.311*p[1][k]+.342*p[2][k]);
 const u=unit(cross(n,Math.abs(n[0])<.7?[1,0,0]:[0,1,0])),v=cross(n,u);
 const cache=new Map();
 function z(id){
  if(!cache.has(id))cache.set(id,dot(add(point(g,id),origin,-1),n));
  return cache.get(id);
 }
 return {origin,u,v,n,z};
}
// Walk the exact reciprocal index edges in the plane, never weld by distance.
// Go from the falling to the rising edge, giving positive area on an outer wall.
function section(g,seed,F,h,b){
 const {origin,u,v,z}=F,faces=[],xy=[],seen=new Set();
 let f=seed;
 do{
  if(f<0||seen.has(f)||faces.length>=900||--b.work<0)return note(b,'open');
  seen.add(f);faces.push(f);
  const a=tri(g,f);let k=0;
  while(k<3&&!(z(a[k])<h&&z(a[(k+1)%3])>h))k++;
  if(k===3||a.some(id=>z(id)===h))return note(b,'ambiguous');
  const i=a[k],j=a[(k+1)%3],t=(h-z(i))/(z(j)-z(i));
  const q=add(add(point(g,i),origin,-1),add(point(g,j),point(g,i),-1),t);
  xy.push([dot(q,u),dot(q,v)]);f=g.neighbors[3*f+k];
 }while(f!==seed);
 if(faces.length<16||--b.profiles<0)return note(b,'shape');
 let A=0,X=0,Y=0,L=0;
 for(let i=0;i<xy.length;i++){
  const [x,y]=xy[i],[s,t]=xy[(i+1)%xy.length],a=x*t-y*s;
  A+=a;X+=a*(x+s);Y+=a*(y+t);L+=Math.hypot(x-s,y-t);
 }
 if(!(tau*A>.26*L*L))return note(b,'shape');
 const r=Math.sqrt(A/tau),cx=X/(3*A),cy=Y/(3*A);
 const ring=xy.map(([x,y])=>[x-cx,y-cy]),radii=new Float64Array(N);
 let folds=0;const uncertain=new Uint8Array(N);
 for(let k=0;k<N;k++){
  const [dx,dy]=directions[k];let hits=0;
  for(let i=0;i<ring.length;i++){
   const [x,y]=ring[i],[p,q]=ring[(i+1)%ring.length],a=x*dy-y*dx,c=p*dy-q*dx;
   if((a>0)===(c>0))continue;
   const d=(x*q-y*p)/(a-c);
   if(d>0){radii[k]=Math.max(radii[k],d);hits++;}
  }
  if(hits!==1){folds++;uncertain[k]=1;}
  if(!(radii[k]>.46*r&&radii[k]<1.7*r))return note(b,'shape');
 }
 if(folds>N*.16)return note(b,'fold');
 return {h,faces,r,cx,cy,radii,uncertain};
}
// In the clipped slab boundary vertices and boundary edges cancel in V-E+F.
// Check BOTH complete loops and Euler characteristic. A tiny branch or handle
// entirely between consecutive planes must stop the track as well.
function advance(g,F,start,step,b){
 const h=start.h+step,lo=Math.min(h,start.h),hi=Math.max(h,start.h),z=F.z;
 const queue=[start.faces[0]],all=new Set(queue),inside=new Set(),end=[];
 let edges=0,from=0;
 for(let i=0;i<queue.length;i++){
  if(i>=3500||--b.work<0)return note(b,'span');
  const f=queue[i],a=tri(g,f);let near=false,far=false;
  for(let k=0;k<3;k++){
   const t=z(a[k]),s=z(a[(k+1)%3]);
   if(t===lo||t===hi)return note(b,'ambiguous');
   if(t>lo&&t<hi)inside.add(a[k]);
   if(Math.min(t,s)>=hi||Math.max(t,s)<=lo)continue;
   const other=g.neighbors[f*3+k];if(other<0)return note(b,'open');
   edges++;
   if(!all.has(other)){all.add(other);queue.push(other);}
   near||=(t>start.h)!==(s>start.h);far||=(t>h)!==(s>h);
  }
  if(near)from++;
  if(far)end.push(f);
 }
 if(!end.length||from!==start.faces.length||inside.size-edges/2+queue.length!==0)return note(b,'branch');
 const next=section(g,end[0],F,h,b);
 if(!next)return null;
 if(next.faces.length!==end.length||next.faces.some(f=>!all.has(f)))return note(b,'branch');
 if(Math.hypot(next.cx-start.cx,next.cy-start.cy)>.86*Math.abs(step)||
    Math.abs(next.r-start.r)>.14*start.r)return note(b,'transition');
 return {next,queue};
}
function track(g,seed,b=budget(),size=1152){
 const n=principal(g,seed,size,b);
 if(!n)return note(b,'axis');
 const F=frame(g,seed,n),mid=section(g,seed,F,0,b);
 if(!mid)return null;
 const cuts=[mid],faces=new Set(mid.faces),step=.31*mid.r;
 for(const sign of [-1,1]){
  let s=mid;
  for(let k=0;k<12;k++){
   const band=advance(g,F,s,sign*step,b);if(!band)break;
   s=band.next;
   if(s.r<.68*mid.r||s.r>1.42*mid.r||faces.size+band.queue.length>18000)break;
   if(sign<0)cuts.unshift(s);else cuts.push(s);
   for(const f of band.queue)faces.add(f);
  }
 }
 if(cuts.length<10)return note(b,'short');
 const ends=new Set();
 for(const s of [cuts[0],cuts.at(-1)])for(const f of s.faces)for(const v of tri(g,f))ends.add(v);
 return {F,cuts,faces,ends,r:quant(cuts.map(s=>s.r)),step};
}

// Quadratic axial basis × four angular harmonics. Normalize before solving.
const P=27;
function basis(z,a){
 const row=new Float64Array(P);row[0]=1;
 for(let k=1;k<=4;k++){row[2*k-1]=Math.cos(k*a);row[2*k]=Math.sin(k*a);}
 for(let k=9;k<P;k++)row[k]=row[k-9]*z;
 return row;
}
function predict(row,x){let s=0;for(let i=0;i<P;i++)s+=row[i]*x[i];return s;}
// Cholesky on this complete, equally spaced angular grid. Discard ill-conditioned evidence.
function solve(M,y,P=y.length){
 const scale=M[0];
 for(let i=0;i<P;i++){
  for(let j=0;j<=i;j++){
   let t=M[i*P+j];
   for(let k=0;k<j;k++)t-=M[i*P+k]*M[j*P+k];
   if(j===i){
    if(!(t>scale*1e-8))return null;
    M[i*P+i]=Math.sqrt(t);
   }else M[i*P+j]=t/M[j*P+j];
  }
  for(let j=0;j<i;j++)y[i]-=y[j]*M[i*P+j];
  y[i]/=M[i*P+i];
 }
 for(let i=P-1;i>=0;i--){
  for(let j=i+1;j<P;j++)y[i]-=y[j]*M[j*P+i];
  y[i]/=M[i*P+i];
 }
 return y.every(Number.isFinite)?y:null;
}
function fit(t){
 const {cuts,r}=t,m=cuts.length;
 if(m<10||!(r>0))return null;
 const rows=[],ys=[],models=[];
 for(let i=0;i<m;i++)for(let j=0;j<N;j++){
  rows.push(basis(2*i/(m-1)-1,tau*j/N));ys.push(cuts[i].radii[j]/r);
 }
 for(let parity=0;parity<2;parity++){
  let model;
  for(let it=0;it<10;it++){
   const M=new Float64Array(P*P),y=new Float64Array(P);
   for(let i=parity;i<m;i+=2)for(let k=N*i;k<N*(i+1);k++){
    if(cuts[i].uncertain[k%N])continue;
    const row=rows[k],d=model?ys[k]-predict(row,model):0;
    const w=(d<0?.2:1)/(1+(d/.06)**2);
    for(let a=0;a<P;a++){
     const v=w*row[a];y[a]+=v*ys[k];
     for(let j=0;j<=a;j++)M[a*P+j]+=v*row[j];
    }
   }
   model=solve(M,y);if(!model)return null;
  }
  models.push(model);
 }
 const diff=[],errors=[];
 for(let k=0;k<rows.length;k++){
  const a=predict(rows[k],models[0]),b=predict(rows[k],models[1]);
  if(!(Math.min(a,b)>.48&&Math.max(a,b)<1.65))return null;
  diff.push(Math.abs(a-b));errors.push(Math.abs(Math.min(a,b)-ys[k]));
 }
 if(quant(diff)>.022||quant(diff,.9)>.065||quant(errors,.55)>.041)return null;
 return {...t,models,median:quant(diff)*r};
}
// A local orthonormal chart and observed center line. Do not extrapolate,
// even at vertices belonging to faces that intersect an end plane.
function sample(t,p){
 const {F,cuts,step,r,models}=t,d=add(p,F.origin,-1),h=dot(d,F.n),u=(h-cuts[0].h)/step;
 if(u<0||u>cuts.length-1)return null;
 const i=Math.min(cuts.length-2,Math.floor(u)),f=u-i,a=cuts[i],b=cuts[i+1];
 const x=dot(d,F.u)-(a.cx+f*(b.cx-a.cx)),y=dot(d,F.v)-(a.cy+f*(b.cy-a.cy));
 const rho=Math.hypot(x,y);if(!rho)return null;
 const theta=Math.atan2(y,x),s=(theta*N/tau+N)%N,j=Math.floor(s);
 if(a.uncertain[j]||a.uncertain[(j+1)%N]||b.uncertain[j]||b.uncertain[(j+1)%N])return null;
 const at=c=>c.radii[j]+(s-j)*(c.radii[(j+1)%N]-c.radii[j]);
 const row=basis(2*u/(cuts.length-1)-1,theta),a0=predict(row,models[0])*r,a1=predict(row,models[1])*r;
 return {rho,h,u,theta,dir:add(F.u.map(q=>q*x/rho),F.v,y/rho),observed:at(a)*(1-f)+at(b)*f,
  target:Math.min(a0,a1),agreement:Math.abs(a0-a1),edge:Math.min(u,cuts.length-1-u)*step};
}
// Signed departure from the mean of both interleaved profile estimates.
function deviation(t,i,j){
 const c=t.cuts[i],row=basis(2*i/(t.cuts.length-1)-1,tau*j/N);
 return c.radii[j]-.5*t.r*(predict(row,t.models[0])+predict(row,t.models[1]));
}
const api={solve,deviation,track,budget,fit,sample,principal,add,dot,cross,unit,norm,point,tri,quant,note};
root.SurfaceSections214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
