/* V2.11 experimental geometry engine. Based on verified MeshSplitter 3D Phase 6
 * selection algorithms; memory-bounded adaptation, no RGB input, no geometry edits.
 */
(function(root){
'use strict';
const LEVELS=[0,5,10,20,30,45,60],THRESH=[3,5,7,9,11,14,18,23,30],FALLBACK=[8,15,25,40,60,85];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function contains(ids,t){let l=0,h=ids.length-1;while(l<=h){let m=(l+h)>>>1;if(ids[m]===t)return true;if(ids[m]<t)l=m+1;else h=m-1;}return false;}
function similar(a,b){let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;}else if(a[i]<b[j]){d++;i++;}else{d++;j++;}}return (d+a.length-i+b.length-j)/Math.max(a.length,b.length,1)<.02;}
function normals(p,ix){let out=new Float32Array(ix.length);for(let t=0;t<ix.length;t+=3){let a=ix[t]*3,b=ix[t+1]*3,c=ix[t+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z);if(l>1e-12){out[t]=x/l;out[t+1]=y/l;out[t+2]=z/l;}}return out;}
function topology(p,ix,norm){let nv=p.length/3,n=ix.length/3,off=new Uint32Array(nv+1);for(let v of ix)off[v+1]++;for(let i=1;i<=nv;i++)off[i]+=off[i-1];let cur=off.slice(0,nv),inc=new Uint32Array(ix.length);for(let i=0;i<ix.length;i++)inc[cur[ix[i]]++]=Math.floor(i/3);
 let nb=new Int32Array(ix.length).fill(-1),boundary=new Uint8Array(nv),nonmanifold=0,winding=0;
 function good(t){return norm[t*3]!==0||norm[t*3+1]!==0||norm[t*3+2]!==0;}
 for(let t=0;t<n;t++)for(let e=0;e<3;e++){let a=ix[t*3+e],b=ix[t*3+(e+1)%3],found=-1,count=0,reverse=false;if(a!==b&&good(t)){for(let j=off[a];j<off[a+1];j++){let u=inc[j];if(u===t)continue;let k=u*3;if(ix[k]!==b&&ix[k+1]!==b&&ix[k+2]!==b)continue;count++;found=u;for(let s=0;s<3;s++)if(ix[k+s]===b&&ix[k+(s+1)%3]===a)reverse=true;if(count>1)break;}}
 if(count===1&&reverse&&good(found))nb[t*3+e]=found;else{boundary[a]=boundary[b]=1;if(count>1)nonmanifold++;else if(count===1&&!reverse)winding++;}}
 let voff=new Uint32Array(nv+1),vn=new Uint32Array(ix.length*2),seen=new Uint32Array(nv),k=0;
 for(let v=0;v<nv;v++){let stamp=v+1;for(let i=off[v];i<off[v+1];i++){let t=inc[i]*3;for(let e=0;e<3;e++){let u=ix[t+e];if(u===v||seen[u]===stamp)continue;seen[u]=stamp;vn[k++]=u;}}voff[v+1]=k;}
 return {nb,boundary,voff,vn:vn.slice(0,k),nonmanifold,winding};}
function smoothStep(src,dst,original,g){for(let v=0;v<g.boundary.length;v++){let i=v*3,a=g.voff[v],b=g.voff[v+1];if(g.boundary[v]||a===b){let p=g.boundary[v]?original:src;dst[i]=p[i];dst[i+1]=p[i+1];dst[i+2]=p[i+2];continue;}let x=0,y=0,z=0;for(let j=a;j<b;j++){let k=g.vn[j]*3;x+=src[k];y+=src[k+1];z+=src[k+2];}let n=b-a;dst[i]=x/n;dst[i+1]=y/n;dst[i+2]=z/n;}}
function signedAngle(p,ix,n,t,e,u){let a=ix[t*3+e]*3,b=ix[t*3+(e+1)%3]*3,x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],l=Math.hypot(x,y,z),i=t*3,j=u*3;if(l<1e-12)return NaN;let ax=n[i],ay=n[i+1],az=n[i+2],bx=n[j],by=n[j+1],bz=n[j+2];if(!(ax||ay||az)||!(bx||by||bz))return NaN;return Math.atan2(((ay*bz-az*by)*x+(az*bx-ax*bz)*y+(ax*by-ay*bx)*z)/l,ax*bx+ay*by+az*bz)*180/Math.PI;}
function classify(p,ix,n,g){let count=ix.length/3,pass=new Uint8Array(ix.length).fill(255),min=new Float64Array(count).fill(Infinity),best=new Uint8Array(count);for(let t=0;t<count;t++)for(let e=0;e<3;e++){let u=g.nb[t*3+e];if(u<0)continue;let a=signedAngle(p,ix,n,t,e,u);if(!Number.isFinite(a)){min[t]=-Infinity;continue;}if(a<min[t])min[t]=a;let i=0;while(i<THRESH.length&&a<-THRESH[i])i++;if(i<THRESH.length)pass[t*3+e]=i;}
 for(let t=0;t<count;t++){let score=min[t];for(let e=0;e<3;e++){let u=g.nb[t*3+e];if(u>=0&&min[u]>score){score=min[u];best[t]=e+1;}}}return {pass,best};}
