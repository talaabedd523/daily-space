const C = 'space-v1';
const SHELL = ['./', 'index.html', 'app.css', 'crypto.js', 'app.js', 'calendar.html', 'calendar.js', 'icon.png',
  'fonts/reem-latin.woff2', 'fonts/reem-arabic.woff2', 'fonts/readex-latin.woff2', 'fonts/readex-arabic.woff2', 'fonts/amiri-arabic.woff2'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(SHELL))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fixed = /\/(data\/[^/]+\.bin|fonts\/)/.test(u.pathname) && !u.pathname.endsWith('content.bin');
  const save = r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; };
  const net = () => fetch(e.request, { cache: 'no-cache' }).then(save);
  e.respondWith(fixed ? caches.match(e.request).then(r => r || net())
    : net().catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
