// Run: node tests/smart-area.test.cjs
const assert=require('node:assert/strict');
require('../smart-area.js');require('../geometry-select.js');require('../auto-color.js');require('../editor-core.js');
const SA=SmartArea,G=GeoSelect,A=AutoColor,C=PaintCore,noop=()=>{},yieldFn=async()=>{};
function planeMesh(n){let xyz=[],idx=[];for(let y=0;y<=n;y++)for(let x=0;x<=n;x++)xyz.push(x/n,y/n,0);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let a=y*(n+1)+x,b=a+1,c=a+n+1,d=c+1;idx.push(a,b,d,a,d,c);}return {xyz:new Float32Array(xyz),idx:new Uint32Array(idx)};}
function sphereMesh(lat=16,lon=32){let xyz=[0,0,1],idx=[];for(let j=1;j<lat;j++){let t=Math.PI*j/lat;for(let i=0;i<lon;i++){let p=2*Math.PI*i/lon;xyz.push(Math.sin(t)*Math.cos(p),Math.sin(t)*Math.sin(p),Math.cos(t));}}let bot=xyz.length/3;xyz.push(0,0,-1);for(let i=0;i<lon;i++){let j=(i+1)%lon;idx.push(0,1+i,1+j);for(let k=0;k<lat-2;k++){let a=1+k*lon+i,b=1+k*lon+j,c=a+lon,d=b+lon;idx.push(a,c,b,b,c,d);}idx.push(1+(lat-2)*lon+i,bot,1+(lat-2)*lon+j);}return {xyz:new Float32Array(xyz),idx:new Uint32Array(idx)};}
(async()=>{
let p=planeMesh(16),s=sphereMesh(),gp=await A.graph(p,180,C,noop,yieldFn),gs=await A.graph(s,180,C,noop,yieldFn);
let pp=await SA.candidates(p,gp,0,G,{span:1},noop,yieldFn),ss=await SA.candidates(s,gs,150,G,{span:2},noop,yieldFn),cut=await SA.candidates(p,gp,0,G,{span:1,blocked:t=>t>=256,visible:t=>t%3!==2},noop,yieldFn);
assert(pp.list.some(x=>x.kind==='plane'&&x.ids.length===512));
assert(ss.list.some(x=>x.kind==='shape'&&x.ids.length===960));
assert(pp.list.some(x=>x.kind==='transition'));
assert(cut.list.every(x=>x.ids.every(t=>t<256&&t%3!==2)));
assert(pp.list.every((x,i)=>i===0||x.ids.length>=pp.list[i-1].ids.length));
console.log('Smart area geometry tests passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
