const CACHE_NAME = 'shomadhan-shell-v2';
const APP_SHELL = [
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first for page navigations (index.html) so a new deploy is always
// picked up immediately. Cache-first only for static assets that rarely change.
// Anything under /api/ (Gemini calls) always goes straight to the network.
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  if (url.pathname.startsWith('/api/')) {
    return; // let it hit the network untouched
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html'))
    );
    return;
  }

  const isStaticAsset = APP_SHELL.some(f => url.pathname.endsWith(f.replace('./', '/')));
  if (isStaticAsset) {
    event.respondWith(
      caches.match(req).then(cached => cached || fetch(req))
    );
  }
});
