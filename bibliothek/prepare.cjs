// Copy only the gallery code and the viewer's public model codecs into a separate Sites starter.
const {readFileSync:read,writeFileSync:write,cpSync:copy,existsSync:has}=require('node:fs');
const {join,resolve}=require('node:path');
const src=resolve(__dirname,'..'), site=resolve(process.argv[2]||'.');
if(site===src||!has(join(site,'worker/index.ts'))) throw Error('Separates Sites-Projekt angeben.');
const file=name=>read(join(src,name),'utf8');
for(const part of ['app','db','public','drizzle']){
 if(has(join(__dirname,part)))copy(join(__dirname,part),join(site,part),{recursive:true});
}
const viewer=file('viewer-v214-beta.html');
const i=viewer.indexOf('function makeImporter('),j=viewer.indexOf('let strokePickScale',i);
if(i<0||j<i||viewer.slice(i,j).includes('<script'))throw Error('Viewer-Importgrenze prüfen');
write(join(site,'public/codec.js'),[file('editor-core.js'),file('import-3mf-v214.js'),viewer.slice(i,j),file('export-3mf.js')].join('\n'));
const manifest=join(site,'.openai/hosting.json');
write(manifest, JSON.stringify({...JSON.parse(read(manifest,'utf8')),d1:'DB',r2:'BUCKET'},null,2)+'\n');
