/* V2.9.9: full-resolution, memory-bounded visible-face readback. */
(function(root){
'use strict';
function readVisible(w,h,n,read,maxBytes=4*1024*1024){
 if(![w,h,n,maxBytes].every(Number.isSafeInteger)||w<1||h<1||n<1||n>16777214||maxBytes<4*w)throw Error('Ungültige Sichtbarkeitsprüfung.');
 let mask=new Uint8Array(n),rows=Math.max(1,Math.floor(maxBytes/(w*4))),data=new Uint8Array(w*Math.min(h,rows)*4),count=0;
 for(let y=0;y<h;y+=rows){let r=Math.min(rows,h-y),size=w*r*4,view=data.subarray(0,size);read(0,y,w,r,view);for(let i=0;i<size;i+=4){let t=view[i]*65536+view[i+1]*256+view[i+2]-1;if(t>=0&&t<n&&!mask[t]){mask[t]=1;count++;}}}
 return {mask,count};
}
root.VisibleReadback={readVisible};
})(globalThis);
