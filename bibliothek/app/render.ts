export type Mesh={
 chunks:{p:Float32Array,c:Uint8Array}[];
 min:number[];max:number[];dimensions:number[];triangles:number;
 files:Record<string,Blob>;warnings:string[];
};
export function renderer(canvas:HTMLCanvasElement,mesh:Mesh,photo=false){
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:photo});
 if(!context)throw Error('WebGL 2 ist nicht verfügbar. Die Dateien können weiterhin heruntergeladen werden.');
 const gl=context;
 const program=gl.createProgram()!;
 const shader=(type:number,source:string)=>{
  const s=gl.createShader(type)!;
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('3D-Anzeige nicht verfügbar.');
  gl.attachShader(program,s);gl.deleteShader(s);
 };
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 point;
 layout(location=1) in vec3 color;
 uniform vec3 center;
 uniform mat3 rotation;
 uniform float unit;
 uniform vec2 scale;
 uniform vec2 shift;
 out vec3 v;
 out vec3 rgb;
 void main(){
   v=rotation*((point-center)*unit);
   rgb=color;
   gl_Position=vec4(v.xy*scale+shift,-v.z*.48,1.);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 in vec3 v;
 in vec3 rgb;
 out vec4 pixel;
 void main(){
   vec3 N=normalize(cross(dFdx(v),dFdy(v)));
   vec3 L=normalize(vec3(-.5,.75,.9));
   float diffuse=.57+.40*max(0.,dot(N,L))+.11*N.z;
   float spec=.12*pow(max(0.,dot(N,normalize(L+vec3(0,0,1)))),28.);
   pixel=vec4(rgb*diffuse+spec,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL-Fehler.');
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const loc=(s:string)=>gl.getUniformLocation(program,s);
 const center=mesh.min.map((x,j)=>(x+mesh.max[j])/2);
 gl.uniform3fv(loc('center'),center);
 let radius=0;
 const buffers=mesh.chunks.map(({p,c})=>{
   for(let i=0;i<p.length;i+=3)radius=Math.max(radius,(p[i]-center[0])**2+(p[i+1]-center[1])**2+(p[i+2]-center[2])**2);
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   const attrs=[p,c].map((data,i)=>{
     const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
     gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
     gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,i?gl.UNSIGNED_BYTE:gl.FLOAT,!!i,0,0);
     return buf;
   });
   return {vao,attrs,count:p.length/3};
 });
 gl.uniform1f(loc('unit'),1/Math.sqrt(radius));
 let yaw=0,pitch=0,zoom=1,x=0,y=0,frame=0;
 function draw(){
  frame=0;
  const dpr=photo?1:Math.min(2,window.devicePixelRatio||1);
  if(!photo){
   const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  }
  const w=canvas.width,h=canvas.height,size=Math.min(w,h)*zoom*(photo?.92:.85);
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
  gl.uniformMatrix3fv(loc('rotation'),false,[a,-b*d,b*c,b,a*d,-a*c,0,c,d]);
  gl.uniform2f(loc('scale'),size/w,size/h);
  gl.uniform2f(loc('shift'),2*x*dpr/w,-2*y*dpr/h);
  for(const entry of buffers){gl.bindVertexArray(entry.vao);gl.drawArrays(gl.TRIANGLES,0,entry.count);}
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
 function reset(){yaw=.62;pitch=.47;zoom=1;x=y=0;draw();}
 function magnify(r:number){zoom=Math.min(60,Math.max(.15,zoom*r));schedule();}
 const pointers=new Map<number,PointerEvent>();
 const listeners=new AbortController(),opt={signal:listeners.signal};
 const resize=new ResizeObserver(schedule);
 if(!photo){
  resize.observe(canvas);
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),opt);
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);},opt);
  for(const type of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(type,e=>pointers.delete((e as PointerEvent).pointerId),opt);
  canvas.addEventListener('pointermove',e=>{
   const prev=pointers.get(e.pointerId);if(!prev)return;
   pointers.set(e.pointerId,e);const dx=e.clientX-prev.clientX,dy=e.clientY-prev.clientY;
   if(pointers.size===2){
    const t=[...pointers.values()].find(p=>p.pointerId!==e.pointerId)!;
    const dist=(q:PointerEvent)=>Math.hypot(q.clientX-t.clientX,q.clientY-t.clientY);
    magnify(dist(e)/Math.max(dist(prev),2));x+=dx/2;y+=dy/2;
   }else if(e.buttons===2||e.shiftKey){x+=dx;y+=dy;}
   else if(pointers.size===1){
    // Increasing yaw moves the front of the model to the left on screen.
    yaw+=(e.pointerType==='touch'?-dx:dx)*.009;
    pitch+=dy*.009;
   }
   schedule();
  },opt);
  canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.0015));},{...opt,passive:false});
  canvas.addEventListener('keydown',e=>{
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','Home'].includes(e.key))return;
   e.preventDefault();
   if(e.key==='Home')reset();
   if(e.key==='+'||e.key==='-')magnify(e.key==='+'?1.22:.82);
   yaw+=e.key==='ArrowLeft'?-.13:e.key==='ArrowRight'?.13:0;
   pitch+=e.key==='ArrowUp'?-.13:e.key==='ArrowDown'?.13:0;schedule();
  },opt);
 }
 reset();
 return {reset,magnify,dispose(){
  cancelAnimationFrame(frame);resize.disconnect();listeners.abort();
  for(const b of buffers){b.attrs.forEach(a=>gl.deleteBuffer(a));gl.deleteVertexArray(b.vao);}
  gl.deleteProgram(program);
  if(photo)gl.getExtension('WEBGL_lose_context')?.loseContext();
 }};
}
