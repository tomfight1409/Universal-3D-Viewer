'use strict';
const A=require('../surface-analysis-v214');
// A 6 mm square slab. Only the fixture knows the undamaged height.
function slab(kind='plane',seed=1,sign=1,mode='defect'){
 const xyz=[],idx=[],N=25,L=N*N,mid=(N-1)/2;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
 const ref=(x,y)=>kind==='edge'?-Math.abs(x):kind==='curved'?.018*x*x+.014*x*y-.025*y*y:kind==='dome'?-.023*(x*x+y*y):0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const x=i-mid,y=j-mid,r=Math.hypot(x,y);
  random();const b=random();
  let z=ref(x,y);
  if((mode==='defect'||mode==='open')&&r<1.95)z-=sign*(1.12+1.45*b);
  if(mode==='cylinder'&&r<2.1)z-=1.5;
  if(mode==='slot'&&Math.abs(x)<1.9&&Math.abs(y)<6.9)z-=1.5;
  if(mode==='smooth')z-=sign*1.2*Math.exp(-r*r/6);
  xyz.push(x*.25,y*.25,z*.25);
 }
 for(let i=0;i<L;i++)xyz.push(xyz[i*3],xyz[i*3+1],-3.5);
 for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
  const a=i+j*N,b=a+1,c=a+N,d=c+1;
  for(const [x,y,z] of [[a,b,d],[a,d,c]]){
   idx.push(x,y,z);
   if(mode!=='open')idx.push(L+x,L+z,L+y);
  }
 }
 if(mode!=='open')for(let i=0;i<N-1;i++)for(const [x,y] of [[i,i+1],[i*N+N-1,i*N+2*N-1],[L-1-i,L-2-i],[i*N+N,i*N]]){
  idx.push(y,x,L+x,y,L+x,L+y);
 }
 const g=A.build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)});
 return {g,ref:(x,y)=>ref(4*x,4*y)*.25};
}
module.exports=slab;
