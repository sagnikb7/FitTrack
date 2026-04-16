const CACHE = 'fittrack-v1';
const FONT_CACHE = 'fittrack-fonts-v1';

const APP_SHELL = [
  '/',
  '/manifest.json',
  '/icon.svg',
  '/favicon.svg',
];

// ── Install: pre-cache app shell ──
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

// ── Activate: purge old caches ──
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE && k !== FONT_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

// ── Fetch strategies ──
self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);

  // Skip non-GET and API calls — let them hit the network normally
  if (request.method !== 'GET') return;
  if (url.pathname.startsWith('/api')) return;

  // Google Fonts (CSS + woff2) → cache-first, indefinite
  if (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  ) {
    e.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(request).then(
          (hit) =>
            hit ||
            fetch(request).then((res) => {
              cache.put(request, res.clone());
              return res;
            })
        )
      )
    );
    return;
  }

  // Static assets (JS, CSS, images, fonts) → stale-while-revalidate
  if (/\.(js|css|svg|png|jpg|webp|woff2?)(\?|$)/.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(request).then((hit) => {
          const fresh = fetch(request).then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          });
          return hit || fresh;
        })
      )
    );
    return;
  }

  // Navigation → network-first, fall back to cached shell
  if (request.mode === 'navigate') {
    e.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy));
          return res;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }
});
