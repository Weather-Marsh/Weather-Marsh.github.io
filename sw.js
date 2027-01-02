// Farm app: always try the internet first, so an upload shows up the next time the app opens.
// The saved copy is only used when there is no connection.
const CACHE='farm-app-v111';
const CORE=['./','index.html','manifest.json','farm-icon-192.png','farm-icon-512.png'];
self.addEventListener('install',e=>{
 e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
 e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('farm-app-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url);
 const own=u.origin===location.origin,lib=/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host);
 if(r.method!=='GET'||!(own||lib))return; // weather and everything else goes straight to the internet
 e.respondWith(fetch(own?u.href:r,own?{cache:'no-cache'}:undefined)
  .then(res=>{if(res.ok||res.type==='opaque'){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})
  .catch(()=>caches.match(r,{ignoreSearch:own}).then(m=>m||Response.error())));
});
