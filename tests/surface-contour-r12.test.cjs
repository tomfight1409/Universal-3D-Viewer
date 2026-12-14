'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Field=require('../surface-field-v214');
const Auto=require('../surface-auto-v214');
const {validateReplacement}=require('../surface-remesh-v214');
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

function chartFixture(bad=()=>false){
 const normals=new Float32Array(400*3);for(let i=0;i<400;i++)normals[3*i+2]=1;
 let calls=0;
 const g={normals},chart={n:[0,0,1],u:[1,0,0],v:[0,1,0],sample(x,y){if(bad(x,y))return null;return [x,y,-.005*x*x,calls++];}};
 const c=[0,0,0,-.005,0,0];return {g,w:{chart,ref:{c,models:[c,c],error:.018}}};
}
test('R12 interpolates five connected sections only inside the supported interval',()=>{
 const {g,w}=chartFixture(),p=Field.contourProfile(g,w,{},null);
 assert.ok(p);assert.equal(p.sections,5);assert.equal(p.support.size,26);
 assert.ok(p.target(.3,.4)<=0);assert.equal(p.target(.61,0),null);
 assert.ok(Math.abs(p.target(.3-1e-8,.4)-p.target(.3+1e-8,.4))<1e-6);
});
test('R12 rejects missing end caps and unavailable stationary evidence',()=>{
 const {g,w}=chartFixture((x,y)=>Math.abs(x)>.9&&Math.abs(y)<.4||Math.abs(y)>.9&&Math.abs(x)<.4);
 assert.equal(Field.contourProfile(g,w,{},null),null);
 const q=chartFixture();
 assert.equal(Field.contourProfile(q.g,q.w,{},new Set(Array.from({length:400},(_,i)=>i))),null);
});
const opt={fillSensitivity:3,strength:1,maxMove:1};
function changed(g,p){
 const out=new Map();if(!p)return out;
 for(let i=0;i<p.parents.length;i++)for(let k=0;k<3;k++){
  const v=g.idx[3*p.parents[i]+k],q=Array.from(p.positions.subarray(9*i+3*k,9*i+3*k+3));
  if(q.some((x,j)=>x!==g.xyz[3*v+j]))out.set(v,q);
 }return out;
}
test('R12 real mesh kernel proposes and validates contour fills with original parent faces and unchanged input',()=>{
 const g=solid('rough'),original=g.xyz.slice(),search=Field.find(g,opt);
 let fits=0,selected;
 for(const site of [...search.sites,...search.contourSites].slice(0,24)){
  const current=site.region.map(()=>0xc81b2a),original=site.region.map(()=>0x163684),settings={...opt,current,original};
  const fit=Field.rebuildContour(g,site,settings);if(!fit)continue;fits++;selected={site,settings};
  validateReplacement(g,site.region,fit,settings);
  assert.equal(fit.stats.contourSections,5);assert.ok(fit.supportFaces.length>0);
  assert.ok(fit.patch.parents.every(f=>site.region.includes(f)));
  assert.ok(changed(g,fit.patch).size>0);
 }
 assert.ok(fits>0);assert.deepEqual(g.xyz,original);
 const {site,settings}=selected,striped=site.region.map((_,i)=>i%4);
 assert.equal(Field.rebuildContour(g,site,{...settings,current:striped}),null);
 assert.equal(Field.rebuildContour(g,site,{...settings,original:striped}),null);
 assert.equal(Field.rebuildContour(g,site,{...settings,protectedFaces:new Set(site.region)}),null);
 const budget={fitProbes:0};
 assert.equal(Field.rebuildContour(g,site,{...settings,contourBudget:budget}),null);
 assert.ok(budget.limited&&budget.exhausted);
});
test('R12 field arbitration preserves prior repairs and intentional forms on the existing solid fixtures',()=>{
 for(const mode of ['rough','smooth','bowl','cone','groove']){
  const g=solid(mode),search=Field.find(g,opt),sites=[...search.sites,...search.contourSites];
  const faces=Uint32Array.from(new Set(sites.flatMap(s=>Array.from(s.region)))).sort();
  const current=faces.map(f=>{const v=g.idx[3*f];return g.xyz[3*v+2]<-.65?3:g.xyz[3*v]<0?1:2;});
  const original=current.map(c=>c===3?0xf1f1ea:c===1?0xc81b2a:0x163684);
  const scan={options:{maxMove:1,sensitivity:3},faces,moves:new Map(),fieldSites:search.sites,stats:{}};
  const a=Auto.repair(g,scan,{...opt,current,original}).fit,b=Auto.repair(g,{...scan,contourSites:sites},{...opt,current,original}).fit;
  const before=changed(g,a.patch),after=changed(g,b.patch);
  for(const [v,q] of before)assert.deepEqual(after.get(v),q);
  if(mode==='rough')assert.ok(a.stats.fieldPatches>0);else assert.equal(b.stats.fieldPatches,0,mode);
 }
});

