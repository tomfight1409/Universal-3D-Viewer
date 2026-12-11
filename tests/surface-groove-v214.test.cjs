const test=require('node:test');
const assert=require('node:assert/strict');
const {build}=require('../surface-analysis-v214');
const {closedFoldedCrater}=require('./surface-folded-fixture.cjs');
const {find}=require('../surface-pockets-v214');
const {region}=require('../surface-groove-v214');
const {rebuildPockets,rebuildPocketAndGroove}=require('../surface-round-v214');
const {validateReplacement}=require('../surface-remesh-v214');
const {rayTriangle}=require('../surface-spatial-v214');

function fixture(){
 const initial=closedFoldedCrater(),xyz=initial.xyz.slice(),angle=-.7;
 // A shallow neighboring lobe crosses part of the jagged mouth. The
 // opposite side of the solid is kept at its original thickness.
 for(let v=0;v<initial.vertices-20;v++){
  const x=xyz[3*v],y=xyz[3*v+1],u=x*Math.cos(angle)+y*Math.sin(angle),w=-x*Math.sin(angle)+y*Math.cos(angle);
  xyz[3*v+2]-=.05*Math.max(0,1-((u-.42)/.25)**2-(w/.25)**2)**1.5;
 }
 const g=build({xyz,idx:initial.idx}),pocket=find(g,{fillSensitivity:3}).pockets[0];
 const faces=region(g,pocket),current=faces.map(()=>7),original=faces.map(()=>15);
 const options={maxMove:1,strength:1,fillSensitivity:3,current,original,pockets:[{...pocket,baseRegion:pocket.region,region:faces}]};
 return {g,pocket,faces,options};
}
function sample(fit,g){
 const removed=new Set(fit.patch.replace),tri=[];
 for(let f=0;f<g.faces;f++)if(!removed.has(f)){
  tri.push(Array.from(g.idx.subarray(3*f,3*f+3),v=>g.xyz.subarray(3*v,3*v+3)));
 }
 const p=fit.patch.positions;
 for(let i=0;i<p.length;i+=9)tri.push([p.subarray(i,i+3),p.subarray(i+3,i+6),p.subarray(i+6,i+9)]);
 const out=[];
 for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){
  const origin=[.05*i,.05*j,1],hit=Math.min(...tri.map(t=>rayTriangle(origin,[0,0,-1],t)));
  out.push(1-hit);
 }
 return out;
}

test('reconstructs a neighboring lobe from its stationary shoulders, while retaining the approved pocket',()=>{
 const {g,faces,options}=fixture();
 const fit=rebuildPocketAndGroove(g,faces,options);
 assert.equal(fit.stats.groovePatches,1);
 const baseline=fit.baselineFit,prior=new Set(baseline.patch.replace),after=new Set(fit.patch.replace);
 assert.ok(after.size>prior.size);assert.ok([...prior].every(f=>after.has(f)));
 validateReplacement(g,faces,fit,options);
 const old=sample(baseline,g),next=sample(fit,g);
 const improvements=next.map((z,i)=>Math.abs(old[i])-Math.abs(z));
 assert.ok(improvements.filter(d=>d>.002).length>=4);
 assert.ok(Math.max(...improvements)>.008);
});
test('retains the original approved proposal at zero extension strength or a protected flank',()=>{
 const {g,pocket,faces,options}=fixture();
 const base=rebuildPockets(g,pocket.region,{...options,current:pocket.region.map(()=>7),original:pocket.region.map(()=>15),pockets:[pocket]});
 const zero=rebuildPocketAndGroove(g,faces,{...options,toolStrengths:{reconstruct:0}});
 assert.deepEqual(zero.patch,base.patch);
 const expanded=rebuildPocketAndGroove(g,faces,options),approved=new Set(base.patch.replace),wider=new Set(expanded.patch.replace);
 const material=faces.map(f=>wider.has(f)&&!approved.has(f)?22:15);
 const protectedFit=rebuildPocketAndGroove(g,faces,{...options,original:material});
 if(protectedFit)for(const f of protectedFit.patch.replace){
  assert.ok(!wider.has(f)||approved.has(f),'preserve the import-color change beyond the original footprint');
 }
});
