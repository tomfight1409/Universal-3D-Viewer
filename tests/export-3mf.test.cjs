// Run: node tests/export-3mf.test.cjs (Node 22+)
const assert=require('node:assert/strict');
const zlib=require('node:zlib');
require('../export-3mf.js');
function unzip(bytes){const b=Buffer.from(bytes),entries={};let p=0;while(b.readUInt32LE(p)===0x04034b50){let method=b.readUInt16LE(p+8),n=b.readUInt16LE(p+26),extra=b.readUInt16LE(p+28),size=b.readUInt32LE(p+18),raw=b.readUInt32LE(p+22),name=b.subarray(p+30,p+30+n).toString();p+=30+n+extra;const payload=b.subarray(p,p+size);entries[name]=method===8?zlib.inflateRawSync(payload).toString():payload.toString();assert.equal(Buffer.byteLength(entries[name]),raw);p+=size;}return entries;}
(async()=>{let g={label:'Test',xyz:new Float32Array([0,0,0,1,0,0,0,1,0]),idx:new Uint32Array([0,1,2]),chunks:[{c:new Uint8Array([0,0,255,0,0,255,0,0,255])}]},run=opts=>Safe3MF.create([g],'millimeter',opts,()=>{},async()=>{});
let r=await run({mode:'auto'}),a=unzip(await r.blob.arrayBuffer());assert(r.bambu);assert(a['3D/3dmodel.model'].includes('p1="0" p2="0" p3="0" paint_color="4"'));assert.equal(JSON.parse(a['Metadata/project_settings.config']).filament_colour[0],'#0000FF');
let saved=globalThis.CompressionStream;globalThis.CompressionStream=class{constructor(f){if(f==='deflate-raw')throw Error('unsupported');return new saved(f);}};r=await run({mode:'bambu'});assert(r.compressed);assert.equal(unzip(await r.blob.arrayBuffer())['3D/3dmodel.model'],a['3D/3dmodel.model']);
globalThis.CompressionStream=undefined;r=await run({mode:'standard'});assert(!r.compressed&&!r.bambu);assert(!unzip(await r.blob.arrayBuffer())['3D/3dmodel.model'].includes('paint_color'));globalThis.CompressionStream=saved;
g.chunks[0].c[0]=255;r=await run({mode:'auto'});assert(!r.bambu);assert(unzip(await r.blob.arrayBuffer())['3D/3dmodel.model'].includes('m:colorgroup'));await assert.rejects(run({mode:'bambu'}));console.log('3MF export modes passed.');
})().catch(e=>{console.error(e);process.exitCode=1;});
