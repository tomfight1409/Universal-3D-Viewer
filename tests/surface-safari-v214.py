"""Run the viewer, its Worker, WebGL2 and IndexedDB in the installed macOS Safari.
Pass the optional four-color Trike 3MF path to run the full-size reference check.
"""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
import secrets
import shutil
import subprocess
from threading import Event, Thread
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
(async () => {
  const wait = async (test, label) => {
    const end = Date.now() + 120000;
    do {
      if (await test()) return;
      if ($('loadnotice').classList.contains('error')) throw Error($('loadnotice').textContent);
      await new Promise(resolve => setTimeout(resolve, 75));
    } while (Date.now() < end);
    throw Error(label + ' · ' + $('loadnotice').textContent + ' · ' + $('surfaceStatus').textContent);
  };
  const stage = name => fetch('/stage-TOKEN', {method:'POST', body:name});
  let report;
  try {
    if (!window.PaintEditor || !gl || !prog) throw Error('WebGL2/Editor');
    await stage('WebGL2 bereit');
    let file;
    if (REFERENCE) {
      const response = await fetch('/model-TOKEN');
      if (!response.ok) throw Error('3MF');
      file = new File([await response.blob()], 'Safari-Test.3mf');
    } else {
      const obj = [];
      for (let x=0; x<=16; x++) for (let y=0; y<=16; y++)
        obj.push('v '+[x,y,x===8 && y===8 ? -.5 : 0,.5,.5,.65].join(' '));
      for (let x=0; x<16; x++) for (let y=0; y<16; y++) {
        const a=x*17+y+1, b=a+17;
        obj.push('f '+[a,b,b+1].join(' '),'f '+[a,b+1,a+1].join(' '));
      }
      file = new File([obj.join('\\n')], 'Safari-Test.obj');
    }
    await stage('Testdatei geladen');
    const dt = new DataTransfer();
    dt.items.add(file);
    $('stage').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:dt}));
    const target = REFERENCE ? 2268770 : 512;
    await wait(() => tri===target && !worker, 'Import');
    await stage('Viewerimport abgeschlossen');
    if (REFERENCE && lastPalette.length!==4) throw Error('Importpalette');
    $('repairOpen').click();
    $('surfaceAnalyze').click();
    await wait(() => $('surfaceStatus').textContent.includes('Analyse abgeschlossen'), 'Worker');
    if (!$('surfaceReport').textContent.includes('Vertiefung') || !meshes.some(m=>PaintEditor.surfaceMesh(m))) throw Error('Geometriemarkierung');
    await stage('Worker und Markierungen geprüft');
    $('backupNow').click();
    const snapshot = async () => (await ProjectBackup2135.list()).find(r=>r.name===file.name);
    await wait(snapshot, 'IndexedDB');
    const record = await ProjectBackup2135.load((await snapshot()).id);
    if (record.projectMeta.triangles!==target || !record.chunks.every(c=>c.c.length===c.p.length && c.original.length===c.p.length))
      throw Error('Unvollständige Sicherung');
    report = {pass:true, userAgent:navigator.userAgent, faces:tri, palette:lastPalette.length,
      graphics:gl.getParameter(gl.VERSION), chunks:record.chunks.length};
    await ProjectBackup2135.remove(record.projectMeta.id);
  } catch (e) { report = {pass:false, error:String(e)}; }
  document.title='Lokale Safari-Prüfung abgeschlossen';
  document.body.replaceChildren(Object.assign(document.createElement('p'),{textContent:
    (report.pass?'Viewer-Prüfung bestanden.':'Viewer-Prüfung fehlgeschlagen. '+report.error)+' Dieser Tab kann geschlossen werden.'}));
  await fetch('/result-TOKEN',{method:'POST',body:JSON.stringify(report)});
})();
"""


def run(model):
    token = secrets.token_urlsafe(20)
    probe = SCRIPT.replace('TOKEN', token).replace('REFERENCE', 'true' if model else 'false')
    report = {}
    finished = Event()

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            if model and self.path == '/model-' + token:
                self.send_response(200)
                self.send_header('Content-type', 'application/octet-stream')
                self.send_header('Content-Length', str(model.stat().st_size))
                self.end_headers()
                with model.open('rb') as src:
                    shutil.copyfileobj(src, self.wfile)
                return
            name = urlparse(self.path).path.lstrip('/')
            if not re.fullmatch(r'[\w.-]+\.(?:html|js|webmanifest|png)', name) or not (ROOT / name).is_file():
                self.send_error(404)
                return
            data = (ROOT / name).read_bytes()
            if self.path == '/viewer-v214-beta.html?test=' + token:
                data = data.replace(b'</body>', b'<script>' + probe.encode() + b'</script></body>')
            mime = {'js':'application/javascript', 'html':'text/html; charset=utf-8', 'png':'image/png'}
            self.send_response(200)
            self.send_header('Content-Type', mime.get(name.rsplit('.', 1)[-1], 'application/json'))
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_POST(self):
            size = int(self.headers.get('Content-Length', 0))
            if self.path == '/stage-' + token and 0 < size < 200:
                print(self.rfile.read(size).decode(), flush=True)
                self.send_response(200)
                self.end_headers()
                return
            if self.path != '/result-' + token or not 0 < size < 8000:
                self.send_error(400)
                return
            report.update(json.loads(self.rfile.read(size)))
            self.send_response(200)
            self.end_headers()
            finished.set()

        def log_message(self, *args):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{server.server_port}/viewer-v214-beta.html?test={token}'
        subprocess.run(['open', '-a', 'Safari', url], check=True)
        finished.wait(200)
        server.shutdown()
    print(json.dumps(report or {'error':'Kein Ergebnis aus Safari.'}, ensure_ascii=False))
    return bool(report.get('pass'))


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('--trike', type=Path, help='Pfad zur Vierfarben-Referenzdatei')
    opts = args.parse_args()
    if opts.trike and not opts.trike.is_file():
        args.error('Keine lesbare 3MF-Datei.')
    raise SystemExit(0 if run(opts.trike) else 1)
