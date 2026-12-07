/* Service worker: la app funciona sin conexión y se actualiza sola cuando hay versión nueva en GitHub */
const CACHE='legionella-v1';
const CORE=["./","./index.html","./manifest.webmanifest","./icons/icon-192.png","./icons/icon-512.png",   "./lib/FileSaver.js",   "./lib/docxtemplater.min.js",   "./lib/exceljs.min.js",   "./lib/html2canvas.min.js",   "./lib/jspdf.plugin.autotable.min.js",   "./lib/jspdf.umd.min.js",   "./lib/jszip.min.js",   "./lib/pdf-lib.min.js",   "./lib/pizzip.js",   "./lib/xlsx.full.min.js", ];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==location.origin)return;
  /* la página: primero la red (para tener siempre la última versión), si no hay conexión, la guardada */
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')){
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put('./index.html',cp));return res;}).catch(()=>caches.match('./index.html')));return;}
  /* librerías e iconos: primero la caché */
  e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp));return res;})));});
