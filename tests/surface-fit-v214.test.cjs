const test=require('node:test');
const assert=require('node:assert/strict');
const {preview}=require('../surface-fit-v214.js');

function grid(rows,cols,point,options={}) {
 const xyz=[],idx=[],roi=[],wrap=!!options.wrap;
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++)xyz.push(...point(i,j));
 for(let i=0;i<rows-1;i++)for(let j=0;j<(wrap?cols:cols-1);j++){
  const a=i*cols+j,b=i*cols+(j+1)%cols,c=b+cols,d=a+cols;
  if(options.omit?.(i,j))continue;
  if(options.select?.(i,j))roi.push(idx.length/3,idx.length/3+1);
  idx.push(a,b,d,b,c,d);
 }
 return {xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx),roi:Uint32Array.from(roi)};
}
const taper=(i,j,c,d,r)=>Math.max(0,1-((i-c)**2+(j-d)**2)/r**2)**2;
function point(mesh,i) {return Array.from(mesh.xyz.subarray(i*3,i*3+3));}
function validate(mesh,res) {
 const write=new Map([...res.vertices].map((v,j)=>[v,Array.from(res.positions.subarray(j*3,j*3+3))]));
 const selected=new Set(mesh.roi);
 for(let i=0;i<mesh.idx.length;i+=3) if(!selected.has(i/3)) for(let j=0;j<3;j++)assert.ok(!write.has(mesh.idx[i+j]),'outside ROI moved');
 for(const v of res.zones.fixed)assert.ok(!write.has(v),'fixed boundary moved');
 return id=>write.get(id)||point(mesh,id);
}
test('plane with multiple depressions, separate protrusion and locked color seam',()=>{
 const n=31;
 const mesh=grid(n,n,(i,j)=>[j/2,i/2,-0.8*taper(i,j,14,12,4)-0.55*taper(i,j,16,19,3)+0.4*taper(i,j,10,19,2)],
  {select:(i,j)=>i>=6&&i<24&&j>=5&&j<25});
 const input=mesh.xyz.slice(),locked=Uint32Array.from({length:n},(_,i)=>i*n+11);
 const res=preview(mesh,mesh.roi,{tool:'fill',strength:1,maxMove:1,lockedVertices:locked});
 assert.equal(res.shape,'Ebene');assert.ok(res.vertices.length>5);
 const after=validate(mesh,res);
 // One locked color seam crosses this depression. Filling its center all the
 // way would leave a sharp ridge along the immobilized points.
 assert.ok(after(14*n+12)[2]>point(mesh,14*n+12)[2]);
 assert.ok(res.stats.angles.p95After<=res.stats.angles.p95Before+.5);
 const unrestricted=preview(mesh,mesh.roi,{tool:'fill',strength:1,maxMove:1});
 assert.ok(Math.abs(validate(mesh,unrestricted)(14*n+12)[2])<.0001);
 assert.ok(Math.abs(after(16*n+19)[2])<0.0001);
 assert.deepEqual(after(10*n+19),point(mesh,10*n+19));
 for(const v of locked)assert.deepEqual(after(v),point(mesh,v));
 assert.deepEqual(mesh.xyz,input);
 const rem=preview(mesh,mesh.roi,{tool:'remove',strength:1,maxMove:.11});
 assert.ok(rem.stats.maxDisplacement<=.11);
 const removed=validate(mesh,rem);
 assert.ok(removed(10*n+19)[2]<0.301);
 assert.deepEqual(removed(14*n+12),point(mesh,14*n+12));
});
function tube(bend=0,withNeighbor=false) {
 const rows=49,cols=80,R=5;
 const path=i=>{
  const a=bend*(i-24)/24;
  return {x:bend?24/bend*(1-Math.cos(a)):0,z:bend?24/bend*Math.sin(a):i-24,a};
 };
 function surface(i,j){
  const c=path(i),theta=(j-40)*Math.PI*2/cols;
  const r=R-.85*taper(i,j,24,40,4)-.52*taper(i,j,27,34,2.4);
  return [c.x+r*Math.cos(theta)*Math.cos(c.a),r*Math.sin(theta),c.z-r*Math.cos(theta)*Math.sin(c.a)];
 }
 const mesh=grid(rows,cols,surface,{wrap:true,select:(i,j)=>i>=17&&i<32&&j>=30&&j<50});
 if(withNeighbor) {
  const full=mesh.xyz.length,offset=full/3,second=mesh.xyz.slice();
  for(let k=0;k<full;k+=3)second[k]+=10.3;
  const both=new Float32Array(full*2);both.set(mesh.xyz);both.set(second,full);mesh.xyz=both;
  const idx=new Uint32Array(mesh.idx.length*2);idx.set(mesh.idx);idx.set(mesh.idx.map(x=>x+offset),mesh.idx.length);mesh.idx=idx;
 }
 return {mesh,R,rows,cols,path};
}
for(const [bend,neighbor] of [[0,false],[.46,false],[0,true]]){
 test('cratered tube '+JSON.stringify({bend,neighbor})+' preserves other faces and tube gauge',()=>{
  const {mesh,R,cols}=tube(bend,neighbor);
  const res=preview(mesh,mesh.roi,{tool:'fill',strength:1,maxMove:1});
  assert.ok(res.vertices.length>8,JSON.stringify(res.stats)+res.reason);
  const after=validate(mesh,res),v=24*cols+40,depth0=R-point(mesh,v)[0],depth1=R-after(v)[0];
  assert.ok(depth1<0.3*depth0 && depth1>-.22,JSON.stringify({depth0,depth1}));
 });
}
test('thin plate facing another sheet vetoes removal toward that sheet',()=>{
 const mesh=grid(15,15,(i,j)=>[j,i,.24*taper(i,j,7,7,2)],{select:(i,j)=>i>=3&&i<11&&j>=3&&j<11});
 const n=mesh.xyz.length/3,back=mesh.xyz.slice();
 for(let i=2;i<back.length;i+=3)back[i]-=.08;
 const coords=new Float32Array(mesh.xyz.length*2);coords.set(mesh.xyz);coords.set(back,mesh.xyz.length);
 const faces=new Uint32Array(mesh.idx.length*2);faces.set(mesh.idx);faces.set(mesh.idx.map(x=>x+n),mesh.idx.length);
 mesh.xyz=coords;mesh.idx=faces;
 const out=preview(mesh,mesh.roi,{tool:'remove',strength:1,maxMove:1});
 assert.ok(out.stats.wallBlocked>0);
 assert.deepEqual(validate(mesh,out)(7*15+7),point(mesh,7*15+7));
});
test('small bump smooths, repair refuses an unsupported isolated triangle',()=>{
 const mesh=grid(15,15,(i,j)=>[j,i,.15*taper(i,j,7,7,2)],{select:(i,j)=>i>=3&&i<11&&j>=3&&j<11});
 const out=preview(mesh,mesh.roi,{tool:'smooth',strength:1,maxMove:1});
 assert.ok(Math.abs(validate(mesh,out)(7*15+7)[2]-.075)<1e-4);
 const empty=preview(mesh,new Uint32Array([0]),{tool:'fill'});
 assert.equal(empty.vertices.length,0);assert.match(empty.reason,/fixierten Rand.*geschützten Kanten/);assert.equal(empty.reasonCode,'fixed');
});
test('full bent tube, healed cross sections follow the curved axis and varying radius',()=>{
 const rows=49,cols=80,R=4;
 const geometry=(i,j,damaged)=>{
  const a=.52*(i-24)/24,t=(j-40)*Math.PI*2/cols;
  const nominal=R+.015*(i-24);
  const r=nominal-(damaged?.72*taper(i,j,24,40,4):0);
  return [24/.52*(1-Math.cos(a))+r*Math.cos(t)*Math.cos(a),r*Math.sin(t),24/.52*Math.sin(a)-r*Math.cos(t)*Math.sin(a)];
 };
 const mesh=grid(rows,cols,(i,j)=>geometry(i,j,true),{wrap:true,select:(i,j)=>i>=6&&i<42});
 const out=preview(mesh,mesh.roi,{tool:'tube',strength:1,maxMove:1});
 assert.ok(out.vertices.length>5,out.reason);
 const after=validate(mesh,out),wanted=geometry(24,40,false),old=point(mesh,24*cols+40),healed=after(24*cols+40);
 assert.ok(Math.hypot(...healed.map((x,i)=>x-wanted[i]))<.12,JSON.stringify({old,healed,wanted}));
 assert.ok(out.shape.includes('Querschnitt'));
});
test('sphere with bump and crater: robust sphere from exterior, signed repairs',()=>{
 const rows=41,cols=80,r=3;
 const mesh=grid(rows,cols,(i,j)=>{
  const p=.25+2.6*i/(rows-1),t=j*2*Math.PI/cols;
  const rad=r-.4*taper(i,j,19,40,3)+.3*taper(i,j,22,44,2);
  return [rad*Math.sin(p)*Math.cos(t),rad*Math.sin(p)*Math.sin(t),-rad*Math.cos(p)];
 },{wrap:true,select:(i,j)=>i>=12&&i<28&&j>=31&&j<50});
 for(const [tool,i,j] of [['fill',19,40],['remove',22,44]]){
  const out=preview(mesh,mesh.roi,{tool,strength:1,maxMove:.6});
  assert.equal(out.shape,'Kugelfläche');const after=validate(mesh,out);
  const depthBefore=Math.abs(Math.hypot(...point(mesh,i*cols+j))-r);
  assert.ok(Math.abs(Math.hypot(...after(i*cols+j))-r)<depthBefore-.01,JSON.stringify(out.stats));
  assert.ok(out.stats.angles.p95After<=out.stats.angles.p95Before+.5);
 }
 const combined=preview(mesh,mesh.roi,{tool:'reconstruct',strength:1,maxMove:.6});
 const healed=validate(mesh,combined);
 for(const [i,j] of [[19,40],[22,44]]) {
  assert.ok(Math.abs(Math.hypot(...healed(i*cols+j))-r)<.01);
 }
});
test('fitted conical surface retains axial taper',()=>{
 const rows=35,cols=64;
 const mesh=grid(rows,cols,(i,j)=>{
  const r=4+.06*i-.5*taper(i,j,17,32,3),t=j*2*Math.PI/cols;
  return [r*Math.cos(t),r*Math.sin(t),i*.5];
 },{wrap:true,select:(i,j)=>i>=10&&i<25&&j>=20&&j<44});
 const out=preview(mesh,mesh.roi,{tool:'fill',strength:1,maxMove:1});
 assert.equal(out.shape,'Konische Fläche');const p=validate(mesh,out)(17*cols+32);
 assert.ok(Math.abs(Math.hypot(p[0],p[1])-(4+.06*17))<.02);
});
test('closed sphere patch: volume recovery, winding and triangulation through reconstruction projection',()=>{
 const rows=40,cols=72,r=4,p=[],idx=[],roi=[];
 const v=(i,j)=>(i-1)*cols+(j+cols)%cols;
 for(let i=1;i<rows;i++)for(let j=0;j<cols;j++){
  const phi=Math.PI*i/rows,t=2*Math.PI*j/cols,s=r-.55*taper(i,j,20,36,3);
  p.push(s*Math.sin(phi)*Math.cos(t),s*Math.sin(phi)*Math.sin(t),-s*Math.cos(phi));
 }
 for(let i=1;i<rows-1;i++)for(let j=0;j<cols;j++){
  if(i>=14&&i<27&&j>=29&&j<44)roi.push(idx.length/3,idx.length/3+1);
  idx.push(v(i,j),v(i,j+1),v(i+1,j),v(i,j+1),v(i+1,j+1),v(i+1,j));
 }
 const bottom=p.length/3,top=bottom+1;p.push(0,0,-r,0,0,r);
 for(let j=0;j<cols;j++)idx.push(bottom,v(1,j+1),v(1,j),top,v(rows-1,j),v(rows-1,j+1));
 const mesh={xyz:Float32Array.from(p),idx:Uint32Array.from(idx),roi:Uint32Array.from(roi)};
 const res=preview(mesh,mesh.roi,{tool:'reconstruct',maxMove:1,strength:1});
 const after=validate(mesh,res),before=v=>point(mesh,v);
 function metrics(read){
  let vol=0,minQuality=1,errors=0;
  const ab=new Map(),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  for(let i=0;i<idx.length;i+=3){
   const ids=idx.slice(i,i+3),[a,b,c]=ids.map(read);
   let lengths=0;for(let j=0;j<3;j++){
    const u=ids[j],w=ids[(j+1)%3],key=Math.min(u,w)+':'+Math.max(u,w);
    const acc=ab.get(key)||[0,0];acc[0]++;acc[1]+=u<w?1:-1;ab.set(key,acc);
    lengths+=read(u).reduce((s,x,k)=>s+(x-read(w)[k])**2,0);
   }
   const n=cross(b.map((x,j)=>x-a[j]),c.map((x,j)=>x-a[j]));
   const h=a.reduce((s,x,j)=>s+x*n[j],0);vol+=h/6;if(h<=0)errors++;
   minQuality=Math.min(minQuality,2*Math.sqrt(3)*Math.hypot(...n)/lengths);
  }
  return {vol,errors,minQuality,badEdges:[...ab.values()].filter(([count,sum])=>count!==2||sum!==0).length};
 }
 const pre=metrics(before),post=metrics(after);
 const reference=metrics(id=>{const a=before(id),l=Math.hypot(...a);return a.map(x=>r*x/l);});
 assert.equal(post.errors,0);assert.equal(post.badEdges,0);assert.ok(post.minQuality>0.1);
 assert.ok(post.vol>pre.vol);assert.ok(Math.abs(post.vol-reference.vol)<.02);
 assert.ok(Math.abs(Math.hypot(...after(v(20,36)))-r)<.01);
 if(process.env.REPAIR_METRICS)console.log(JSON.stringify({fixture:'closed-sphere',faces:idx.length/3,pre,post,reference,stats:res.stats}));
});
test('every triangle displayed as fixed remains identical, including its interior corner',()=>{
 const A=require('../surface-analysis-v214.js'),n=25,selected=(i,j)=>i>=5&&i<19&&j>=5&&j<19;
 const mesh=grid(n,n,(i,j)=>[j,i,-.75*taper(i,j,7,9,2.1)-.5*taper(i,j,12,12,2.1)],{select:selected});
 const prepared=A.build(mesh),out=preview(prepared,mesh.roi,{tool:'fill',maxMove:1,strength:1});
 assert.ok(out.vertices.length>0);
 const moved=new Set(out.vertices);
 for(const face of A.zones(prepared,mesh.roi).fixed)for(let k=0;k<3;k++)assert.ok(!moved.has(mesh.idx[3*face+k]));
});
test('oval bent tube keeps both section axes and the neighboring tube during crater reconstruction',()=>{
 const rows=49,cols=80;
 function surface(i,j,nominal=false){
  const a=.52*(i-24)/24,t=(j-40)*Math.PI*2/cols;
  const rx=4.4+.006*(i-24),ry=3.55+.004*(i-24),dent=nominal?0:.65*taper(i,j,24,40,4);
  return [24/.52*(1-Math.cos(a))+(rx-dent)*Math.cos(t)*Math.cos(a),
   (ry-dent)*Math.sin(t),24/.52*Math.sin(a)-(rx-dent)*Math.cos(t)*Math.sin(a)];
 }
 const mesh=grid(rows,cols,(i,j)=>surface(i,j),{wrap:true,select:i=>i>=6&&i<42});
 const other=grid(rows,cols,(i,j)=>{const p=surface(i,j,true);p[1]+=7.55;return p;},{wrap:true});
 const length=mesh.xyz.length,idxLength=mesh.idx.length,xyz=new Float32Array(length*2),idx=new Uint32Array(idxLength*2);
 xyz.set(mesh.xyz);xyz.set(other.xyz,length);idx.set(mesh.idx);idx.set(other.idx.map(i=>i+length/3),idxLength);
 mesh.xyz=xyz;mesh.idx=idx;
 const out=preview(mesh,mesh.roi,{tool:'tube',maxMove:1,strength:1}),after=validate(mesh,out);
 assert.ok(out.vertices.length>5,out.reason);
 assert.ok(Math.abs(after(24*cols+40)[0]-surface(24,40,true)[0])<.025);
 const rot=i=>[(Math.cos(.52*(i-24)/24)),0,-Math.sin(.52*(i-24)/24)];
 const project=(p,d)=>p.reduce((sum,x,i)=>sum+x*d[i],0);
 for(const i of [13,20,24,28,35]){
  const p=j=>after(i*cols+j);
  const xDiameter=project(p(40),rot(i))-project(p(0),rot(i));
  const yDiameter=p(60)[1]-p(20)[1];
  assert.ok(Math.abs(xDiameter-2*(4.4+.006*(i-24)))<.03);
  assert.ok(Math.abs(yDiameter-2*(3.55+.004*(i-24)))<.03);
  const gap=after(length/3+i*cols+20)[1]-p(60)[1];
  assert.ok(Math.abs(gap-(7.55-2*(3.55+.004*(i-24))))<.03);
 }
 // An occluded half of the same topologically connected tube must not be used
 // as evidence of its entire section, even with an adjacent complete shell.
 const side=mesh.roi.filter(f=>{let j=Math.floor(f/2)%cols;return j>28&&j<50;});
 const refused=preview(mesh,side,{tool:'tube',maxMove:1,strength:1});
 assert.equal(refused.vertices.length,0);
});

