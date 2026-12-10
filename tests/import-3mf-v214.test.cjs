/* Run with node --test tests/import-3mf-v214.test.cjs. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const import3MF214 = require('../import-3mf-v214.js');
require('../editor-core.js');
require('../export-3mf.js');
require('../project-backup-v2135.js');

const page = fs.readFileSync(path.join(__dirname, '../viewer-v214-beta.html'), 'utf8');
const importerSource = page.slice(page.indexOf('function makeImporter('), page.indexOf('\n}', page.indexOf('return async function(f)'))+2);
const makeImporter = new Function('import3MF214', importerSource+'; return makeImporter;')(import3MF214);
const parse = makeImporter(()=>{});

function archive(entries) {
  const local = [], central = [];
  let offset = 0;
  for (const [name,text] of Object.entries(entries)) {
    const data = Buffer.from(text);
    const crc = (PaintCore.crcUpdate(0xffffffff,data)^0xffffffff)>>>0;
    const h = PaintCore.zipHeader(name,0,crc,data.length,data.length);
    central.push(PaintCore.zipHeader(name,0,crc,data.length,data.length,offset));
    local.push(h,data); offset += h.length+data.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(central.length,8);end.writeUInt16LE(central.length,10);
  end.writeUInt32LE(central.reduce((n,h)=>n+h.length,0),12);end.writeUInt32LE(offset,16);
  return new File([...local,...central,end],'test.3mf');
}
const mesh = '<object id="1"><mesh><vertices><vertex x="0" y="0" z="0"/><vertex x="1" y="0" z="0"/><vertex x="0" y="1" z="0"/></vertices><triangles><triangle v1="0" v2="1" v3="2" paint_color="0C"/><triangle v1="2" v2="1" v3="0"/></triangles></mesh></object>';
function source(componentPath = 'Objects/sub.model') {
  const component = '<component objectid="1" p:path="'+componentPath+'" transform="1 0 0 0 1 0 0 0 1 0 0 2"/>';
  return {
    '3D/3dmodel.model':'<model><resources><object id="1"><components>'+component+'</components></object><object id="2"><components>'+component+'</components></object></resources><build><item objectid="1" transform="2 0 0 0 2 0 0 0 2 5 0 0"/><item objectid="2"/></build></model>',
    '3D/Objects/sub.model':'<model><resources>'+mesh+'</resources></model>',
    'Metadata/project_settings.config':'{"filament_colour":["#010203","#040506","#070809","#0A0B0C"]}',
    'Metadata/model_settings.config':'<config><object id="1"><metadata key="extruder" value="2"/></object><object id="2"><part id="1"><metadata key="extruder" value="4"/></part></object></config>'
  };
}
test('Lokale 3MF-Komponenten mit gleichen IDs, Transformationen und getrennten Filamentfarben',async()=>{
  const r=await parse(archive(source()));
  assert.deepEqual(r.warn,[]);
  assert.equal(r.chunks.length,2);
  assert.notEqual(r.chunks[0].part,r.chunks[1].part);
  const [a,b]=r.chunks;
  assert.deepEqual([...a.p.slice(0,9)],[5,0,4,7,0,4,5,2,4]);
  assert.deepEqual([...b.p.slice(0,9)],[0,0,2,1,0,2,0,1,2]);
  assert.deepEqual([...a.c.slice(0,3)],[7,8,9]);
  assert.deepEqual([...a.c.slice(9,12)],[4,5,6]);
  assert.deepEqual([...b.c.slice(9,12)],[10,11,12]);
  const rows=r.chunks.map(c=>({...c,original:c.c.slice()}));
  rows[0].c.fill(99);
  assert.deepEqual([...b.c.slice(0,3)],[7,8,9]);
  const meta={name:'Test',version:1,units:r.units,triangles:4,count:2};
  const restored=await ProjectBackup2135.unpack(ProjectBackup2135.pack(meta,rows));
  for (const [i,row] of restored.chunks.entries()) for (const prop of ['p','original','c']) assert.deepEqual(row[prop],rows[i][prop]);
});
test('Bestehender Standard-3MF-Export mit drei unterschiedlichen Eckfarben',async()=>{
  const f={xyz:new Float32Array([0,0,0,1,0,0,0,1,0]),idx:new Uint32Array([0,1,2]),
    chunks:[{c:new Uint8Array([5,6,7,0,100,20,255,255,255])}]};
  const {blob}=await Safe3MF.create([f],'millimeter',{mode:'standard'});
  const model=await parse(new File([blob],'standard.3mf'));
  assert.deepEqual(model.chunks[0].p,f.xyz);assert.deepEqual(model.chunks[0].c,f.chunks[0].c);
});
test('Unklare Malmarkierungen haben sichtbaren Importhinweis',async()=>{
  const a=source();a['3D/Objects/sub.model']=a['3D/Objects/sub.model'].replace('0C','AB12345');
  const r=await parse(archive(a));
  assert.equal(r.warn.length,1);assert.deepEqual([...r.chunks[0].c.slice(0,3)],[185,193,201]);
});
test('Fehlende, zyklische und aus dem ZIP führende Komponenten stoppen den Import',async()=>{
  for (const p of ['Objects/missing.model','../outside.model','../../outside.model','https://invalid.example/test.model','3dmodel.model']) {
    await assert.rejects(parse(archive(source(p))));
  }
});
