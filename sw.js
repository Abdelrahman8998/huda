/* هدى — service worker: offline shell, Quran text and adhkar */
const VERSION = 'huda-v1.0.0';
const SHELL = [
  './',
  './index.html',
  './quran.html',
  './prayer.html',
  './adhkar.html',
  './qibla.html',
  './radio.html',
  './tasbeeh.html',
  './more.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/core.js',
  './js/prayer-times.js',
  './js/home.js',
  './js/prayer.js',
  './js/quran-page.js',
  './js/adhkar-page.js',
  './js/qibla-page.js',
  './js/radio-page.js',
  './js/tasbeeh-page.js',
  './js/data/quran.js',
  './js/data/adhkar.js',
  './js/data/media.js',
  './assets/fonts/cairo-arabic.woff2',
  './assets/fonts/cairo-latin.woff2',
  './assets/fonts/amiri-quran-arabic.woff2',
  './assets/audio/adhan.mp3',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // audio streams and recitations: always go to the network, never cache
  if (url.origin !== self.location.origin) return;

  // navigations: network first, fall back to the cached page
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  // static assets: cache first, then network
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => hit))
  );
});
