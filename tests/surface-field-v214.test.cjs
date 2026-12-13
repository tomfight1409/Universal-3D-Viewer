const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const field=require('../surface-field-v214');
const {validateReplacement}=require('../surface-remesh-v214');
const spatial=require('../surface-spatial-v214');

function solid(mode,rotated=false){
 const n=39,pitch=.073,layer=n*n,xyz=[],idx=[];
 function height(x,y){
  let z=-.08*y*y;
  for(const [cx,cy] of [[-.43,.12],[-.43+12*.073,.12]]){
   const dx=x-cx,dy=y-cy,a=Math.atan2(dy,dx),r=Math.hypot(dx,dy),size=.28;
   if(mode==='rough'){
    const q=r/(size*(1+.11*Math.cos(3*a+.3)+.09*Math.sin(5*a)));
    const shape=Math.max(0,1-q*q);
    z-=(.15+.060*Math.sin(32*dx+5*dy)+.045*Math.cos(39*dy-20*dx))*shape*shape;
   }
   if(mode==='bowl')z-=.13*Math.max(0,1-(r/size)**2)**2;
   if(mode==='cone')z-=.15*Math.max(0,1-r/size);
   if(mode==='groove')z-=.15*Math.max(0,1-Math.abs((x-cx)*.82-(y-cy)*.57)/.19);
  }
  return z;
 }
 for(let z=0;z<2;z++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const x=(i-(n-1)/2)*pitch,y=(j-(n-1)/2)*pitch,h=z?-.8:height(x,y);
  if(rotated)xyz.push(.8*x+.6*h,y,.8*h-.6*x);else xyz.push(x,y,h);
 }
 for(let z=0;z<2;z++)for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){
  const a=z*layer+j*n+i,t=[a,a+1,a+n+1,a,a+n+1,a+n];idx.push(...(z?t.reverse():t));
 }
 const ring=[];for(let i=0;i<n-1;i++)ring.push(i);
 for(let j=0;j<n-1;j++)ring.push(j*n+n-1);
 for(let i=n-1;i>0;i--)ring.push((n-1)*n+i);
 for(let j=n-1;j>0;j--)ring.push(j*n);
 for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];idx.push(b,a,a+layer,b,a+layer,b+layer);}
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
function proposals(g,extra={}){
 const opt={fillSensitivity:3,strength:1,maxMove:1};
 const search=field.find(g,opt),fits=[];
 for(const site of search.sites){
  const color=site.region.map(()=>1),settings={...opt,current:color,original:color,...extra};
  const fit=field.rebuild(g,site,settings);if(!fit)continue;
  validateReplacement(g,site.region,fit,settings);fits.push(fit);
 }
 return fits;
}
test('finds and lifts two separate rough deficits without a primary folded pocket',()=>{
 const g=solid('rough'),fits=proposals(g);
 const locations=new Set();
 for(const fit of fits){
  assert.ok(fit.supportFaces.length>0);
  const x=g.xyz[3*g.idx[3*fit.patch.replace[0]]];locations.add(Math.sign(x));
 }
 assert.equal(locations.size,2);
});
test('keeps smooth curvature, deliberately regular dishes, countersinks and continuing V grooves',()=>{
 for(const mode of ['smooth','bowl','cone','groove'])assert.equal(proposals(solid(mode)).length,0,mode);
});

test('rotated, protected, two-color and shallow-limit fields use the same geometric search',()=>{
 const g=solid('rough',true),opt={fillSensitivity:3,strength:1,maxMove:1};
 const sites=field.find(g,opt).sites;
 assert.ok(sites.length);
 const fits=[];
 for(const site of sites){
  const color=site.region.map(()=>1),striped=site.region.map(f=>1+f%2);
  const local={...opt,current:color,original:color};
  const fit=field.rebuild(g,site,local);
  if(!fit)continue;
  fits.push(fit);
  for(const name of ['current','original'])assert.equal(field.rebuild(g,site,{...local,[name]:striped}),null);
  const lockedVertices=Uint32Array.from([site.vertex]);
  assert.equal(field.rebuild(g,site,{...local,lockedVertices}),null);
  assert.equal(field.rebuild(g,site,{...local,maxMove:1e-6}),null);
  assert.equal(field.rebuild(g,site,{...local,protectedFaces:new Set(site.region)}),null);
  assert.equal(field.rebuild(g,site,{...local,unavailableSupportFaces:new Set(site.region)}),null);
 }
 assert.ok(fits.length);
});

test('shared validation limits stop later sites without admitting partially checked geometry',()=>{
 const g=solid('rough'),opt={fillSensitivity:3,strength:1,maxMove:1};
 const search=field.find(g,opt);
 const site=search.sites.find(s=>{
  const color=s.region.map(()=>1);
  return field.rebuild(g,s,{...opt,current:color,original:color});
 });
 assert.ok(site);
 const color=site.region.map(()=>1),fieldBudget={rays:1};
 const local={...opt,current:color,original:color,fieldBudget};
 assert.equal(field.rebuild(g,site,local),null);
 assert.ok(fieldBudget.limited&&fieldBudget.rays<=0);
 const left=fieldBudget.candidates;
 assert.equal(field.rebuild(g,site,local),null);
 assert.equal(fieldBudget.candidates,left);
 assert.equal(fieldBudget.exhausted,true);
});
