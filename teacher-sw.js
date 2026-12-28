/* Teacher app: keeps a copy of the teacher site so the installed app opens even without internet.
   The page itself is always fetched fresh when online (so updates show up right away); the saved copy is used only when offline.
   Only the teacher page is controlled. Student pages are never touched. */
const CACHE = 'engineering-teacher-v1';
const CORE = ['teacher-asd123.html', 'teacher.webmanifest', 'teacher-icon-192.png', 'teacher-icon-512.png', 'teacher-icon-maskable-512.png', 'teacher-apple-touch-icon.png'];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('engineering-teacher-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // the teacher page: fresh copy when online, saved copy when offline
  if (r.mode === 'navigate' || (u.origin === location.origin && u.pathname.endsWith('/teacher-asd123.html'))) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('teacher-asd123.html', cp)); } return res; })
      .catch(() => caches.match('teacher-asd123.html')));
    return;
  }
  // icons and the manifest
  if (u.origin === location.origin && CORE.some(f => u.pathname.endsWith('/' + f))) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(m => m || fetch(r))); return; }
  // fonts and 3D libraries from the web: use the saved copy, refresh it in the background
  if (CDN.test(r.url)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }).catch(() => m); return m || net; })));
  }
});