function prepare(xyz,idx,progress=()=>{}){if(!(xyz instanceof Float32Array)||!(idx instanceof Uint32Array)||xyz.length%3||idx.length%3||!xyz.length||!idx.length)throw Error('Ungültiges Mesh');let n=idx.length/3;for(let x of xyz)if(!Number.isFinite(x))throw Error('Nichtendliche Koordinate');for(let i of idx)if(i>=xyz.length/3)throw Error('Index außerhalb Mesh');let originalNormals=normals(xyz,idx),g=topology(xyz,idx,originalNormals),p=xyz.slice(),q=new Float32Array(p.length),levels=[],prev=0;progress('Kantennetz',0);for(let lev of LEVELS){for(let i=prev;i<lev;i++){smoothStep(p,q,xyz,g);[p,q]=[q,p];}let no=lev===0?originalNormals:normals(p,idx);levels.push({level:lev,...classify(p,idx,no,g)});prev=lev;progress('Glättung '+lev,lev/60);}
 // Only classifications retained, not seven coordinate/normal copies.
 return {xyz,idx,n,nb:g.nb,normal:originalNormals,levels,stats:{vertices:xyz.length/3,faces:n,nonmanifoldSlots:g.nonmanifold,windingSlots:g.winding,analysisBytes:levels.reduce((s,x)=>s+x.pass.byteLength+x.best.byteLength,0)}};}
