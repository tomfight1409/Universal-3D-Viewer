const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const Auto=require('../surface-auto-v214');
const pit=(x,y,r,s,h)=>h*Math.max(0,1-(x/r)**2-(y/s)**2)**2;
function grid(height,omit=()=>false){
 const size=65,xyz=[],idx=[];
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){const x=(i-32)*.25,y=(j-32)*.25;xyz.push(x,y,height(x,y));}
 for(let j=0;j<size-1;j++)for(let i=0;i<size-1;i++){
  if(omit((i-31.5)*.25,(j-31.5)*.25))continue;
  const a=j*size+i;idx.push(a,a+1,a+size,a+1,a+size+1,a+size);
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
function run(g,s=1){
 const opt={fillSensitivity:s,maxMove:1},scan=Auto.scan(g,opt),c=scan.faces.map(()=>0xcb7714);
 return Auto.repair(g,scan,{...opt,current:c,original:c});
}
test('finds separated craters across the group in its original resolution',()=>{
 const base=(x,y)=>.008*x*x,g=grid((x,y)=>base(x,y)-pit(x+.85,y,.95,.74,.40)-pit(x-1.6,y-.7,.77,.61,.26));
 const xyz=g.xyz.slice(),idx=g.idx.slice(),r=run(g);
 assert.equal(r.stats.scannedFaces,g.faces);
 assert.ok(r.stats.roundPatches>=2,JSON.stringify(r.stats));
 const shifts=[0,0];for(let j=0;j<r.fit.vertices.length;j++){const v=r.fit.vertices[j],z=r.fit.positions[3*j+2]-g.xyz[3*v+2];const k=g.xyz[3*v]<0?0:1;shifts[k]=Math.max(shifts[k],z);}
 assert.ok(shifts[0]>.15&&shifts[1]>.10,JSON.stringify(shifts));
 assert.deepEqual(g.xyz,xyz);assert.deepEqual(g.idx,idx);
});

function annularSolid(bore){
 const profile=bore?[[.42,-.8],[.42,-.14],[.57,-.075],[.72,0]]:[[.22,-.09],[.44,0]];
 for(let i=1;i<=13;i++)profile.push([profile[bore?3:1][0]+i*.19,0]);
 profile.push([profile.at(-1)[0],-.8]);
 const segments=16,xyz=[],idx=[];
 for(const [r,z] of profile)for(let k=0;k<segments;k++){
  const a=2*Math.PI*k/segments;xyz.push(r*Math.cos(a),r*Math.sin(a),z);
 }
 function bands(inner,outer){
  for(let k=0;k<segments;k++){
   const j=(k+1)%segments,a=inner+k,b=outer+k,c=outer+j,d=inner+j;
   idx.push(a,b,c,a,c,d);
  }
 }
 for(let r=1;r<profile.length;r++)bands((r-1)*segments,r*segments);
 const last=(profile.length-1)*segments;
 if(bore)bands(last,0);
 else{
  const top=xyz.length/3,base=top+1;xyz.push(0,0,-.18,0,0,-.8);
  for(let k=0;k<segments;k++){const j=(k+1)%segments;idx.push(top,k,j,base,last+j,last+k);}
 }
 return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}

test('retains a closed intentional through bore and a two-ring conical countersink',()=>{
 for(const g of [annularSolid(true),annularSolid(false)]){
  assert.ok(g.neighbors.every(f=>f>=0));
  for(const s of [1,2,3]){
   const plan=Auto.scan(g,{fillSensitivity:s});
   assert.equal(plan.stats.proposedVertices,0,'unrequested closed bore or conical profile at '+s);
  }
 }
});

test('retains sharp 40 degree grooves at three mesh angles, a blind flat-bottomed pocket and smooth curvature',()=>{
 const dx=x=>Math.abs(x),slope=Math.tan(40*Math.PI/180);
 const cases=[0,15,45].map(a=>{const t=a*Math.PI/180;return (x,y)=>-slope*Math.max(0,.35-dx(x*Math.cos(t)+y*Math.sin(t)));});
 cases.push((x,y)=>-.45*Math.min(1,Math.max(0,(1.2-Math.hypot(x,y))/.15)),
  (x,y)=>.018*(x*x+y*y),(x,y)=>-.45*Math.exp(-(x*x+y*y)/15),
  (x,y)=>x===0&&y===0?-.025:0);
 for(const fn of cases)assert.equal(Auto.scan(grid(fn),{fillSensitivity:3}).stats.proposedVertices,0,fn.toString());
});

test('higher sensitivities recover additional shallow basins while keeping the deeper sites',()=>{
 const g=grid((x,y)=>-pit(x+.85,y,.95,.74,.05)-pit(x-1.6,y-.7,.77,.61,.03));
 const sites=r=>[...r.fit.vertices].map((v,j)=>({x:g.xyz[3*v],dz:r.fit.positions[3*j+2]-g.xyz[3*v+2]}));
 const med=sites(run(g,2)),high=sites(run(g,3));
 assert.equal(run(g,1).fit.vertices.length,0);
 assert.ok(med.some(p=>p.x<0&&p.dz>.02));assert.ok(!med.some(p=>p.x>1));
 assert.ok(high.some(p=>p.x<0&&p.dz>.02));assert.ok(high.some(p=>p.x>1&&p.dz>.01));
});

test('protects both current and import colors and the geometrically split color seam',()=>{
 const g=grid((x,y)=>-pit(x,y,.9,.72,.35)-pit(x-4,y,.9,.72,.35));
 const opt={fillSensitivity:3},scan=Auto.scan(g,opt),flat=scan.faces.map(()=>0xcb7714);
 for(const key of ['original','current']){
  const colors=scan.faces.map(f=>g.idx.subarray(3*f,3*f+3).some(v=>g.xyz[3*v]<0)?0x22:0x11);
  const fit=Auto.repair(g,scan,{...opt,original:flat,current:flat,[key]:colors}).fit;
  assert.ok(fit.vertices.length>0);
  assert.ok([...fit.vertices].some(v=>g.xyz[3*v]>3));
  assert.ok(![...fit.vertices].some(v=>g.xyz[3*v]===0));
 }
 const xyz=Array.from(g.xyz),idx=g.idx.slice(),duplicates=new Map();
 for(let f=0;f<g.faces;f++){
  if(!idx.subarray(3*f,3*f+3).some(v=>g.xyz[3*v]>0))continue;
  for(let k=0;k<3;k++){
   const v=idx[3*f+k];if(g.xyz[3*v]!==0)continue;
   if(!duplicates.has(v)){duplicates.set(v,xyz.length/3);xyz.push(...g.xyz.subarray(3*v,3*v+3));}
   idx[3*f+k]=duplicates.get(v);
  }
 }
 const split=build({xyz:Float32Array.from(xyz),idx});
 const plan=Auto.scan(split,opt);
 assert.ok(plan.moves.size>0);
 for(const v of plan.moves.keys())assert.ok(split.xyz[3*v]>3,'only the intact fan away from the split may be displaced');
});

test('a close stationary face blocks the first basin without vetoing a separate crater',()=>{
 const g=grid((x,y)=>-pit(x,y,.95,.74,.40)-pit(x-4,y,.88,.70,.34));
 const xyz=Array.from(g.xyz),idx=Array.from(g.idx),first=xyz.length/3,center=32*65+32;
 for(const [x,y] of [[-.12,-.12],[.12,-.12],[.12,.12],[-.12,.12]])xyz.push(x,y,-.35);
 idx.push(first,first+1,first+2,first,first+2,first+3);
 const guarded=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)}),result=run(guarded,3);
 assert.ok(result.stats.wallBlocked>=1);assert.ok(!result.fit.vertices.includes(center));
 assert.ok([...result.fit.vertices].some(v=>guarded.xyz[3*v]>3.5));
 assert.ok([...result.fit.vertices].every(v=>v<first));
});

