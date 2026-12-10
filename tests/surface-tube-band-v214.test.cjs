const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../surface-analysis-v214.js'),Band=require('../surface-tube-band-v214.js');
const S=require('../surface-spatial-v214.js');
function tube({extra=false,open=false}={}){
 const xyz=[],idx=[],roi=[],rows=60,cols=48;
 for(let i=0;i<rows;i++){
   const k=(i-30)/30,t=k*.35,c=[16*(1-Math.cos(t)),0,16*Math.sin(t)];
   for(let j=0;j<cols;j++){
     const a=j*2*Math.PI/cols,l=Math.min(Math.abs(j-18),cols-Math.abs(j-18))/4;
     const hole=.22*Math.max(0,1-l*l-((i-28)/4)**2)**2;
     const r=(.95+.10*k)*(1-hole);
     xyz.push(c[0]+r*1.12*Math.cos(a)*Math.cos(t),r*Math.sin(a),c[2]-r*1.12*Math.cos(a)*Math.sin(t));
   }
 }
 for(let i=0;i<rows-1;i++)for(let j=0;j<cols;j++){
   if(open&&i===28&&j===17)continue;
   const a=i*cols+j,b=i*cols+(j+1)%cols;
   if(i>=9&&i<49)roi.push(idx.length/3,idx.length/3+1);
   idx.push(a,b,b+cols,a,b+cols,a+cols);
 }
 if(extra){
   // A narrow radial fin cuts through the removed band. The old geometry may
   // already intersect it, but a proposal is refused if its new skin intersects.
   const n=xyz.length/3;xyz.push(.4,.1,-.4,1.8,.1,-.4,1.8,.1,.4);idx.push(n,n+1,n+2);
 }
 const mesh=A.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)}),faces=Uint32Array.from(roi);
 const options={tool:'tube-band',strength:1,maxMove:.35,targetSize:.17,
   current:faces.map(()=>0x557799),original:faces.map(()=>0x558877),edgeProtection:true,wallProtection:true};
 return {mesh,faces,options,cols,rows};
}
function write(mesh,patch){
 let xyz=[],idx=[],map=new Map(),replace=new Set(patch.replace);
 function tri(points){
   for(const p of points){const k=p.join(',');if(!map.has(k)){map.set(k,xyz.length/3);xyz.push(...p);}idx.push(map.get(k));}
 }
 for(let f=0;f<mesh.faces;f++)if(!replace.has(f))tri(S.points(mesh,f));
 for(let k=0;k<patch.positions.length;k+=9)tri([0,3,6].map(j=>Array.from(patch.positions.subarray(k+j,k+j+3))));
 return A.build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
test('Closed curved and tapered elliptical wall strip gets replacement topology with two intact seams and measured crater reduction',()=>{
 const {mesh,faces,options}=tube(),res=Band.rebuild(mesh,faces,options);
 assert(res.patch,res.reason);
 const {patch}=res,selected=new Set(faces),replaced=new Set(patch.replace);
 assert(replaced.size>100&&replaced.size<faces.length&&patch.parents.length>100);
 assert(patch.parents.every(f=>replaced.has(f))&&patch.replace.every(f=>selected.has(f)));
 assert(res.stats.maxDisplacement>.05&&res.stats.maxDisplacement<=options.maxMove);
 assert(Number.isFinite(res.stats.maxGaugeChange)&&res.stats.maxGaugeChange<=.02);
 const after=write(mesh,patch);
 assert.equal(after.faces,mesh.faces-replaced.size+patch.parents.length);
 const bad=g=>Array.from(g.neighbors).reduce((c,v)=>{if(v===-1)c[0]++;else if(v<0)c[1]++;return c;},[0,0]);
 assert.deepEqual(bad(after),bad(mesh));assert(after.areas.every(a=>a>0));
 const theta=18*2*Math.PI/48,t=(28-30)/30*.35,dir=[Math.cos(theta)*Math.cos(t),Math.sin(theta),-Math.cos(theta)*Math.sin(t)];
 const origin=[16*(1-Math.cos(t)),0,16*Math.sin(t)];
 function depth(mesh){
   let best=Infinity;
   S.queryGroup(mesh,[-3,-3,-1.2,3,3,1.2],f=>{best=Math.min(best,S.rayTriangle(origin,dir,S.points(mesh,f)));});
   return best;
 }
 assert(depth(after)>depth(mesh)+.08,'radial extent at deepest original crater');
 // Compare major/minor calipers independently at the crater's station,
 // using actual triangle/plane cuts including the transition faces.
 function widths(g){
   const n=[Math.sin(t),0,Math.cos(t)],u=[Math.cos(t),0,-Math.sin(t)];
   const dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0),x=[],y=[];
   for(let f=0;f<g.faces;f++){
     const points=S.points(g,f).map(p=>p.map((v,k)=>v-origin[k]));
     for(let k=0;k<3;k++){
       const a=points[k],b=points[(k+1)%3],h=dot(a,n),j=dot(b,n);
       if((h<0)===(j<0))continue;
       const p=a.map((v,k)=>v+h/(h-j)*(b[k]-v));x.push(dot(p,u));y.push(p[1]);
     }
   }
   return [Math.max(...x)-Math.min(...x),Math.max(...y)-Math.min(...y)];
 }
 const beforeWidths=widths(mesh),afterWidths=widths(after);
 assert(afterWidths.every((w,k)=>Math.abs(w/beforeWidths[k]-1)<.02));
});
test('Reject mixed color, incomplete circumference, real openings, movement cap and nearby crossing sheet',()=>{
 const {mesh,faces,options}=tube();
 const mixed=options.current.slice();mixed[70]++;
 assert.match(Band.rebuild(mesh,faces,{...options,current:mixed}).reason,/Farb/);
 const partial=faces.filter(f=>f%96>25);
 assert(!Band.rebuild(mesh,partial,{...options,current:partial.map(()=>1),original:partial.map(()=>2)}).patch);
 const open=tube({open:true});assert(!Band.rebuild(open.mesh,open.faces,open.options).patch);
 assert(!Band.rebuild(mesh,faces,{...options,maxMove:.002}).patch);
 const extra=tube({extra:true});assert(!Band.rebuild(extra.mesh,extra.faces,extra.options).patch);
});
test('Reject a disconnected tip touching exactly one interior point of a replacement triangle',()=>{
 const {mesh,faces,options}=tube(),res=Band.rebuild(mesh,faces,options);
 assert(res.patch,res.reason);
 // A dyadic barycentric point makes the zero-distance contact exact even
 // after the synthetic strut's coordinates are stored as Float32.
 const p=res.patch.positions;
 let tip,n,side;
 for(let offset=0;offset<p.length&&!tip;offset+=9){
   const [a,b,c]=[0,3,6].map(k=>p.subarray(offset+k,offset+k+3));
   if(Math.abs(a[2])>.5)continue;
   const center=[0,1,2].map(k=>(2*a[k]+b[k]+c[k])/4);
   if(!center.every(x=>Math.fround(x)===x))continue;
   const ab=[0,1,2].map(k=>b[k]-a[k]),ac=[0,1,2].map(k=>c[k]-a[k]);
   const cross=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
   tip=center;n=cross.map(x=>x/Math.hypot(...cross));side=ab.map(x=>x/Math.hypot(...ab));
 }
 assert(tip,'fixture contains an exact representable interior witness');
 const xyz=new Float32Array(mesh.xyz.length+9);xyz.set(mesh.xyz);
 const strut=[tip,...[-1,1].map(s=>tip.map((x,k)=>x+.10*n[k]+s*.02*side[k]))];
 xyz.set(strut.flat(),mesh.xyz.length);
 const idx=new Uint32Array(mesh.idx.length+3);idx.set(mesh.idx);
 idx.set([mesh.vertices,mesh.vertices+1,mesh.vertices+2],mesh.idx.length);
 const touched=A.build({xyz,idx}),result=Band.rebuild(touched,faces,{...options,wallProtection:false});
 assert(!result.patch);
 assert.match(result.reason,/Bestand/);
});