function pcaNormal(xx,xy,xz,yy,yz,zz){let a=(xx+yy+zz)/3,c=xx-a,l=yy-a,u=zz-a,d=Math.sqrt(Math.max(c*c+l*l+u*u+2*(xy*xy+xz*xz+yz*yz),0)/6);if(d<1e-12)return null;let g=c/d,m=l/d,v=u/d,w=xy/d,b=xz/d,z=yz/d,det=g*(m*v-z*z)-w*(w*v-z*b)+b*(w*z-m*b),phi=Math.acos(Math.max(-1,Math.min(1,det/2)))/3,e=a+2*d*Math.cos(phi+2*Math.PI/3),r=[[xx-e,xy,xz],[xy,yy-e,yz],[xz,yz,zz-e]],best=null,size=-1;for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){let A=r[i],B=r[j],v=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],s=dot(v,v);if(s>size){size=s;best=v;}}return size<1e-20?null:best.map(x=>x/Math.sqrt(size));}
function fitPlane(a,faces){let ids=new Set(),p=a.xyz;for(let t of faces)for(let k=0;k<3;k++)ids.add(a.idx[t*3+k]);if(ids.size<3)return null;let origin=[0,0,0];for(let v of ids)for(let k=0;k<3;k++)origin[k]+=p[v*3+k];origin=origin.map(v=>v/ids.size);let xx=0,xy=0,xz=0,yy=0,yz=0,zz=0;for(let v of ids){let x=p[v*3]-origin[0],y=p[v*3+1]-origin[1],z=p[v*3+2]-origin[2];xx+=x*x;xy+=x*y;xz+=x*z;yy+=y*y;yz+=y*z;zz+=z*z;}let normal=pcaNormal(xx,xy,xz,yy,yz,zz);return normal?{origin,normal}:null;}
function normalDot(a,t,u){let i=t*3,j=u*3;return a.normal[i]*a.normal[j]+a.normal[i+1]*a.normal[j+1]+a.normal[i+2]*a.normal[j+2];}
function sameIds(a,b){return a.length===b.length&&a.every((t,i)=>t===b[i]);}
function refineBoundary(a,ids,blocked,mode){
 // Complement components are grown across smooth, unambiguous original edges.
 // An incomplete/oversized component is never partly accepted.
 if(ids.length<8||ids.length>250000)return ids;
 const strong=mode==='wide',n=a.n,selected=new Uint8Array(n),visited=new Uint8Array(n),accepted=[];
 const p=a.xyz,ix=a.idx,nb=a.nb;
 const faceArea=t=>{let i=t*3,j=ix[i]*3,k=ix[i+1]*3,l=ix[i+2]*3,ux=p[k]-p[j],uy=p[k+1]-p[j+1],uz=p[k+2]-p[j+2],vx=p[l]-p[j],vy=p[l+1]-p[j+1],vz=p[l+2]-p[j+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)*.5;};
 const edgeLength=(t,e)=>{let j=ix[t*3+e]*3,k=ix[t*3+(e+1)%3]*3;return Math.hypot(p[j]-p[k],p[j+1]-p[k+1],p[j+2]-p[k+2]);};
 const smooth=(t,e,u)=>{let d=signedAngle(p,ix,a.normal,t,e,u);return Number.isFinite(d)&&d>=-(strong?22:12)&&Math.abs(d)<=(strong?55:38);};
 let baseArea=0;for(let t of ids){selected[t]=1;baseArea+=faceArea(t);}
 if(!(baseArea>0))return ids;
 const maxFaces=Math.min(strong?16000:3500,Math.max(4,Math.floor(ids.length*(strong?.35:.10))));
 const maxArea=baseArea*(strong?.28:.055),minSupport=strong?.30:.65;
 const workLimit=Math.min(180000,Math.max(12000,ids.length*3)),queue=new Uint32Array(maxFaces+1);
 let work=0,totalArea=0;
 outer:for(let t of ids)for(let e=0;e<3;e++){
  let seed=nb[t*3+e];if(seed<0||selected[seed]||blocked[seed]||visited[seed]||!smooth(t,e,seed))continue;
  let end=1,head=0,area=0,perimeter=0,contact=0,unsafe=false;queue[0]=seed;visited[seed]=1;
  while(head<end){
   if(++work>workLimit)break outer;
   let u=queue[head++];area+=faceArea(u);if(area>maxArea||!Number.isFinite(area)){unsafe=true;break;}
   for(let j=0;j<3;j++){
    let v=nb[u*3+j],w=edgeLength(u,j);
    if(v>=0&&selected[v]){perimeter+=w;if(smooth(u,j,v))contact+=w;continue;}
    if(v<0||blocked[v]||!smooth(u,j,v)){perimeter+=w;continue;}
    if(visited[v]){
     // A previously truncated/rejected component must never become a valid fragment.
     if(visited[v]===2)unsafe=true;
     continue;
    }
    if(end>=maxFaces){unsafe=true;break;}
    visited[v]=1;queue[end++]=v;
   }
   if(unsafe)break;
  }
  const ok=!unsafe&&head===end&&area>0&&perimeter>0&&contact/perimeter>=minSupport&&accepted.length+end<=maxFaces&&totalArea+area<=maxArea;
  for(let i=0;i<end;i++){visited[queue[i]]=2;if(ok)accepted.push(queue[i]);}
  if(ok)totalArea+=area;
 }
 if(!accepted.length)return ids;
 const merged=new Uint32Array(ids.length+accepted.length);merged.set(ids);merged.set(accepted,ids.length);return merged.sort();
}
function candidates(a,seed,opt={}){if(!Number.isInteger(seed)||seed<0||seed>=a.n)throw Error('Ungültiges Startdreieck');let blocked=opt.blocked||new Uint8Array(a.n);if(blocked.length!==a.n)throw Error('Ungültige Sperrmaske');let valid=t=>!blocked[t]&&(a.normal[t*3]||a.normal[t*3+1]||a.normal[t*3+2]);if(!valid(seed))return {list:[],index:0};let seen=new Uint8Array(a.n),stack=new Uint32Array(a.n),out=new Uint32Array(a.n),list=[];
 function grow(s,accept,limit=a.n){seen.fill(0);let head=1,count=0;stack[0]=s;seen[s]=1;while(head){let t=stack[--head];out[count++]=t;if(count>=limit)return {ids:out.slice(0,count).sort(),flooded:true};for(let e=0;e<3;e++){let u=a.nb[t*3+e];if(u>=0&&!seen[u]&&valid(u)&&accept(t,e,u)){seen[u]=1;stack[head++]=u;}}}return {ids:out.slice(0,count).sort(),flooded:false};}
 function add(ids,label,kind,level,bridged=false){if(!ids.length||!contains(ids,seed)||list.some(x=>sameIds(x.ids,ids)||(kind!=='shape'||x.kind!=='shape')&&similar(x.ids,ids)))return;list.push({ids,label,kind,level,bridged});}
 let shell=grow(seed,()=>true,a.n+1).ids,cap=Math.max(1,Math.ceil(shell.length*.6));let ring=new Set([seed]);for(let k=0;k<2;k++){let next=new Set(ring);for(let t of ring)for(let e=0;e<3;e++){let u=a.nb[t*3+e];if(u>=0&&valid(u))next.add(u);}ring=next;}let samples=[...ring].filter(t=>normalDot(a,seed,t)>Math.SQRT1_2);if(samples.length<3)samples=[seed];let plane=fitPlane(a,samples),tol=opt.planeTolerance??.3,pcos=Math.cos(20*Math.PI/180);
 function planeGrow(f){let n=f.normal,o=f.origin;return grow(seed,(t,e,u)=>{let i=u*3,j=a.idx[i]*3,k=a.idx[i+1]*3,l=a.idx[i+2]*3,p=a.xyz,cx=(p[j]+p[k]+p[l])/3-o[0],cy=(p[j+1]+p[k+1]+p[l+1])/3-o[1],cz=(p[j+2]+p[k+2]+p[l+2])/3-o[2];return Math.abs(cx*n[0]+cy*n[1]+cz*n[2])<=tol&&Math.abs(a.normal[i]*n[0]+a.normal[i+1]*n[1]+a.normal[i+2]*n[2])>=pcos;});}
 if(plane){let r=planeGrow(plane);if(r.ids.length>=3){let f=fitPlane(a,r.ids);if(f)r=planeGrow(f);}if(!r.flooded&&r.ids.length>1)add(r.ids,'Fläche','plane');}
 function adaptive(l,s){let prev=null,stable=0;for(let i=0;i<THRESH.length;i++){let max=prev&&prev.length>=8?Math.min(cap,prev.length*3+16):cap,r=grow(s,(t,e)=>l.pass[t*3+e]<=i,max);if(r.flooded)return prev&&prev.length>=8?prev:null;let ids=r.ids;if(prev){let ratio=ids.length/Math.max(1,prev.length),d=ids.length-prev.length;if(ratio>3&&d>15){if(prev.length>=8)return prev;prev=ids;stable=0;continue;}if(ratio<1.15){if(++stable>=2&&ids.length>=8)return ids;}else stable=0;}prev=ids;}return prev&&prev.length>=8?prev:null;}
 let shapes=[];function runLevel(l){let s=l.best[seed]?a.nb[seed*3+l.best[seed]-1]:seed;if(s<0||!valid(s))s=seed;let ids=adaptive(l,s);if(s!==seed&&(!ids||!contains(ids,seed)))ids=adaptive(l,seed);if(ids&&contains(ids,seed))shapes.push({ids,level:l.level});}
 for(let l of a.levels)if(l.level<=30)runLevel(l);if(!shapes.length)for(let l of a.levels)if(l.level>30)runLevel(l);shapes.sort((x,y)=>x.ids.length-y.ids.length);for(let s of shapes)add(s.ids,list.some(x=>x.kind==='shape')?'Form (grob)':'Form (fein)','shape',s.level);
 if(!list.length){let last=1;for(let deg of FALLBACK){let c=Math.cos(deg*Math.PI/180),r=grow(seed,(t,e,u)=>normalDot(a,seed,u)>=c,a.n+1);if(r.ids.length>last){add(r.ids,'Form (Winkel)','shape');last=r.ids.length;}if(last>=shell.length)break;}}
 add(shell,'Ganze Schale','shell');list.sort((x,y)=>x.ids.length-y.ids.length);
 let natural=list.slice(),gaps=[];for(let i=1;i<natural.length;i++){let x=natural[i-1],y=natural[i],ratio=y.ids.length/x.ids.length;if(ratio>3)gaps.push({x,y,ratio,cost:y.ids.length-x.ids.length});}gaps.sort((x,y)=>x.cost-y.cost);let budget=400000;
 for(let {x,y,ratio,cost} of gaps){if(cost>budget)continue;budget-=cost;let steps=Math.min(5,Math.ceil(Math.log(ratio)/Math.log(3))-1),targets=Array.from({length:steps},(_,i)=>Math.round(x.ids.length*Math.pow(ratio,(i+1)/(steps+1))));seen.fill(0);let end=0,head=0,ti=0;/* Incomparable candidates: start from their seed-connected intersection, then grow only inside the larger candidate. */if(x.ids.every(t=>contains(y.ids,t))){for(let t of x.ids){seen[t]=1;out[end++]=t;}}else{out[end++]=seed;seen[seed]=1;while(head<end){let t=out[head++];for(let e=0;e<3;e++){let u=a.nb[t*3+e];if(u>=0&&!seen[u]&&contains(x.ids,u)&&contains(y.ids,u)){seen[u]=1;out[end++]=u;}}}head=0;}while(head<end&&ti<targets.length){let t=out[head++];for(let e=0;e<3;e++){let u=a.nb[t*3+e];if(u<0||seen[u]||!contains(y.ids,u))continue;seen[u]=1;out[end++]=u;if(end>=targets[ti]){add(out.slice(0,end).sort(),'Form (Übergang)','transition',undefined,true);ti++;if(ti===targets.length)break;}}}}
 // Keep a single-triangle fallback separate from start-stage scoring.
 add(Uint32Array.of(seed),'Einzeldreieck','face');list.sort((x,y)=>x.ids.length-y.ids.length);
 let min=shell.length<a.n*.95?shell.length*.05:a.n*.005,max=shell.length<a.n*.95?a.n:a.n*.25;
 let coarse=[],fine=[],other=[];for(let i=0;i<list.length;i++){let c=list[i];if(c.bridged||c.kind==='face'||c.ids.length<min)continue;if(c.kind!=='shape')other.push(i);else if(c.label==='Form (fein)')fine.push(i);else coarse.push(i);}
 let small=v=>v.filter(i=>list[i].ids.length<=max),cluster=v=>v.find((i,k)=>k>0&&list[i].ids.length<=list[v[k-1]].ids.length*2||k+1<v.length&&list[v[k+1]].ids.length<=list[i].ids.length*2);
 let sc=small(coarse),sf=small(fine),so=small(other),allCoarse=list.flatMap((c,i)=>!c.bridged&&c.kind==='shape'&&c.label!=='Form (fein)'?[i]:[]),allShapes=list.flatMap((c,i)=>!c.bridged&&c.kind==='shape'?[i]:[]),planes=list.flatMap((c,i)=>c.kind==='plane'?[i]:[]);let index=cluster(sc)??sc[0]??cluster(coarse)??coarse[0]??sf[0]??fine[0]??cluster(small(allCoarse))??small(allShapes)[0]??small(planes)[0]??allShapes[0]??planes[0]??so[0];if(index===undefined){for(let i=list.length-1;i>=0;i--)if(!list[i].bridged&&list[i].kind!=='face'&&list[i].ids.length<=max){index=i;break;}}if(index===undefined)index=list.findIndex(x=>!x.bridged&&x.kind!=='face');if(index<0)index=0;
 const initial=list[index],variants=[],targets=[initial,...list.filter(c=>c!==initial&&['shape','plane'].includes(c.kind)).sort((x,y)=>Math.abs(x.ids.length-initial.ids.length)-Math.abs(y.ids.length-initial.ids.length)).slice(0,2)];
 let preferred=initial;
 for(const c of targets){
  if(!c||!['shape','plane','transition'].includes(c.kind))continue;
  const fine=refineBoundary(a,c.ids,blocked,'fine'),wide=refineBoundary(a,c.ids,blocked,'wide');
  for(const [ids,mode,label] of [[fine,'fine','Rand ergänzt'],[wide,'wide','Rand erweitert']]){
   if(ids.length<=c.ids.length)continue;
   let existing=[...list,...variants].find(x=>sameIds(x.ids,ids));
   if(!existing){existing={ids,label,kind:'boundary',level:c.level,boundaryMode:mode,added:ids.length-c.ids.length};variants.push(existing);}
   if(c===initial&&mode==='fine')preferred=existing;
  }
 }
 list.push(...variants);list.sort((x,y)=>x.ids.length-y.ids.length);
 index=list.indexOf(preferred);if(index<0)index=0;
 return {list,index,shellCount:shell.length};}
root.MeshShape211={prepare,candidates,contains,similar,refineBoundary,LEVELS,THRESH};
})(globalThis);