test('a pinched point between two closed fans remains stationary',()=>{
 const base=grid((x,y)=>-pit(x,y,.91,.74,.44)-pit(x-4,y,.88,.70,.34));
 // The tetrahedron touches the surface at exactly its lowest vertex. All
 // edges of each individual surface are reciprocal around this point.
 const baseCenter=32*65+32,first=base.vertices,xyz=Array.from(base.xyz),idx=Array.from(base.idx);
 xyz.push(.04,0,-.52,0,.04,-.52,-.04,-.03,-.52);
 idx.push(baseCenter,first,first+1,baseCenter,first+1,first+2,baseCenter,first+2,first,first,first+2,first+1);
 const g=build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
 const plan=Auto.scan(g,{fillSensitivity:3});
 assert.ok(!plan.moves.has(baseCenter));assert.ok(plan.moves.size>0);
});

test('combines a validated folded-pocket cap with a separate point repair and transfers both paint streams',()=>{
 const {foldedCrater}=require('./surface-folded-fixture.cjs');
 const {materialize}=require('../surface-rows-v214'),{g:a,selection,pocket}=foldedCrater();
 const b=grid((x,y)=>-.35*Math.exp(-12*(x*x+y*y)));
 const idx=Uint32Array.from([...a.idx,...b.idx.map(v=>v+a.vertices)]),xyz=new Float32Array(a.xyz.length+b.xyz.length);xyz.set(a.xyz);
 for(let i=0;i<b.xyz.length;i++)xyz[a.xyz.length+i]=b.xyz[i]+(i%3===0?32:0);
 const g=build({xyz,idx}),faces=Uint32Array.from({length:g.faces},(_,i)=>i),target=a.vertices+(b.vertices-1)/2;
 const goals=new Map([[target,[g.xyz[3*target],g.xyz[3*target+1],Math.fround(g.xyz[3*target+2]+.025)]],[0,[0,0,-.50]]]);
 const scan={moves:goals,faces,pockets:[{faces:Uint32Array.from(pocket),normal:[0,0,1],region:selection}],stats:{},options:{maxMove:1,sensitivity:3}};
 const opt={fillSensitivity:3,maxMove:1,current:faces.map(f=>f<a.faces?0x671107:0x1486b7),original:faces.map(f=>f<a.faces?0x88140a:0x21768d)};
 const result=Auto.repair(g,scan,opt);assert.equal(result.stats.pocketPatches,1);
 assert.deepEqual([...result.fit.vertices],[target]);assert.equal(result.stats.pocketProtectedVertices,1);
 assert.equal(result.fit.pocketBounds.length,6);assert.ok(result.fit.patch.replace.length>0);
 assert.equal(result.faces.length,new Set(result.faces).size);
 const chunk={local:0,n:faces.length,p:new Float32Array(g.faces*9),c:new Uint8Array(g.faces*9),original:new Uint8Array(g.faces*9)};
 for(const f of faces)for(let k=0;k<3;k++){
  const i=idx[3*f+k];chunk.p.set(xyz.subarray(3*i,3*i+3),9*f+3*k);
  for(const [array,col] of [[chunk.c,opt.current[f]],[chunk.original,opt.original[f]]])array.set([col>>16,(col>>8)&255,col&255],9*f+3*k);
 }
 const row=materialize({top:g,chunks:[chunk],part:0,label:'Mischfall'},result.faces,result.fit).get(chunk);
 const parents=new Map(),dropped=new Set(result.fit.patch.replace);
 for(const f of result.fit.patch.parents)parents.set(f,1+(parents.get(f)||0));
 let dest=0;
 for(const f of faces){
  for(let n=(dropped.has(f)?0:1)+(parents.get(f)||0);n-->0;dest++)
   for(const key of ['c','original'])assert.deepEqual(row[key].subarray(9*dest,9*dest+9),chunk[key].subarray(9*f,9*f+9));
 }
 assert.equal(row.p.length,9*dest);
 for(const stream of ['current','original']){
  const color=opt[stream].slice();color[pocket[0]]=0xffffffff;
  const blocked=Auto.repair(g,scan,{...opt,[stream]:color});
  assert.equal(blocked.stats.pocketPatches,0);assert.ok(blocked.fit.vertices.includes(target));
 }
});

