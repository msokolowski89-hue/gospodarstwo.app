/* Trzyma aplikację na telefonie, żeby otwierała się bez internetu.
   Po każdej zmianie plików podnieś WERSJA. */
const WERSJA="obora-11";
const PLIKI=["./", "manifest.webmanifest", "ikona-180.png", "ikona-192.png", "../firebase-config.js", "fonty/barlow-condensed-latin-800-normal.woff2", "fonty/barlow-condensed-latin-ext-800-normal.woff2", "fonty/barlow-latin-400-normal.woff2", "fonty/barlow-latin-600-normal.woff2", "fonty/barlow-latin-ext-400-normal.woff2", "fonty/barlow-latin-ext-600-normal.woff2", "lib/firebase-app-compat.js", "lib/firebase-auth-compat.js", "lib/firebase-firestore-compat.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(WERSJA).then(c=>c.addAll(PLIKI.map(p=>new Request(p,{cache:"reload"})))).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("obora-")&&x!==WERSJA).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(caches.open(WERSJA).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
