/* Reproducible large fixture; run explicitly with node tests/surface-large-v214.cjs.
   Process peak includes the generated original mesh, JS runtime, scratch, and BVH. */
'use strict';
const assert=require('node:assert/strict'),A=require('../surface-analysis-v214.js');
const n=1024,columns=1024;
const xyz=new Float32Array((columns+1)*n*3),idx=new Uint32Array(6*columns*n);
for(let x=0;x<=columns;x++)for(let a=0;a<n;a++){
  const i=3*(x*n+a),theta=2*Math.PI*a/n;
  xyz[i]=x/32;xyz[i+1]=Math.cos(theta)*5;xyz[i+2]=Math.sin(theta)*5;
  if(x===columns)continue;
  const j=x*n+a,k=x*n+(a+1)%n,o=6*j;
  idx[o]=j;idx[o+1]=k;idx[o+2]=k+n;idx[o+3]=j;idx[o+4]=k+n;idx[o+5]=j+n;
}
const t=performance.now(),g=A.build({xyz,idx}),t1=performance.now();
const seed=columns*n,s=A.select(g,{seed,radius:.3,sensitivity:.5});
assert(s.faces.length>30);
const findings=A.analyze(g,s.faces),t2=performance.now();
for(const k of ['open','crater','bump','intersection','nonmanifold']){
  assert.equal(findings.kinds.find(kind=>kind.key===k).count,0);
}
assert.equal(findings.spatialExamined,s.faces.length);
const full=A.analyze(g),end=performance.now();
assert.equal(full.kinds.find(k=>k.key==='regular').count,2048);
assert.equal(full.kinds.find(k=>k.key==='open').count,2048);
console.log(JSON.stringify({triangles:g.faces,vertices:g.vertices,selected:s.faces.length,
  localSpatial:findings.spatialExamined,fullSpatial:full.spatialExamined,
  buildMs:Math.round(t1-t),localMs:Math.round(t2-t1),fullMs:Math.round(end-t2),
  maxRSSKiB:process.resourceUsage().maxRSS,node:process.version,platform:process.platform},null,2));
