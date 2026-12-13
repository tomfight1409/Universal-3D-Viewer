const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Flank=require('../surface-flank-v214');
const Finder=require('../surface-pockets-v214');
const R=require('../surface-remesh-v214');
const {points,rayTriangle}=require('../surface-spatial-v214');
function twin(mode,rotate=false){
 // The front is a curved plate with two irregular depressions and rolled lips.
 const nx=41,ny=27,xyz=[],idx=[],r=.18,centers=[-.20,.20],pitch=.052,id=(i,j)=>j*nx+i,w=nx*ny;
 for(let z=0;z<2;z++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  const x=(i-(nx-1)/2)*pitch,y=(j-(ny-1)/2)*pitch;
  let xx=x,yy=y,h=-.42*z-.13*y*y;
  if(!z)for(let k=0;k<2;k++){
   let ox=x-centers[k],a=Math.atan2(y,ox),rd=Math.hypot(ox,y)/(r*(1+.085*Math.cos(3*a+.8)+.065*Math.sin(5*a+.6))),envelope=Math.max(0,1-rd*rd)**2;
   const warp=rd>0?-.60*Math.exp(-(((rd-.65)/.14)**2)):0;
   if(k===1&&mode!=='craters'){if(mode==='channel')h-=.10*Math.max(0,1-Math.abs(x-centers[1])/.16);continue;}
   xx+=warp*ox;yy+=warp*y;
   h-=.11*envelope+.07*Math.exp(-(((rd-.53)/.12)**2))*(.68+.32*Math.sin(5*a+.3));
  }
  xyz.push(xx,yy,h);
 }
 for(let z=0;z<2;z++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  if(mode==='bore'&&i>=22&&i<26&&j>=11&&j<15)continue;
  let a=id(i,j)+z*w,b=a+1,c=b+nx,d=a+nx;const t=[a,b,c,a,c,d];idx.push(...(z?t.reverse():t));
 }
 const border=[];for(let i=0;i<nx-1;i++)border.push(id(i,0));for(let j=0;j<ny-1;j++)border.push(id(nx-1,j));for(let i=nx-1;i>0;i--)border.push(id(i,ny-1));for(let j=ny-1;j>0;j--)border.push(id(0,j));
 for(let k=0;k<border.length;k++){let a=border[k],b=border[(k+1)%border.length];idx.push(b,a,a+w,b,a+w,b+w);}
 if(mode==='bore'){
  // Close the four sides of a true opening through both curved faces.
  const loop=[];
  for(let i=22;i<26;i++)loop.push(id(i,11));
  for(let j=11;j<15;j++)loop.push(id(26,j));
  for(let i=26;i>22;i--)loop.push(id(i,15));
  for(let j=15;j>11;j--)loop.push(id(22,j));
  for(let k=0;k<loop.length;k++){
   const a=loop[k],b=loop[(k+1)%loop.length];idx.push(a,b,b+w,a,b+w,a+w);
  }
 }
 if(rotate)for(let i=0;i<xyz.length;i+=3){
  const [x,y,z]=xyz.slice(i,i+3);xyz[i]=x*.8+z*.6;xyz[i+1]=y;xyz[i+2]=z*.8-x*.6;
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}

function setup(mode='craters',rotate=false,scale=1){
 const source=twin(mode,rotate),g=scale===1?source:build({idx:source.idx,xyz:source.xyz.map(x=>Math.fround(scale*x))});
 const pockets=Finder.find(g,{fillSensitivity:3}).pockets;
 const x=v=>(rotate?.8*g.xyz[3*v]-.6*g.xyz[3*v+2]:g.xyz[3*v])/scale;
 const pocket=pockets.find(p=>p.faces.every(f=>x(g.idx[3*f])<.02));assert.ok(pocket);
 const faces=Flank.region(g,pocket),opt={strength:1,maxMove:1,fillSensitivity:3,pockets:[pocket],current:faces.map(()=>5),original:faces.map(()=>8)};
 return {g,pocket,faces,opt,x};
}
function surfaceGain(g,fit){
 const p=fit.patch.positions,children=[];
 for(let i=0;i<p.length;i+=9)children.push([p.subarray(i,i+3),p.subarray(i+3,i+6),p.subarray(i+6,i+9)]);
 const source=Array.from(fit.patch.replace,f=>points(g,f)),diff=[];
 for(let j=-10;j<=10;j++)for(let i=-10;i<=10;i++){
  const start=[.20+i*.014,j*.014,1],dir=[0,0,-1];
  const before=Math.min(...source.map(t=>rayTriangle(start,dir,t))),after=Math.min(...children.map(t=>rayTriangle(start,dir,t)));
  if(Number.isFinite(before)&&Number.isFinite(after))diff.push(before-after);
 }
 return diff;
}

test('rebuilds the second, separately supported crater on a curved closed plate',()=>{
 const {g,pocket,faces,opt,x}=setup();
 const fit=Flank.rebuildOppositeFlank(g,faces,opt);assert.ok(fit);
 assert.ok(fit.patch.replace.every(f=>!pocket.faces.includes(f)));
 const cx=fit.patch.replace.reduce((sum,f)=>sum+x(g.idx[3*f]),0)/fit.patch.replace.length;assert.ok(cx>.1);
 R.validateReplacement(g,faces,fit,opt);
 const gain=surfaceGain(g,fit);
 assert.ok(Math.max(...gain)>.06);assert.ok(gain.filter(h=>h>.025).length>20);
 for(const scale of [.2,1,4]){
  const rotated=setup('craters',true,scale);
  assert.ok(Flank.rebuildOppositeFlank(rotated.g,rotated.faces,{...rotated.opt,maxMove:scale}));
 }
});
test('keeps an intentional groove, a through bore and a smooth curved flank',()=>{
 for(const mode of ['channel','bore','smooth']){
  const {g,faces,opt,x}=setup(mode);
  assert.ok(g.neighbors.every(h=>h>=0));
  const result=Flank.rebuildOppositeFlank(g,faces,opt);
  assert.ok(!result||result.patch.replace.every(f=>x(g.idx[3*f])<0),mode);
 }
});
test('preserves both material streams, displacement limit, disabled tool, and an existing cap',()=>{
 const {g,faces,opt}=setup(),fit=Flank.rebuildOppositeFlank(g,faces,opt);
 const fixed=new Set(fit.patch.replace),prior=Flank.rebuildOppositeFlank(g,faces,opt,fit);
 assert.ok(!prior||prior.patch.replace.every(f=>!fixed.has(f)));
 for(const prop of ['current','original']){
  const o={...opt,[prop]:faces.map(f=>f%2?7:13)};
  assert.equal(Flank.rebuildOppositeFlank(g,faces,o),null);
 }
 assert.equal(Flank.rebuildOppositeFlank(g,faces,{...opt,toolStrengths:{reconstruct:0}}),null);
 assert.equal(Flank.rebuildOppositeFlank(g,faces,{...opt,maxMove:1e-5}),null);
});

test('signals a shared discovery limit without publishing an unchecked proposal',()=>{
 const {g,faces,opt}=setup(),flankBudget={charts:36000};
 assert.equal(Flank.rebuildOppositeFlank(g,faces,{...opt,flankBudget}),null);
 assert.equal(flankBudget.limited,true);
});

test('returns the original supporting rear wall and independent stationary shoulder faces',()=>{
 const {g,faces,opt}=setup(),fit=Flank.rebuildOppositeFlank(g,faces,opt);
 const witnesses=Array.from(fit.supportFaces),source=new Set(fit.patch.replace);
 assert.deepEqual(witnesses,[...new Set(witnesses)].sort((a,b)=>a-b));
 assert.ok(witnesses.every(f=>!source.has(f)));
 const rear=new Set();
 for(let f=0;f<g.faces;f++)if(g.normals[f*3+2]<-.8)rear.add(f);
 assert.ok(witnesses.some(f=>rear.has(f)),'signed inward rays reach an actual supporting wall');
 assert.ok(witnesses.filter(f=>!rear.has(f)).length>=10,'stationary holdouts cover both angular partitions');
 assert.equal(Flank.rebuildOppositeFlank(g,faces,{...opt,unavailableSupportFaces:rear}),null);
});

test('wider shoulder charts keep both the fixed material witnesses and accepted replacements during iteration',()=>{
 const {g,faces,opt}=setup(),unavailableSupportFaces=new Set(),protectedFaces=new Set(),flankBudget={};
 const options={...opt,unavailableSupportFaces,protectedFaces,flankBudget};
 const iterator=Flank.additionalFits(g,faces,options),first=iterator.next().value;
 assert.ok(first);R.validateReplacement(g,faces,first,opt);
 assert.ok(first.supportFaces.length>0&&first.patch.replace.length>20);
 for(const f of first.patch.replace)unavailableSupportFaces.add(f);
 for(const f of first.supportFaces)protectedFaces.add(f);
 for(const next of iterator){
  assert.ok(next.patch.replace.every(f=>!unavailableSupportFaces.has(f)&&!protectedFaces.has(f)));
  assert.ok(next.supportFaces.every(f=>!unavailableSupportFaces.has(f)));
 }
 const count=flankBudget.additionalCharts;
 assert.deepEqual([...Flank.additionalFits(g,faces,options)],[]);
 assert.equal(flankBudget.additionalCharts,count,'overlapping searches examine a floor only once');
 const limited={mesh:g,additionalCharts:16000};
 assert.deepEqual([...Flank.additionalFits(g,faces,{...opt,flankBudget:limited})],[]);
 assert.equal(limited.limited,true);
});
test('the additional shoulder scales preserve a true through bore, a designed slot and both color streams',()=>{
 for(const mode of ['bore','channel','smooth']){
  const {g,faces,opt}=setup(mode);
  assert.ok(g.neighbors.every(f=>f>=0));
  assert.deepEqual([...Flank.additionalFits(g,faces,opt)],[],mode);
 }
 const {g,faces,opt}=setup();
 for(const name of ['current','original']){
  assert.deepEqual([...Flank.additionalFits(g,faces,{...opt,[name]:faces.map(f=>f%2?7:13)})],[]);
 }
});
