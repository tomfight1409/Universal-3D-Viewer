const CACHE='universal-3d-viewer-v2.0';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./viewer-v1.2.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('universal-3d-viewer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;const urls=ASSETS.map(a=>new URL(a,self.registration.scope).href);if(!urls.includes(r.url)&&r.mode!=='navigate')return;if(!r.url.startsWith(self.registration.scope))return;e.respondWith(fetch(r).catch(async()=>await caches.match(r)|| (r.mode==='navigate'?await caches.match(new URL('./index.html',self.registration.scope).href):Response.error())||Response.error()));});
