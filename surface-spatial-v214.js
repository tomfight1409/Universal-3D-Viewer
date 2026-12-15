/* A compact bounding volume hierarchy for one indexed group. Leaves are sorted by
   centroid Morton code, but node bounds include the whole triangle. */
(function(root){
'use strict';
const LEAF = 12;
const box = () => [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
function faceBox(g, f, out=box()) {
  const {xyz,idx}=g, i=f*3, a=idx[i]*3, b=idx[i+1]*3, c=idx[i+2]*3;
  for(let k=0;k<3;k++){
    out[k]=Math.min(xyz[a+k],xyz[b+k],xyz[c+k]);
    out[k+3]=Math.max(xyz[a+k],xyz[b+k],xyz[c+k]);
  }
  return out;
}
function spread(x){
  x=(x|(x<<16))&0x030000ff;
  x=(x|(x<<8))&0x0300f00f;
  x=(x|(x<<4))&0x030c30c3;
  return (x|(x<<2))&0x09249249;
}
function prepare(g){
  if(g.spatial)return g.spatial;
  const {xyz,idx,bounds}=g,n=idx.length/3,keys=new Uint32Array(n);
  const factor=bounds.slice(0,3).map((lo,k)=>1023/(bounds[k+3]-lo||1));
  let ids=new Uint32Array(n),tmp=new Uint32Array(n);
  for(let f=0;f<n;f++){
    const i=3*f,a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
    let code=0;
    for(let k=0;k<3;k++){
      const v=(xyz[a+k]+xyz[b+k]+xyz[c+k])/3;
      code|=spread(Math.min(1023,Math.max(0,Math.floor((v-bounds[k])*factor[k]))))<<k;
    }
    keys[f]=code;ids[f]=f;
  }
  for(let shift=0;shift<30;shift+=10){
    const offsets=new Uint32Array(1024);
    for(const f of ids)offsets[(keys[f]>>>shift)&1023]++;
    let total=0;
    for(let j=0;j<1024;j++){const v=offsets[j];offsets[j]=total;total+=v;}
    for(const f of ids)tmp[offsets[(keys[f]>>>shift)&1023]++]=f;
    [ids,tmp]=[tmp,ids];
  }
  const leaves=Math.ceil(n/LEAF);
  let base=1;while(base<leaves)base*=2;
  const nodes=new Float32Array(base*2*6),q=box();
  for(let l=0;l<base;l++){
    const j=6*(base+l);
    for(let k=0;k<3;k++){nodes[j+k]=Infinity;nodes[j+k+3]=-Infinity;}
    for(let i=l*LEAF;i<Math.min(n,(l+1)*LEAF);i++){
      faceBox(g,ids[i],q);
      for(let k=0;k<3;k++){
        nodes[j+k]=Math.min(nodes[j+k],q[k]);
        nodes[j+k+3]=Math.max(nodes[j+k+3],q[k+3]);
      }
    }
  }
  for(let l=base-1;l>0;l--)for(let k=0;k<3;k++){
    nodes[6*l+k]=Math.min(nodes[12*l+k],nodes[12*l+6+k]);
    nodes[6*l+3+k]=Math.max(nodes[12*l+3+k],nodes[12*l+9+k]);
  }
  return g.spatial={ids,nodes,base};
}
// A budget applies across multiple queries, including rejected nodes and leaf tests.
function queryGroup(g,bounds,visit,budget){
  const tree=prepare(g),{base,nodes,ids}=tree,stack=[1],q=box();
  while(stack.length){
    const node=stack.pop(),j=node*6;
    if(budget&&--budget.left<0)return false;
    if(nodes[j]>bounds[3]||nodes[j+3]<bounds[0]||nodes[j+1]>bounds[4]||nodes[j+4]<bounds[1]||nodes[j+2]>bounds[5]||nodes[j+5]<bounds[2])continue;
    if(node<base){stack.push(node*2,node*2+1);continue;}
    const start=(node-base)*LEAF;
    for(let i=start;i<Math.min(ids.length,start+LEAF);i++){
      if(budget&&--budget.left<0)return false;
      const f=ids[i];faceBox(g,f,q);
      if(q[0]<=bounds[3]&&q[3]>=bounds[0]&&q[1]<=bounds[4]&&q[4]>=bounds[1]&&q[2]<=bounds[5]&&q[5]>=bounds[2]){
        if(visit(f)===false)return true;
      }
    }
  }
  return true;
}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function points(g,f){
  return [0,1,2].map(j=>{const i=g.idx[f*3+j]*3;return [g.xyz[i],g.xyz[i+1],g.xyz[i+2]];});
}
function interval(tri,ds,axis,origin,eps){
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<3;i++){
    const j=(i+1)%3,a=tri[i],b=tri[j],pa=dot(sub(a,origin),axis);
    if(Math.abs(ds[i])<=eps){lo=Math.min(lo,pa);hi=Math.max(hi,pa);}
    if((ds[i]>eps&&ds[j]<-eps)||(ds[i]<-eps&&ds[j]>eps)){
      const p=pa+dot(sub(b,a),axis)*ds[i]/(ds[i]-ds[j]);
      lo=Math.min(lo,p);hi=Math.max(hi,p);
    }
  }
  return [lo,hi];
}
function plane(tri){
  const n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])),l=Math.hypot(...n);
  return l?n.map(x=>x/l):null;
}
function coplanar(a,b,n,eps){
  // Strict overlap allows the lawful shared edge and vertex of a triangulation.
  for(const t of [a,b])for(let i=0;i<3;i++){
    const axis=cross(n,sub(t[(i+1)%3],t[i]));
    const ap=a.map(p=>dot(sub(p,a[0]),axis)),bp=b.map(p=>dot(sub(p,a[0]),axis));
    if(Math.min(Math.max(...ap),Math.max(...bp))-Math.max(Math.min(...ap),Math.min(...bp))<=eps*Math.hypot(...axis))return false;
  }
  return true;
}
// Interior-interior or positive coplanar overlap. An isolated touch is intentionally unclassified.
function intersects(a,b,sharedEdge=false){
  const na=plane(a),nb=plane(b);
  if(!na||!nb)return false;
  const eps=Math.max(...[a,b].flatMap(t=>t.map((p,i)=>Math.hypot(...sub(p,t[(i+1)%3])))))*1e-9;
  const da=a.map(p=>dot(sub(p,b[0]),nb)),db=b.map(p=>dot(sub(p,a[0]),na));
  if(da.every(x=>x>eps)||da.every(x=>x< -eps)||db.every(x=>x>eps)||db.every(x=>x< -eps))return false;
  const dir=cross(na,nb),l=Math.hypot(...dir);
  if(l<1e-9)return da.every(x=>Math.abs(x)<=eps)&&coplanar(a,b,na,eps);
  if(sharedEdge)return false;
  const axis=dir.map(x=>x/l),x=interval(a,da,axis,a[0],eps),y=interval(b,db,axis,a[0],eps);
  return Math.min(x[1],y[1])-Math.max(x[0],y[0])>eps;
}
function rayTriangle(origin,dir,tri){
  const ab=sub(tri[1],tri[0]),ac=sub(tri[2],tri[0]),h=cross(dir,ac),det=dot(ab,h);
  if(Math.abs(det)<=1e-12*Math.hypot(...ab)*Math.hypot(...ac))return Infinity;
  const s=sub(origin,tri[0]),u=dot(s,h)/det,q=cross(s,ab),v=dot(dir,q)/det;
  if(u<0||v<0||u+v>1)return Infinity;
  const d=dot(ac,q)/det;return d>0?d:Infinity;
}
// Open half-ray against the entire group. Ignore only the source fan.
// A depleted shared budget cannot certify an unobstructed view.
function clearRay(g,p,d,ignore,budget){
  const {nodes,base,ids}=prepare(g),stack=[1];
  while(stack.length){
    if(--budget.left<0)return false;
    const node=stack.pop(),j=node*6;
    if(nodes[j]>nodes[j+3])continue; // Padding leaves have inverted bounds.
    let near=0,far=Infinity;
    for(let k=0;k<3;k++){
      const lo=nodes[j+k]-p[k],hi=nodes[j+k+3]-p[k];
      if(!d[k]){
        if(lo>0||hi<0)far=-1;
      }else{
        const a=lo/d[k],b=hi/d[k];
        near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
      }
      if(near>far)break;
    }
    if(near>far)continue;
    if(node<base){stack.push(node*2,node*2+1);continue;}
    const start=(node-base)*LEAF;
    for(let i=start;i<Math.min(start+LEAF,ids.length);i++){
      if(--budget.left<0)return false;
      const f=ids[i];
      if(!ignore?.has(f)&&rayTriangle(p,d,points(g,f))<Infinity)return false;
    }
  }
  return true;
}
// Check the swept boxes of two proposed group edits. Start events precede
// coincident ends so a point or edge contact counts. A bounded unresolved
// search prevents simultaneous edits, just as a confirmed contact does.
function sweptContact(first,second){
  const boxes=[first,second],bounds=box();
  for(const a of boxes){
    if(!(a instanceof Float32Array)||a.length%6)throw Error('Ungültige Bewegungsräume.');
    if(a.length>960000)return true;
    for(let i=0;i<a.length;i+=6)for(let k=0;k<3;k++){
      if(!Number.isFinite(a[i+k])||!Number.isFinite(a[i+k+3])||a[i+k]>a[i+k+3])throw Error('Ungültiger Bewegungsraum.');
      bounds[k]=Math.min(bounds[k],a[i+k]);bounds[k+3]=Math.max(bounds[k+3],a[i+k+3]);
    }
  }
  if(!first.length||!second.length)return false;
  const split=first.length/6,events=new Uint32Array(2*(split+second.length/6));
  for(let i=0;i<events.length;i++)events[i]=i;
  let axis=0;
  for(let k=1;k<3;k++)if(bounds[k+3]-bounds[k]>bounds[axis+3]-bounds[axis])axis=k;
  const coord=e=>{
    const f=e>>>1,side=f>=split?1:0;
    return boxes[side][6*(side?f-split:f)+axis+(e%2)*3];
  };
  events.sort((i,j)=>coord(i)-coord(j)||(i%2)-(j%2));
  const active=[new Set(),new Set()];let checks=0;
  for(const event of events){
    const f=event>>>1,side=f>=split?1:0,i=6*(side?f-split:f),a=boxes[side],b=boxes[1-side];
    if(event%2){active[side].delete(i);continue;}
    for(const j of active[1-side]){
      if(++checks>500000)return true;
      if(a[i]<=b[j+3]&&b[j]<=a[i+3]&&a[i+1]<=b[j+4]&&b[j+1]<=a[i+4]&&a[i+2]<=b[j+5]&&b[j+2]<=a[i+5])return true;
    }
    active[side].add(i);
  }
  return false;
}
const api={prepare,queryGroup,faceBox,points,intersects,rayTriangle,clearRay,sweptContact};
root.SurfaceSpatial214=api;if(typeof module==='object')module.exports=api;
})(globalThis);
