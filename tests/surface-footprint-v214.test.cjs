const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../surface-analysis-v214.js');
const P=require('../surface-footprint-v214.js');

function box({rough=false,open=false,bore=false,raised=false,curved=false,detached=false,planarRim=false}={}){
  const n=18,L=1.8,xyz=[],idx=[],missing=new Set(),z=(i,j)=>{
    const shoulder=curved?-.0009*((i-9)**2+.6*(j-9)**2)+.002*(i-9):0;
    if(!rough||i<4||j<4||i>14||j>14)return shoulder;
    if(planarRim&&(i===5||i===13||j===5||j===13))return 0;
    const h=-.10+.067*Math.sin(i*1.93+j*2.47)+.061*Math.cos(i*2.82-j*.91);
    return shoulder+(raised?-h:h);
  };
  function sheet(height){
    const first=xyz.length/3;
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)xyz.push(i*L/n-L/2,j*L/n-L/2,height(i,j));
    return first;
  }
  const front=sheet(z),back=sheet(()=>-1.2),vert=(i,j)=>i*(n+1)+j;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const a=front+vert(i,j),b=a+n+1;
    if((open||bore)&&i===9&&j===9)continue;
    if(i>=5&&i<13&&j>=5&&j<13)for(let k=0;k<2;k++)missing.add(idx.length/3+k);
    idx.push(a,b,b+1,a,b+1,a+1);
  }
  const count=idx.length/3;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    if(bore&&i===9&&j===9)continue;
    const a=back+vert(i,j),b=a+n+1;idx.push(a,b+1,b,a,a+1,b+1);
  }
  if(bore){
    const well=[vert(9,9),vert(10,9),vert(10,10),vert(9,10)];
    for(let i=0;i<4;i++){const a=well[i],b=well[(i+1)%4];idx.push(a,b,b+back,a,b+back,a+back);}
  }
  if(!detached){
    const perimeter=[];
    for(let i=0;i<n;i++)perimeter.push(vert(i,0));
    for(let j=0;j<n;j++)perimeter.push(vert(n,j));
    for(let i=n;i>0;i--)perimeter.push(vert(i,n));
    for(let j=n;j>0;j--)perimeter.push(vert(0,j));
    for(let i=0;i<perimeter.length;i++){
      const a=perimeter[i],b=perimeter[(i+1)%perimeter.length];
      idx.push(b,a,a+back,b,a+back,b+back);
    }
  }
  const g=S.build({idx:Uint32Array.from(idx),xyz:Float32Array.from(xyz)}),width=100;
  const ids=new Uint32Array(width*width).fill(0xffffffff);
  // Produce a depth-tested front image of the top sheet directly in model XY.
  for(let f=0;f<count;f++){
    const t=[0,1,2].map(k=>{const v=g.idx[3*f+k];return [50*(1+g.xyz[3*v]),50*(1+g.xyz[3*v+1])];});
    const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
    for(let y=Math.floor(t[0][1]);y<=Math.ceil(Math.max(...t.map(p=>p[1])));y++)for(let x=Math.floor(t[0][0]);x<=Math.ceil(Math.max(...t.map(p=>p[0])));x++){
      if(t.every((a,k)=>edge(a,t[(k+1)%3],x+.5,y+.5)>=-1e-8))ids[y*width+x]=f;
    }
  }
  const fp={origin:[0,0,0],scale:1,width,height:width,radius:36,points:[[50,50]],matrix:[1,0,0,0,0,1,0,0,0,0,.2,0,0,0,0,1],front:{width,height:width,x:0,y:0,fullWidth:width,fullHeight:width,ids}};
  return {g,count,missing,fp,centerFace:2*(9*n+9)};
}
const run=(q,missing=q.missing,fp=q.fp)=>P.complete(q.g,Uint32Array.from({length:q.count},(_,f)=>f).filter(f=>!missing.has(f)),null,fp,{direction:[0,0,1]},f=>q.g.normals[3*f+2]>0);

test('An enclosed missing subpixel triangle is confirmed before repair, preserving all displayed faces',()=>{
  const q=box(),hole=new Set([q.centerFace]),result=run(q,hole);
  assert(result.faces.includes(q.centerFace));
  assert.equal(result.faces.length,q.count);
  assert.deepEqual(result.pockets,[]);
  q.fp.front.ids.fill(0xffffffff);
  assert(!run(q,hole).faces.includes(q.centerFace),'background or another component occludes the pocket');
});
test('A rough pocket has one original seam, a visible footprint and its own connected rear wall',()=>{
  const q=box({rough:true}),r=run(q);
  assert.equal(r.faces.length,q.count);
  assert.equal(r.pockets.length,1);
  assert.deepEqual([...r.pockets[0].faces],[...q.missing]);
  assert.deepEqual(r.pockets[0].normal,[0,0,1]);
  // One projected pixel from a neighbouring part blocks the whole proposal.
  q.fp.front.ids[50*100+50]=0xffffffff;
  assert.equal(run(q).pockets.length,0);
});
test('A through opening, detached supporting sheet, flat-rimmed recess and narrow brush preserve the boundary',()=>{
  for(const opts of [{open:true},{detached:true},{planarRim:true}]){
    const q=box({...opts,rough:true}),result=run(q);
    assert.deepEqual(result.pockets,[],JSON.stringify(opts));
    for(const f of q.missing)assert(!result.faces.includes(f));
  }
  const bore=box({rough:true,bore:true});
  assert(bore.g.neighbors.every(n=>n>=0),'the designed through bore belongs to a closed solid');
  assert.equal(run(bore).pockets.length,0);
  const q=box({rough:true});q.fp.radius=12;
  assert.equal(run(q).pockets.length,0);
  assert(!run(q).faces.includes(q.centerFace));
});
test('A previously marked foreground strut in the same indexed group cannot certify an enclosed gap behind it',()=>{
  const q=box(),f=q.centerFace,missing=new Set([f]),corners=[...q.g.idx.subarray(f*3,f*3+3)];
  const xyz=[...q.g.xyz];
  for(const v of corners)xyz.push(q.g.xyz[3*v],q.g.xyz[3*v+1],q.g.xyz[3*v+2]+.01);
  const added=xyz.length/3-3,idx=Uint32Array.from([...q.g.idx,added,added+1,added+2]);
  const original=q.g.faces;
  const g=S.build({idx,xyz:Float32Array.from(xyz)}),allowed=Uint32Array.from({length:q.count},(_,i)=>i).filter(i=>!missing.has(i));
  for(let i=0;i<q.fp.front.ids.length;i++)if(q.fp.front.ids[i]===f)q.fp.front.ids[i]=original;
  const r=P.complete(g,allowed,Uint32Array.of(original),q.fp,{direction:[0,0,1]},i=>g.normals[3*i+2]>0);
  assert(!r.faces.includes(f));
});

test('A jagged raised boss with an irregular rim on the same supported wall is not a crater',()=>{
  for(const curved of [false,true]){
    const q=box({rough:true,raised:true,curved});
    assert.equal(run(q).pockets.length,0);
  }
  assert.equal(run(box({rough:true,curved:true})).pockets.length,1);
});
