// Node 24. Exercise the original pointer handlers and read back the matrix sent to WebGL.
const {strict:assert}=require('node:assert');
const {test}=require('node:test');
const {renderer}=require('./app/render.ts');

function view(){
 const uniforms={};
 const gl=new Proxy({
  getShaderParameter:()=>true,getProgramParameter:()=>true,
  getUniformLocation:(_program,name)=>name,
  uniform2f:(name,x,y)=>{uniforms[name]=[x,y];},
  uniformMatrix3fv:(name,_transpose,m)=>{uniforms[name]=m;}
 },{get:(o,k)=>o[k]??(()=>({}))});
 const canvas=Object.assign(new EventTarget(),{clientWidth:360,clientHeight:420,
   getContext:()=>gl,setPointerCapture(){}});
 let pending;
 global.window={devicePixelRatio:1};
 global.ResizeObserver=class{observe(){}disconnect(){}};
 global.requestAnimationFrame=f=>{pending=f;return 1;};
 global.cancelAnimationFrame=()=>{pending=null;};
 const ui=renderer(canvas,{min:[-1,-1,-1],max:[1,1,1],chunks:[{
  p:new Float32Array([0,1,0,1,0,0,0,0,1]),c:new Uint8Array(9)
 }]});
 const send=(type,id,x,y,pointerType='touch',buttons=1)=>{
  canvas.dispatchEvent(Object.assign(new Event(type),{pointerId:id,clientX:x,clientY:y,pointerType,buttons}));
  pending?.();pending=null;
 };
 // GLSL uses column-major matrices. The vertex shader negates view Z, so +Z faces the viewer.
 const m=uniforms.rotation,front=[m[2],m[5],m[8]];
 const frontX=()=>front.reduce((sum,v,i)=>sum+v*uniforms.rotation[i*3],0);
 const press=key=>{
  canvas.dispatchEvent(Object.assign(new Event('keydown'),{key}));
  pending?.();pending=null;
 };
 return {send,ui,frontX,uniforms,press};
}
for(const input of ['mouse','touch','pen'])for(const dx of [-24,24])test(input+' front follows dx '+dx,()=>{
 const {send,ui,frontX}=view();
 send('pointerdown',1,150,180,input);
 send('pointermove',1,150+dx,180,input);
 assert.equal(Math.sign(frontX()),Math.sign(dx));
 send('pointercancel',1,150+dx,180,input);
 ui.reset();send('pointermove',1,200,180,input);
 assert.ok(Math.abs(frontX())<1e-10);
 ui.dispose();
});
test('pinch pans and zooms without orbiting',()=>{
 const {send,ui,uniforms}=view(),{rotation,scale}=uniforms;
 send('pointerdown',1,100,150);send('pointerdown',2,200,150);
 send('pointermove',2,235,150);
 assert.deepEqual(uniforms.rotation,rotation);assert.ok(uniforms.scale[0]>scale[0]);assert.ok(uniforms.shift[0]>0);
 ui.dispose();
});
test('right mouse drag still pans without rotating',()=>{
 const {send,ui,uniforms}=view(),{rotation}=uniforms;
 send('pointerdown',1,150,180,'mouse',2);send('pointermove',1,174,180,'mouse',2);
 assert.deepEqual(uniforms.rotation,rotation);assert.ok(uniforms.shift[0]>0);ui.dispose();
});
for(const [key,sign] of [['ArrowLeft',-1],['ArrowRight',1]])test(key+' follows horizontal drag',()=>{
 const {press,ui,frontX}=view();
 press(key);
 assert.equal(Math.sign(frontX()),sign);
 ui.dispose();
});