test('fill strength controls actual geometry independently of reconstruction and scan reuse',()=>{
 const g=grid((x,y)=>-.47*pit(x,y,.93,.73,1));
 const plan=fill=>{
  const opt={fillSensitivity:3,maxMove:1,toolStrengths:{fill,reconstruct:0,remove:0,smooth:0}};
  const scan=Auto.scan(g,opt),colors=scan.faces.map(()=>7);
  return {fit:Auto.repair(g,scan,{...opt,current:colors,original:colors}).fit,scan,opt,colors};
 };
 const off=plan(0),weak=plan(.25),full=plan(1);
 assert.equal(off.fit.vertices.length,0);
 const peak=(g.vertices-1)/2;
 const delta=fit=>fit.positions[3*fit.vertices.indexOf(peak)+2]-g.xyz[3*peak+2];
 assert.ok(delta(weak.fit)>0&&delta(weak.fit)<.6*delta(full.fit));
 assert.equal(full.fit.patch,undefined);
 assert.throws(()=>Auto.repair(g,full.scan,{...weak.opt,current:full.colors,original:full.colors}),/gleichen Berechnung/);
});

test('folded geometry is retained when the reconstruction slider is off or below the required displacement',()=>{
 const {closedFoldedCrater}=require('./surface-folded-fixture.cjs'),g=closedFoldedCrater(21);
 function plan(reconstruct){
  const opt={maxMove:1,fillSensitivity:3,toolStrengths:{fill:0,smooth:0,remove:0,reconstruct}};
  const scan=Auto.scan(g,opt),colors=scan.faces.map(()=>11);
  return Auto.repair(g,scan,{...opt,current:colors,original:colors}).fit;
 }
 assert.equal(plan(0).patch,undefined);
 assert.equal(plan(.10).patch,undefined);
 const full=plan(1);
 assert.ok(full.patch.replace.length>0);
 assert.equal(full.vertices.length,0);
});