test('large one-sided mixed brush selection fills supported craters and fixes its aperture, shoulder and reverse side',()=>{
 const rows=94,cols=108,axisRadius=8,centerI=(rows-1)/2;
 const pits=[[28,51,.27,3],[48,61,.19,2.7]];
 function profile(i,j,damaged){
  const a=2.35*(i-centerI)/(rows-1),theta=2*Math.PI*(j-54)/cols;
  // The sharp raised mounting collar, aperture and bent portion deliberately
  // make a single exterior-collar fit inappropriate for the whole brush mask.
  const r=2.1+.08*Math.sin(i/15)+(i>=65?1.15:0)
   -.45*taper(i,j,76,58,8.5)
   -(damaged?pits.reduce((d,[x,y,h,r])=>d+h*taper(i,j,x,y,r),0):0);
  return [axisRadius*(1-Math.cos(a))+r*Math.cos(theta)*Math.cos(a),r*Math.sin(theta),
   axisRadius*Math.sin(a)-r*Math.cos(theta)*Math.sin(a)];
 }
 const options={wrap:true,select:(i,j)=>i>=6&&i<87&&j>=30&&j<78,
  omit:(i,j)=>i>=36&&i<41&&j>=46&&j<52};
 const mesh=grid(rows,cols,(i,j)=>profile(i,j,true),options);
 assert.ok(mesh.roi.length>6000);
 const locked=Uint32Array.from({length:rows},(_,i)=>i*cols+40);
 const events=[],result=preview(mesh,mesh.roi,{tool:'fill',strength:1,maxMove:.27,lockedVertices:locked},
  (fraction,stage)=>events.push({fraction,stage}));
 assert.ok(result.stats.localChartsAccepted>0,result.shape+' '+JSON.stringify(result.stats));
 assert.ok(result.stats.localFixedVertices>1000);
 assert.ok(events.every((e,k)=>e.stage&&(!k||events[k-1].fraction<e.fraction)));
 assert.equal(events.at(-1).fraction,1);
 const after=validate(mesh,result),distance=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
 for(const [i,j,depth] of pits){
  const finalDepth=distance(after(i*cols+j),profile(i,j,false));
  assert.ok(finalDepth<.70*depth,JSON.stringify({i,j,depth,finalDepth}));
 }
 for(const v of result.vertices){
  const i=Math.floor(v/cols),j=v%cols;
  assert.ok(pits.some(([a,b,h,r])=>Math.hypot(i-a,j-b)<r),`moved healthy (${i}, ${j})`);
 }
 for(const v of locked)assert.deepEqual(after(v),point(mesh,v));
 assert.ok(result.stats.angles.p95After<=result.stats.angles.p95Before+.5);
 const clean=grid(rows,cols,(i,j)=>profile(i,j,false),options);
 const unchanged=preview(clean,clean.roi,{tool:'fill',maxMove:.27});
 assert.equal(unchanged.vertices.length,0,'smooth tube, collar and aperture have no fill deficit');
 // Continuous manufactured groove with a rounded bottom along the tube.
 const groove=grid(rows,cols,(i,j)=>{
  const p=profile(i,j,false),a=2.35*(i-centerI)/(rows-1),t=2*Math.PI*(j-54)/cols;
  const d=.12*Math.max(0,1-((j-48)/3.3)**2)**2;
  return [p[0]-d*Math.cos(t)*Math.cos(a),p[1]-d*Math.sin(t),p[2]+d*Math.cos(t)*Math.sin(a)];
 },options);
 assert.equal(preview(groove,groove.roi,{tool:'fill',maxMove:.27}).vertices.length,0,'regular channel stays open');
 // A faceted V-channel and a conical countersink around an actual opening.
 const hole=(i,j)=>Math.hypot(i+.5-48,j+.5-60)<2.4;
 const machined=grid(rows,cols,(i,j)=>{
  const p=profile(i,j,false),a=2.35*(i-centerI)/(rows-1),t=2*Math.PI*(j-54)/cols;
  const countersink=.38*Math.max(0,1-Math.hypot(i-48,j-60)/6);
  const d=.16*Math.max(0,1-Math.abs(j-42)/3)+countersink;
  return [p[0]-d*Math.cos(t)*Math.cos(a),p[1]-d*Math.sin(t),p[2]+d*Math.cos(t)*Math.sin(a)];
 },{...options,omit:(i,j)=>hole(i,j)||options.omit(i,j)});
 assert.equal(preview(machined,machined.roi,{tool:'fill',maxMove:.27}).vertices.length,0,'V-channel and conical hole stay open');
 for(const model of [groove,machined])
  assert.equal(preview(model,model.roi,{tool:'fill',maxMove:.27,fillSensitivity:3}).vertices.length,0,'fine fill preserves the channel and opening');
 // Narrow pits can be independently supported by several angular sections
 // even when very few original vertices are on their floor.
 const sparsePits=[[24,53],[51,58],[59,44]];
 const sparse=grid(rows,cols,(i,j)=>{
  const p=profile(i,j,false),a=2.35*(i-centerI)/(rows-1),t=2*Math.PI*(j-54)/cols;
  const d=sparsePits.reduce((h,[x,y])=>h+.07*taper(i,j,x,y,1.05),0);
  return [p[0]-d*Math.cos(t)*Math.cos(a),p[1]-d*Math.sin(t),p[2]+d*Math.cos(t)*Math.sin(a)];
 },options);
 const discrete=preview(sparse,sparse.roi,{tool:'fill',maxMove:.27,strength:1});
 const sparseAfter=validate(sparse,discrete);
 assert.ok(discrete.stats.profileCharts>=3,JSON.stringify(discrete.stats));
 for(const [i,j] of sparsePits)assert.ok(distance(sparseAfter(i*cols+j),profile(i,j,false))<.035);
 for(const v of discrete.vertices)assert.ok(sparsePits.some(([i,j])=>Math.hypot(i-Math.floor(v/cols),j-v%cols)<1.05));

});