test('R12 materialization preserves all four current/import colors byte for byte',()=>{
 require('../editor-core.js');
 const Rows=require('../surface-rows-v214'),Core=globalThis.PaintCore;
 const g=solid('rough'),search=Field.find(g,opt),palette=[0x163684,0xc81b2a,0x1c1d1f,0xf1f1ea];
 let candidate;
 for(const site of [...search.sites,...search.contourSites]){
  const current=site.region.map(()=>palette[1]),original=site.region.map(()=>palette[0]);
  const fit=Field.rebuildContour(g,site,{...opt,current,original});
  if(fit){candidate={site,fit};break;}
 }
 assert.ok(candidate);
 const {site,fit}=candidate,local=new Set(site.region),p=new Float32Array(g.faces*9),c=new Uint8Array(g.faces*9),original=new Uint8Array(g.faces*9);
 for(let f=0;f<g.faces;f++){
  for(let k=0;k<3;k++)p.set(g.xyz.subarray(3*g.idx[3*f+k],3*g.idx[3*f+k]+3),9*f+3*k);
  Core.flatColor(c,9*f,local.has(f)?palette[1]:palette[f%4]);
  Core.flatColor(original,9*f,local.has(f)?palette[0]:palette[(f+1)%4]);
 }
 const chunk={local:0,n:g.faces,p,c,original},group={top:g,chunks:[chunk],part:0,label:'test'};
 const colors=Rows.colors(group,site.region,Core);
 assert.ok(colors.current.every(v=>v===palette[1])&&colors.original.every(v=>v===palette[0]));
 validateReplacement(g,site.region,fit,{...opt,...colors});
 const result=Rows.materialize(group,site.region,fit).get(chunk);
 assert.ok(result);assert.equal(result.p.length,p.length);
 assert.deepEqual(result.c,c);assert.deepEqual(result.original,original);
 assert.equal(new Set(Array.from({length:g.faces},(_,f)=>Core.faceKey(result.c,f))).size,4);
 assert.equal(new Set(Array.from({length:g.faces},(_,f)=>Core.faceKey(result.original,f))).size,4);
 const replaced=new Set(fit.patch.replace);
 for(let f=0;f<g.faces;f++)if(!replaced.has(f))assert.deepEqual(result.p.subarray(9*f,9*f+9),p.subarray(9*f,9*f+9));
});

test('R12 diagnostics count blocked work and do not imply a repair',()=>{
 const g=solid('rough'),search=Field.find(g,opt),site=search.sites[0],color=site.region.map(()=>1),budget={fitProbes:0};
 assert.equal(Field.rebuildContour(g,site,{...opt,current:color,original:color,contourBudget:budget}),null);
 assert.equal(budget.reasons.budget,1);
 const faces=Uint32Array.from(new Set([...search.sites,...search.contourSites].flatMap(s=>Array.from(s.region)))).sort();
 const c=faces.map(()=>1),scan={options:{maxMove:1,sensitivity:3},faces,moves:new Map(),fieldSites:search.sites,contourSites:[...search.sites,...search.contourSites],stats:{}};
 const result=Auto.repair(g,scan,{...opt,current:c,original:c}).fit.stats;
 assert.ok(result.contourReasons.sites>0);
 assert.ok(Object.values(result.contourReasons).every(v=>Number.isSafeInteger(v)&&v>=0));
 assert.equal(result.contourReasons.accepted||0,result.contourPatches);
});
