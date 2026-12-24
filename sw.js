/* NAPA booking site — offline cache. Raise V when files change. */
const V = 'napa-booking-v1';
const SHELL = [
  './', 'fonts.css', 'logo.jpg', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png',
  ...['bengali', 'latin'].flatMap(s => [400, 500, 600, 700].map(w => `fonts/hind-siliguri-${s}-${w}-normal.woff2`))
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Pages: newest from the network, the saved copy when offline. Other files: saved copy first. */
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(V).then(async c => {
    if (r.mode === 'navigate') {
      try { const res = await fetch(r); if (res.ok) c.put('./', res.clone()); return res; }
      catch { return (await c.match('./')) || Response.error(); }
    }
    const hit = await c.match(r, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.type === 'basic') c.put(r, res.clone());
    return res;
  }));
});
