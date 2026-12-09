/* V2.7: spatially bounded, reciprocal surface matching for mirrored selections. */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function face(g,t){let p=g.xyz,a=g.idx[t*3]*3,b=g.idx[t*3+1]*3,c=g.idx[t*3+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);return {p:[(p[a]+p[b]+p[c])/3,(p[a+1]+p[b+1]+p[c+1])/3,(p[a+2]+p[b+2]+p[c+2])/3],n:l?[x/l,y/l,z/l]:[0,0,0],area:l/2};}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
async function match(groups,opt,report=()=>{},yieldFn=pause){
 const axis=Number(opt.axis),plane=Number(opt.plane),tol=Number(opt.tolerance),cos=Math.cos(Number(opt.normalAngle)*Math.PI/180),reciprocal=opt.reciprocal!==false,ratio=Number(opt.areaRatio)||8;
 if(!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(plane)||!Number.isFinite(tol)||tol<=0||!Number.isFinite(cos))throw Error('Ungültige Spiegelebene oder Toleranz.');
 const dead=tol*.25,parts=[0,0],source=[];let nearPlane=0,sourceBlocked=0;
 for(let gi=0;gi<groups.length;gi++){let g=groups[gi];if(!g.mask)continue;for(let t=0;t<g.mask.length;t++){if(t%65536===0)await yieldFn();if(!g.mask[t])continue;if(g.blocked?.(t)){sourceBlocked++;continue;}let f=face(g,t),d=f.p[axis]-plane;if(Math.abs(d)<=dead||!f.area){nearPlane++;continue;}parts[d>0?1:0]++;if(source.length>=350000)throw Error('Mehr als 350.000 Ausgangsdreiecke. Kleinere Auswahl verwenden.');source.push({gi,t,f,side:d>0?1:-1});}}
 let side=Number(opt.side);if(side!==1&&side!==-1){if(!source.length)throw Error('Keine geeignete Ausgangsfläche gewählt.');let total=parts[0]+parts[1];if(Math.min(...parts)/total>.10)throw Error('Auswahl liegt auf beiden Seiten. Ausgangsseite ausdrücklich wählen.');side=parts[1]>=parts[0]?1:-1;}
 const src=source.filter(s=>s.side===side);if(!src.length)throw Error('Keine Ausgangsdreiecke auf der gewählten Seite.');
 const grid=new Map(),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];let key=(x,y,z)=>x+','+y+','+z;
 for(let i=0;i<src.length;i++){let f=src[i].f;f.p[axis]=2*plane-f.p[axis];f.n[axis]*=-1;let q=f.p.map(x=>Math.floor(x/tol)),k=key(...q);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],f.p[j]-tol);hi[j]=Math.max(hi[j],f.p[j]+tol);}}
 let bestDist=new Float64Array(src.length).fill(Infinity),bestGroup=new Int32Array(src.length).fill(-1),bestFace=new Int32Array(src.length).fill(-1),bestBlocked=new Uint8Array(src.length),bestTie=new Uint8Array(src.length),potential=[],tested=0,ambiguous=0,ops=0;
 const limit=tol*tol,tie=Math.max(1e-18,limit*1e-6);let totalFaces=groups.reduce((n,g)=>n+g.idx.length/3,0);
 for(let gi=0;gi<groups.length;gi++){let g=groups[gi],n=g.idx.length/3;for(let t=0;t<n;t++){if(++tested%32768===0){report(tested/totalFaces);await yieldFn();}let p=g.xyz,i=t*3,a=g.idx[i]*3,b=g.idx[i+1]*3,c=g.idx[i+2]*3,x=(p[a]+p[b]+p[c])/3,y=(p[a+1]+p[b+1]+p[c+1])/3,z=(p[a+2]+p[b+2]+p[c+2])/3,q=[x,y,z];if((q[axis]-plane)*side>=-dead||x<lo[0]||x>hi[0]||y<lo[1]||y>hi[1]||z<lo[2]||z>hi[2])continue;
  let ix=Math.floor(x/tol),iy=Math.floor(y/tol),iz=Math.floor(z/tol),f=null,best=-1,dist=Infinity,tied=false;
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){let cell=grid.get(key(ix+dx,iy+dy,iz+dz));if(!cell)continue;for(let s of cell){if(++ops>80000000)throw Error('Zu viele geometrische Kandidaten. Abstandstoleranz oder Auswahl verkleinern.');let a=src[s].f,dd=(x-a.p[0])**2+(y-a.p[1])**2+(z-a.p[2])**2;if(dd>limit||dd>dist+tie&& !reciprocal)continue;if(!f)f=face(g,t);if(!f.area||f.area/a.area>ratio||a.area/f.area>ratio||dot(a.n,f.n)<cos)continue;let score=dd+limit*.15*(1-dot(a.n,f.n));if(score<bestDist[s]-tie){bestDist[s]=score;bestGroup[s]=gi;bestFace[s]=t;bestBlocked[s]=g.blocked?.(t)?1:0;bestTie[s]=0;}else if(Math.abs(score-bestDist[s])<=tie&&(bestGroup[s]!==gi||bestFace[s]!==t))bestTie[s]=1;if(score<dist-tie){best=s;dist=score;tied=false;}else if(Math.abs(score-dist)<=tie&&best!==s)tied=true;}}
  if(best>=0){if(tied){ambiguous++;continue;}if(potential.length>=500000)throw Error('Zu viele Spiegelflächen. Kleinere Auswahl verwenden.');potential.push({gi,t,s:best,blocked:g.blocked?.(t)?true:false});}
 }}
 let masks=groups.map(g=>new Uint8Array(g.idx.length/3)),matched=new Uint8Array(src.length),targetCount=0,blocked=0,nonMutual=0;
 for(let q of potential){let s=q.s;if(q.blocked){blocked++;continue;}if(reciprocal&&(bestTie[s]||bestBlocked[s]||bestGroup[s]!==q.gi||bestFace[s]!==q.t)){nonMutual++;continue;}masks[q.gi][q.t]=1;matched[s]=1;targetCount++;}
 let matchedSource=matched.reduce((a,b)=>a+b,0);return {masks,side,sourceCount:src.length,matchedSource,targetCount,unmatched:src.length-matchedSource,nearPlane,sourceBlocked,otherSide:source.length-src.length,blocked,ambiguous,nonMutual};
}
root.SymmetryColor={face,match};
})(globalThis);
