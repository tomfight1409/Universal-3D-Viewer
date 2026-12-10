/* Self-contained for both the import worker and its cooperative fallback. */
async function import3MF214(file, helpers) {
  const {MeshBuilder, Vertices, attrs, color, neutral, identity, transform, compose, report, cooperative} = helpers;
  const decoder = new TextDecoder();
  const warnings = new Set();
  const end = new Uint8Array(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer());
  const tail = new DataView(end.buffer);
  let eocd = -1;
  for (let i = end.length - 22; i >= 0; i--) {
    if (tail.getUint32(i, true) === 0x06054b50 && i + 22 + tail.getUint16(i + 20, true) === end.length) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw Error('Keine gültige 3MF/ZIP-Datei.');
  const offset = tail.getUint32(eocd + 16, true), size = tail.getUint32(eocd + 12, true);
  const count = tail.getUint16(eocd + 10, true);
  if (offset === 0xffffffff || count === 65535 || size > 16 * 1024 * 1024 || offset + size > file.size) {
    throw Error('ZIP-Verzeichnis zu groß oder ungültig.');
  }
  const bytes = new Uint8Array(await file.slice(offset, offset + size).arrayBuffer());
  const cd = new DataView(bytes.buffer), entries = new Map();
  for (let i = 0, p = 0; i < count; i++) {
    if (p + 46 > bytes.length || cd.getUint32(p, true) !== 0x02014b50) throw Error('ZIP-Verzeichnis beschädigt.');
    const n = cd.getUint16(p + 28, true), extra = cd.getUint16(p + 30, true), comment = cd.getUint16(p + 32, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + n));
    if (entries.has(name)) throw Error('Mehrdeutiger Dateiname im 3MF-Paket.');
    entries.set(name, {name, method:cd.getUint16(p + 10,true), length:cd.getUint32(p + 24,true),
      packed:cd.getUint32(p + 20,true), offset:cd.getUint32(p + 42,true)});
    p += 46 + n + extra + comment;
  }
  async function stream(entry) {
    const h = new DataView(await file.slice(entry.offset, entry.offset + 30).arrayBuffer());
    if (h.getUint32(0, true) !== 0x04034b50) throw Error('ZIP-Dateikopf beschädigt.');
    const start = entry.offset + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    if (start + entry.packed > offset) throw Error('Ungültiger ZIP-Datenbereich.');
    let data = file.slice(start, start + entry.packed).stream();
    if (entry.method === 8) data = data.pipeThrough(new DecompressionStream('deflate-raw'));
    else if (entry.method !== 0) throw Error('Nicht unterstützte ZIP-Kompression.');
    return data.pipeThrough(new TextDecoderStream()).getReader();
  }
  async function read(entry, onText, limit = 768 * 1024 * 1024) {
    if (entry.length > limit) throw Error('3MF-Datei überschreitet das Speicherlimit.');
    const reader = await stream(entry);
    let chars = 0;
    try {
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        chars += value.length;
        if (chars > limit) throw Error('3MF-Daten zu groß.');
        onText(value);
      }
    } finally { await reader.cancel(); }
  }
  async function metadata(name) {
    const entry = entries.get(name);
    if (!entry || entry.length > 4 * 1024 * 1024) return '';
    let text = '';
    await read(entry, s => { text += s; }, 4 * 1024 * 1024);
    return text;
  }
  const root = [...entries.keys()].find(n => n.toLowerCase() === '3d/3dmodel.model') ||
    [...entries.keys()].find(n => /\.model$/i.test(n));
  if (!root) throw Error('3MF enthält kein Modell.');
  let filaments = [];
  const settings = await metadata('Metadata/project_settings.config');
  if (settings) {
    try {
      const colors = JSON.parse(settings).filament_colour;
      if (Array.isArray(colors)) filaments = colors.map(s => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(s) ? color(s) : null);
    } catch { warnings.add('Filamentpalette konnte nicht gelesen werden.'); }
  }
  // For a default (unpainted) triangle, inherit the material of its actual build
  // instance. Store its offsets sparsely until the component has been resolved.
  const defaults = new Map(), partDefaults = new Map();
  const modelSettings = await metadata('Metadata/model_settings.config');
  for (const match of modelSettings.matchAll(/<object\s+([^>]*)>([\s\S]*?)<\/object>/g)) {
    const id = attrs(match[1]).id, body = match[2];
    const extruder = section => {
      for (const m of section.matchAll(/<metadata\s+[^>]*>/g)) {
        const a = attrs(m[0]);
        if (a.key === 'extruder' && Number(a.value) > 0) return Number(a.value) - 1;
      }
    };
    defaults.set(id, extruder(body.split(/<part\s/)[0]));
    for (const p of body.matchAll(/<part\s+([^>]*)>([\s\S]*?)<\/part>/g)) {
      partDefaults.set(id + '/' + attrs(p[1]).id, extruder(p[2]));
    }
  }
  const docs = new Map(), paintIndex = {'4':0,'8':1,'0C':2,'1C':3};
  let triangles = 0, lastMB = 0, totalChars = 0;
  function reference(current, path) {
    if (!path) return current;
    // OPC package paths never resolve to the network or local filesystem.
    if (/[:?#\\]/.test(path)) throw Error('Ungültiger 3MF-Komponentenpfad.');
    const result = path.startsWith('/') ? [] : current.split('/').slice(0,-1);
    for (const part of path.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') { if (!result.length) throw Error('Komponentenpfad außerhalb des Pakets.'); result.pop(); }
      else result.push(part);
    }
    const name = result.join('/');
    if (!entries.has(name)) throw Error('Referenzierte 3MF-Komponente fehlt.');
    return name;
  }
  async function parse(name) {
    if (docs.has(name)) return docs.get(name);
    const doc = {objects:new Map(), build:[], unit:'millimeter'};
    docs.set(name, doc);
    const palettes = new Map();
    let obj, palette, rest = '';
    const tags = /<\/?(?:[\w.-]+:)?(?:model|basematerials|colorgroup|base|color|object|vertex|triangle|component|item)(?=[\s/>])[^>]*>/g;
    function consume(tag) {
      const kind = tag.match(/^<\/?(?:[\w.-]+:)?([\w.-]+)/)[1];
      if (tag.startsWith('</')) {
        if (kind === 'object' && obj) {
          obj.chunks = obj.mesh.done(); delete obj.v; delete obj.mesh; obj = null;
        }
        if (kind === 'basematerials' || kind === 'colorgroup') palette = null;
        return;
      }
      const a = attrs(tag);
      if (kind === 'vertex' && obj) { obj.v.push(+a.x,+a.y,+a.z); return; }
      if (kind === 'triangle' && obj) {
        const colors = palettes.get(a.pid ?? obj.pid);
        const first = +(a.p1 ?? obj.pindex ?? 0);
        let ca = colors?.[first], cb = colors?.[+(a.p2 ?? first)] ?? ca, cc = colors?.[+(a.p3 ?? first)] ?? ca;
        const code = a.paint_color || a['slic3rpe:mmu_segmentation'];
        if (!ca && code) {
          const index = paintIndex[code.toUpperCase()];
          ca = cb = cc = filaments[index];
          if (!ca) warnings.add('Komplexe Bambu-Malmarkierung oder Filament ohne RGB-Wert. Ersatzfarbe verwendet.');
        } else if (!ca && filaments.length) {
          // One bit per source triangle even for a wholly unpainted large part.
          const index = obj.mesh.total;
          const block = index >>> 15;
          (obj.defaultMasks[block] ??= new Uint32Array(1024))[(index & 32767) >>> 5] |= 1 << (index & 31);
        }
        obj.mesh.push(obj.v.get(+a.v1),obj.v.get(+a.v2),obj.v.get(+a.v3),ca ?? neutral,cb ?? neutral,cc ?? neutral);
        if (++triangles >= 0xffffff) throw Error('Modell überschreitet den Face-ID-Bereich.');
        return;
      }
      if (kind === 'model') doc.unit = a.unit || doc.unit;
      if (kind === 'basematerials' || kind === 'colorgroup') { palette = []; palettes.set(a.id,palette); }
      if ((kind === 'base' || kind === 'color') && palette) palette.push(color(a.displaycolor || a.color));
      if (kind === 'object') {
        obj = {id:a.id,label:a.name || 'Objekt ' + a.id,pid:a.pid,pindex:a.pindex,v:new Vertices(),
          mesh:new MeshBuilder(),defaultMasks:[],components:[],chunks:[]};
        if (doc.objects.has(a.id)) throw Error('Doppelte 3MF-Objekt-ID.');
        doc.objects.set(a.id,obj);
      }
      if ((kind === 'component' && obj) || kind === 'item') {
        const pathKey = Object.keys(a).find(k => k === 'path' || k.endsWith(':path'));
        const ref = {file:reference(name,a[pathKey]),id:a.objectid,m:transform(a.transform)};
        (kind === 'item' ? doc.build : obj.components).push(ref);
      }
    }
    const reader = await stream(entries.get(name));
    try {
      let chars = 0;
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        chars += value.length;
        if (chars > 768 * 1024 * 1024) throw Error('3MF-Modelldokument zu groß.');
        totalChars += value.length;
        const data = rest + value, end = data.lastIndexOf('>');
        rest = data.slice(end + 1);
        if (rest.length > 1024 * 1024) throw Error('Überlanges 3MF-Element.');
        for (const m of data.slice(0,end + 1).matchAll(tags)) consume(m[0]);
        if ((totalChars >>> 22) > lastMB) {
          lastMB = totalChars >>> 22;
          report('3MF · ' + triangles.toLocaleString('de-DE') + ' Dreiecke gelesen');
          if (cooperative) await new Promise(resolve => setTimeout(resolve,0));
        }
      }
    } finally { await reader.cancel(); }
    return doc;
  }
  const main = await parse(root), chunks = [], palette = new Set();
  let part = 0, emitted = 0;
  async function emit(ref, matrix, ancestry, rootId) {
    const key = ref.file + '#' + ref.id;
    if (ancestry.includes(key) || ancestry.length >= 100) throw Error('Zyklische oder zu tiefe Komponentenstruktur.');
    const doc = await parse(ref.file);
    if (doc.unit !== main.unit) throw Error('Unterschiedliche Maßeinheiten zwischen 3MF-Komponenten.');
    const obj = doc.objects.get(ref.id);
    if (!obj) throw Error('Referenziertes 3MF-Objekt fehlt.');
    const repeated = !!obj.emitted;
    obj.emitted = true;
    const partId = ++part, same = matrix.every((x,i) => x === identity[i]);
    if (part > 100000) throw Error('Zu viele 3MF-Instanzen.');
    const defaultColor = filaments[partDefaults.get(rootId + '/' + obj.id) ?? defaults.get(rootId) ?? 0];
    for (let index = 0; index < obj.chunks.length; index++) {
      const c = obj.chunks[index], p = same ? (repeated ? c.p.slice() : c.p) : new Float32Array(c.p.length);
      emitted += p.length / 9;
      if (emitted >= 0xffffff) throw Error('Modell überschreitet den Face-ID-Bereich.');
      if (!same) {
        for (let j = 0; j < p.length; j += 3) {
          const x=c.p[j], y=c.p[j+1], z=c.p[j+2];
          for (let k=0;k<3;k++) p[j+k]=x*matrix[k]+y*matrix[k+3]+z*matrix[k+6]+matrix[9+k];
        }
      }
      const mask = obj.defaultMasks[index];
      const rgb = (repeated || (mask && defaultColor)) ? c.c.slice() : c.c;
      for (let i=0;i<rgb.length;i+=9) {
        const face=i/9;
        if (mask && defaultColor && (mask[face>>>5] & (1<<(face&31)))) {
          for (let j=0;j<9;j+=3) rgb.set(defaultColor,i+j);
        }
        if (palette.size < 32) for (let j=i;j<i+9;j+=3) palette.add((rgb[j]<<16)|(rgb[j+1]<<8)|rgb[j+2]);
      }
      chunks.push({p,c:rgb,part:partId,label:obj.label});
      if (cooperative) await new Promise(resolve => setTimeout(resolve,0));
    }
    for (const child of obj.components) await emit(child,compose(child.m,matrix),[...ancestry,key],rootId);
  }
  if (!main.build.length) throw Error('3MF enthält keine Build-Objekte.');
  for (const ref of main.build) await emit(ref,ref.m,[],ref.id);
  return {chunks, palette:[...palette].map(k=>[(k>>>16)&255,(k>>>8)&255,k&255].join(',')),units:main.unit,warn:[...warnings]};
}
if (typeof module !== 'undefined') module.exports = import3MF214;