test('fill sensitivity selects whole basins by depth relative to their footprint',()=>{
 const n=43,cols=[10,21,32],depths=[.035,.16,.50],peak=j=>21*n+j;
 const mesh=grid(n,n,(i,j)=>[j*.4,i*.4,-depths.reduce((sum,h,k)=>sum+h*taper(i,j,21,cols[k],4),0)],
  {select:(i,j)=>i>=6&&i<36&&j>=3&&j<39});
 const options={tool:'fill',strength:1,maxMove:1};
 const legacy=preview(mesh,mesh.roi,options),apply=s=>preview(mesh,mesh.roi,{...options,fillSensitivity:s});
 const high=apply(1),mid=apply(.7),low=apply(0);
 assert.deepEqual(high,legacy);
 for(const [result,accepted] of [[high,[true,true,true]],[mid,[false,true,true]],[low,[false,false,true]]]){
  const after=validate(mesh,result);
  for(let k=0;k<cols.length;k++){
   const id=peak(cols[k]);
   if(accepted[k])assert.ok(Math.abs(after(id)[2])<.001);
   else for(const v of result.vertices)assert.ok(Math.hypot(Math.floor(v/n)-21,v%n-cols[k])>=4);
  }
  assert.ok(result.stats.angles.p95After<=result.stats.angles.p95Before+.5);
 }
 assert.equal(low.stats.sensitivitySkippedBasins,2);assert.equal(low.stats.sensitivityAcceptedBasins,1);
 for(const s of [-1,3.01,Infinity,NaN])assert.throws(()=>apply(s),/Füllempfindlichkeit/);
 const shallow=grid(n,n,(i,j)=>[j*.4,i*.4,-.035*taper(i,j,21,21,4)],{select:(i,j)=>i>=7&&i<34&&j>=7&&j<34});
 const none=preview(shallow,shallow.roi,{...options,fillSensitivity:0});
 assert.equal(none.vertices.length,0);assert.match(none.reason,/Empfindlichkeit erhöhen/);assert.equal(none.reasonCode,'sensitivity');
 const closed=Uint32Array.from({length:mesh.xyz.length/3},(_,v)=>v);
 assert.equal(preview(mesh,mesh.roi,{...options,fillSensitivity:1,lockedVertices:closed}).vertices.length,0);
});

