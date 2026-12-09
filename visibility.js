/* V2.9.2: independent, non-destructive per-face visibility masks. */
(function(root){
'use strict';
function count(mask){let n=0;if(mask)for(let v of mask)n+=v?1:0;return n;}
function change(previous,selected,n,mode){if(!Number.isInteger(n)||n<0||previous&&previous.length!==n||selected&&selected.length!==n||!['hide','isolate'].includes(mode))throw Error('Ungültige Sichtbarkeitsmaske.');let next=previous?previous.slice():new Uint8Array(n),changed=0,total=0;for(let i=0;i<n;i++){let hide=mode==='hide'?!!selected?.[i]:!selected?.[i];if(hide&&!next[i]){next[i]=1;changed++;}total+=next[i]?1:0;}return {mask:total?next:null,changed,total};}
function vertexMask(mask,offset,n){if(!mask)return null;let out=null;for(let i=0;i<n;i++)if(mask[offset+i]){if(!out)out=new Uint8Array(n*3);out.fill(1,i*3,i*3+3);}return out;}
function visibleIDs(data,n){if(data.length%4||!Number.isInteger(n)||n<1||n>16777214)throw Error('Ungültiger Sichtbarkeitspuffer.');let mask=new Uint8Array(n),count=0;for(let i=0;i<data.length;i+=4){let t=data[i]*65536+data[i+1]*256+data[i+2]-1;if(t>=0&&t<n&&!mask[t]){mask[t]=1;count++;}}return {mask,count};}
root.FaceVisibility={count,change,vertexMask,visibleIDs};
})(globalThis);
