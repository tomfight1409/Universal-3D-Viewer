/* Translate group-local worker results into the chunk format used by WebGL and .u3dv. */
(function(root){
'use strict';
function colors(group, faces, core) {
  const idx=group.top.idx, current=new Uint32Array(faces.length), original=new Uint32Array(faces.length);
  const first=new Map(), locked=new Set();
  let block=0;
  for(let n=0;n<faces.length;n++) {
    const f=faces[n];
    while(group.chunks[block].local+group.chunks[block].n<=f) block++;
    const chunk=group.chunks[block], t=f-chunk.local;
    for(const [array,out] of [[chunk.c,current],[chunk.original,original]]) {
      const key=core.faceKey(array,t);
      out[n]=core.sameFlat(array,t*9,key)?key:0xffffffff;
    }
    for(let k=0;k<3;k++) {
      const v=idx[3*f+k], i=first.get(v);
      if(current[n]===0xffffffff || original[n]===0xffffffff ||
        (i!==undefined && (current[i]!==current[n] || original[i]!==original[n]))) locked.add(v);
      if(i===undefined) first.set(v,n);
    }
  }
  return {current,original,lockedVertices:Uint32Array.from(locked)};
}
function materialize(group,faces,fit) {
  const idx=group.top.idx, moved=new Map(), byParent=new Map(), removed=new Set(fit.patch?.replace||[]);
  const selected=new Set(faces), result=new Map();
  if(fit.positions.length!==3*fit.vertices.length) throw Error('Unvollständige Punktänderung.');
  for(let n=0;n<fit.vertices.length;n++) moved.set(fit.vertices[n],n*3);
  const patch=fit.patch;
  if(patch) {
    if(patch.positions.length!==9*patch.parents.length) throw Error('Unvollständige Ersatzfläche.');
    for(const f of removed) if(!selected.has(f)) throw Error('Ersatzfläche außerhalb der Auswahl.');
    for(let n=0;n<patch.parents.length;n++){
      const f=patch.parents[n];
      if(!selected.has(f)) throw Error('Farbquelle außerhalb der Auswahl.');
      if(!byParent.has(f)) byParent.set(f,[]);
      byParent.get(f).push(n);
    }
  }
  let begin=0;
  for(const c of group.chunks){
    const from=begin;
    while(begin<faces.length&&faces[begin]<c.local+c.n) begin++;
    if(begin===from) continue;
    let count=c.n, changed=false;
    for(let n=from;n<begin;n++){
      const f=faces[n];
      if(removed.has(f)){count--;changed=true;}
      if(byParent.has(f)){count+=byParent.get(f).length;changed=true;}
      if(!changed) for(let j=0;j<3;j++) if(moved.has(idx[f*3+j])) changed=true;
    }
    if(!changed) continue;
    const rewrite=!!patch && (count!==c.n||faces.subarray(from,begin).some(f=>removed.has(f)||byParent.has(f)));
    const p=new Float32Array(count*9), rgb=rewrite?new Uint8Array(count*9):c.c, original=rewrite?new Uint8Array(count*9):c.original;
    let out=0;
    for(let i=0;i<c.n;i++){
      const f=c.local+i, j=i*9;
      if(!removed.has(f)){
        p.set(c.p.subarray(j,j+9),out);
        for(let k=0;k<3;k++){
          const offset=moved.get(idx[f*3+k]);if(offset===undefined) continue;
          if(!selected.has(f)) throw Error('Punktbewegung überschreitet die Auswahl.');
          p.set(fit.positions.subarray(offset,offset+3),out+3*k);
        }
        if(rewrite){rgb.set(c.c.subarray(j,j+9),out);original.set(c.original.subarray(j,j+9),out);}
        out+=9;
      }
      for(const child of byParent.get(f)||[]){
        for(const color of [c.c,c.original]) for(let k=3;k<9;k++)
          if(color[j+k]!==color[j+k%3]) throw Error('Ersatzfläche mit mehrdeutiger Farbquelle.');
        p.set(patch.positions.subarray(child*9,child*9+9),out);
        rgb.set(c.c.subarray(j,j+9),out);original.set(c.original.subarray(j,j+9),out);out+=9;
      }
    }
    result.set(c,{p,c:rgb,original,part:group.part,label:group.label});
  }
  return result;
}
root.SurfaceRows214={colors,materialize};
if(typeof module!=='undefined') module.exports=root.SurfaceRows214;
})(globalThis);