test('Fine sensitivity adds resolved shallow basins while keeping the deeper fill and an isolated low sample intact',()=>{
 const n=61,select=(i,j)=>i>=6&&i<54&&j>=6&&j<54;
 const make=height=>grid(n,n,(i,j)=>[j*.4,i*.4,height(i,j)],{select});
 const run=(g,s)=>preview(g,g.roi,{tool:'fill',strength:.85,maxMove:.1,fillSensitivity:s});
 const plane=make(()=>0),floor=run(plane,1).stats.maxNoiseFloor;
 assert(floor>0);
 const g=make((i,j)=>-floor*(.80*taper(i,j,30,16,5)+.60*taper(i,j,30,31,5)+
  12*taper(i,j,30,46,5)+.46*taper(i,j,16,31,5)+.38*taper(i,j,16,46,5)+(i===16&&j===16?.85:0)));
 const levels=[1,1.5,2,2.5,3].map(s=>run(g,s)),pointAt=(i,j)=>i*n+j;
 for(const [k,r] of levels.entries()){
  const after=validate(g,r);
  assert.equal(after(pointAt(30,16))[2]>point(g,pointAt(30,16))[2],k>=1);
  assert.equal(after(pointAt(30,31))[2]>point(g,pointAt(30,31))[2],k>=2);
  assert.equal(after(pointAt(16,31))[2]>point(g,pointAt(16,31))[2],k>=3);
  assert.equal(after(pointAt(16,46))[2]>point(g,pointAt(16,46))[2],k===4);
  assert.deepEqual(after(pointAt(16,16)),point(g,pointAt(16,16)));
  const deep=r.vertices.indexOf(pointAt(30,46)),first=levels[0].vertices.indexOf(pointAt(30,46));
  assert(deep>=0&&first>=0);assert.deepEqual(r.positions.subarray(3*deep,3*deep+3),levels[0].positions.subarray(3*first,3*first+3));
  if(k){const last=levels[k-1];assert(last.vertices.every(v=>r.vertices.includes(v)));}
 }
 assert.equal(run(plane,3).vertices.length,0);
 const noise=make((i,j)=>((i+j)%2?1:-1)*floor*.8);
 assert.deepEqual(run(noise,3).vertices,run(noise,1).vertices);
});
