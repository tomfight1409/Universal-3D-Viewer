'use strict';
const { build } = require('../surface-analysis-v214');
function foldedCrater(count=21, witnessRings=3, boundary=-Infinity) {
  const xyz=[0,0,-.52], idx=[], faces=[], pocket=[];
  const radii=[.14,.36,.29,.45,.57,.73,.92,1.12,1.38,1.70], heights=[-.49,-.40,-.22,-.04,0,0,0,0,0,0];
  const id=(r,a)=>1+r*count+(a+count)%count;
  for(let r=0;r<radii.length;r++)for(let a=0;a<count;a++){
    const base=2*Math.PI*a/count,t=base+(r<4?.06*Math.sin(4*base+r*1.1):0),wave=.12*Math.sin(5*t+.24*Math.min(r,4))+.09*Math.sin(3*t+.4);
    const radius=radii[r]*(1+wave);
    xyz.push(radius*Math.cos(t),radius*Math.sin(t),heights[r]+(r<4?.050*Math.cos(4*t+1.5*r)+.034*Math.sin(7*t+r):0));
  }
  for(let a=0;a<count;a++){pocket.push(idx.length/3);idx.push(0,id(0,a),id(0,a+1));}
  for(let r=0;r<radii.length-1;r++)for(let a=0;a<count;a++){
    if(r<witnessRings)pocket.push(idx.length/3,idx.length/3+1);
    idx.push(id(r,a),id(r+1,a),id(r+1,a+1), id(r,a),id(r+1,a+1),id(r,a+1));
  }
  const witness=new Set(pocket);
  for(let f=0;f<count+2*count*(radii.length-2);f++){
    const meanX=idx.slice(3*f,3*f+3).reduce((sum,v)=>sum+xyz[3*v],0)/3;
    if(witness.has(f)||meanX>boundary)faces.push(f);
  }
  const g=build({xyz:Float32Array.from(xyz), idx:Uint32Array.from(idx)}), selection=Uint32Array.from(faces);
  const opt={strength:1,maxMove:.8, current:selection.map(()=>7),original:selection.map(()=>9),
    pockets:[{faces:Uint32Array.from(pocket),normal:[0,0,1]}]};
  return {g,selection,pocket,opt};
}
function closedFoldedCrater(count=19){
  const {g}=foldedCrater(count),xyz=[...g.xyz],idx=[...g.idx];
  // Narrow the folded lip and close the fixture with a connected rear wall.
  for(let a=0;a<count;a++){const i=3*(1+2*count+a);xyz[i]*=.9;xyz[i+1]*=.9;}
  const outer=g.vertices-count,base=g.vertices;
  for(let a=0;a<count;a++)xyz.push(xyz[3*(outer+a)],xyz[3*(outer+a)+1],-.95);
  const floor=xyz.length/3;xyz.push(0,0,-.95);
  for(let a=0;a<count;a++){
    const b=(a+1)%count;
    idx.push(outer+a,base+a,base+b,outer+a,base+b,outer+b,base+a,floor,base+b);
  }
  return build({xyz:Float32Array.from(xyz),idx:Uint32Array.from(idx)});
}
module.exports={foldedCrater,closedFoldedCrater};
