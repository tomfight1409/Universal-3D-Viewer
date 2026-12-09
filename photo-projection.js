/* V2.9: calibrated single-photo color projection. Coordinates: model normalized
   to unit bounding sphere; photo points in normalized device coordinates (Y up). */
(function(root){
'use strict';
const pause=()=>new Promise(r=>setTimeout(r,0));
const finite=a=>a.every(Number.isFinite);
function solve(rows,values,n){let m=Array.from({length:n},()=>new Float64Array(n+1)),scale=new Float64Array(n);
 for(let row of rows)for(let j=0;j<n;j++)scale[j]+=row[j]*row[j];for(let j=0;j<n;j++){scale[j]=Math.sqrt(scale[j]);if(scale[j]<1e-10)throw Error('Referenzpunkte decken nicht genug Raumrichtungen ab.');}
 for(let i=0;i<rows.length;i++){let r=rows[i].map((x,j)=>x/scale[j]);for(let j=0;j<n;j++){for(let k=j;k<n;k++)m[j][k]+=r[j]*r[k];m[j][n]+=r[j]*values[i];}}
 for(let j=0;j<n;j++)for(let k=0;k<j;k++)m[j][k]=m[k][j];
 let minPivot=Infinity,maxPivot=0;for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(m[j][i])>Math.abs(m[p][i]))p=j;[m[p],m[i]]=[m[i],m[p]];let d=m[i][i];if(Math.abs(d)<1e-8)throw Error('Kamera nicht eindeutig bestimmbar. Referenzpunkte auf mehreren Tiefenebenen verteilen.');minPivot=Math.min(minPivot,Math.abs(d));maxPivot=Math.max(maxPivot,Math.abs(d));for(let k=i;k<=n;k++)m[i][k]/=d;for(let j=0;j<n;j++)if(j!==i){let z=m[j][i];for(let k=i;k<=n;k++)m[j][k]-=z*m[i][k];}}
 if(minPivot/maxPivot<1e-8)throw Error('Kamerakalibrierung instabil. Weitere gut verteilte Punkte setzen.');
 return m.map((r,j)=>r[n]/scale[j]);
}
function project(P,p){let q=[...p,1],w=P[2].reduce((s,v,i)=>s+v*q[i],0);return {u:P[0].reduce((s,v,i)=>s+v*q[i],0)/w,v:P[1].reduce((s,v,i)=>s+v*q[i],0)/w,w};}
function calibrate(pairs,w,h,mode='perspective'){if(!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Ungültige Bildgröße.');let n=mode==='affine'?8:11,min=mode==='affine'?4:6;
 if(pairs.length<min)throw Error('Mindestens '+min+' Punktpaare nötig; empfohlen sind 8–12.');let rows=[],vals=[];
 for(let {p,uv} of pairs){if(p.length!==3||uv.length!==2||!finite(p)||!finite(uv))throw Error('Ungültiges Punktpaar.');let q=[...p,1],u=uv[0],v=uv[1];rows.push([...q,0,0,0,0,...(mode==='affine'?[]:p.map(x=>-u*x))],[0,0,0,0,...q,...(mode==='affine'?[]:p.map(x=>-v*x))]);vals.push(u,v);}
 let x=solve(rows,vals,n),P=[x.slice(0,4),x.slice(4,8),mode==='affine'?[0,0,0,1]:[...x.slice(8,11),1]];
 let errors=[],sum=0;for(let {p,uv} of pairs){let q=project(P,p);if(q.w<=.001||!finite([q.u,q.v]))throw Error('Kameralösung liegt hinter der Projektionsebene. Punktpaare prüfen.');let e=Math.hypot((q.u-uv[0])*w/2,(q.v-uv[1])*h/2);errors.push(e);sum+=e*e;}
 // Affine camera depth follows view direction; orientation is supplied explicitly by current view.
 return {P,mode,errors,rms:Math.sqrt(sum/errors.length),max:Math.max(...errors)};
}
function clipMatrix(cal,near,far,eye){let P=cal.P,depth;
 if(cal.mode==='affine'){let a=P[0],b=P[1],v=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...v);if(l<1e-8||!eye)throw Error('Affine Ansicht nicht eindeutig.');v=v.map(x=>x/l);if(v.reduce((s,x,i)=>s+x*eye[i],0)<0)v=v.map(x=>-x);depth=[...v.map(x=>-x/1.05),0];}
 else {if(!(near>0&&far>near))throw Error('Foto-Kamera schneidet Modell. Andere Punktpaare verwenden.');let a=(far+near)/(far-near),b=-2*far*near/(far-near);depth=P[2].map((x,i)=>a*x+(i===3?b:0));}
 let rows=[P[0],P[1],depth,P[2]],m=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)m[j*4+i]=rows[i][j];return m;
}
function classify(r,g,b,palette,maxDistance,margin){let best=-1,d1=Infinity,d2=Infinity;for(let i=0;i<palette.length;i++){let q=palette[i].sample,d=(r-q[0])**2+(g-q[1])**2+(b-q[2])**2;if(d<d1){d2=d1;d1=d;best=i;}else if(d<d2)d2=d;}return Math.sqrt(d1)<=maxDistance&&Math.sqrt(d2)-Math.sqrt(d1)>=margin?best:-1;}
async function vote(ids,photo,w,h,n,palette,opts={},progress=()=>{},yieldFn=pause){if(!Number.isInteger(n)||n<1||n>16777214||ids.length!==w*h*4||photo.length!==ids.length||palette.length<2||palette.length>8)throw Error('Ungültige Projektion oder Farbpalette.');
 // Only allocate counts for observed face IDs, cap sparse memory. ID buffer uses bottom-up GL rows, photo is top-down.
 const slot=new Int32Array(n).fill(-1),observed=[],counts=[];let totalVisible=0,accepted=0,rejected=0;const maxObserved=600000;
 for(let y=0;y<h;y++){for(let x=0;x<w;x++){let i=(y*w+x)*4,t=ids[i]*65536+ids[i+1]*256+ids[i+2]-1;if(t<0||t>=n)continue;totalVisible++;let pi=((h-1-y)*w+x)*4,k=photo[pi+3]>=240?classify(photo[pi],photo[pi+1],photo[pi+2],palette,opts.maxDistance??95,opts.margin??12):-1;
 let s=slot[t];if(s<0){if(observed.length>=maxObserved)throw Error('Zu viele sichtbare Dreiecke. Bildauflösung verkleinern.');s=observed.length;slot[t]=s;observed.push(t);counts.push(new Uint32Array(palette.length+1));}counts[s][palette.length]++;if(k>=0){counts[s][k]++;accepted++;}else rejected++;}
 if(y%32===0){progress(y/h);await yieldFn();}}
 let proposals=[],uncertain=0,protectedCount=0,support=opts.minPixels??3,consensus=opts.consensus??.75;
 for(let s=0;s<observed.length;s++){let t=observed[s],c=counts[s],best=0;for(let k=1;k<palette.length;k++)if(c[k]>c[best])best=k;if(c[best]<support||c[best]/c[palette.length]<consensus){uncertain++;continue;}if(opts.blocked?.(t)){protectedCount++;continue;}proposals.push({t,k:palette[best].target,pixels:c[best],confidence:c[best]/c[palette.length]});if(s%65536===0)await yieldFn();}
 return {proposals,observed:observed.length,uncertain,protectedCount,totalVisible,accepted,rejected};
}
root.PhotoProjection={calibrate,project,clipMatrix,classify,vote};
})(globalThis);
