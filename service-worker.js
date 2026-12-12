/* Coffee Zone service worker.
   Shell + pages cached for offline use; pages stay network-first so a fresh publish shows up immediately.
   Bump VERSION to force a refresh of the cached copy. */
var VERSION = 'cz-v3';
var CACHE = 'cz-' + VERSION;

var PRECACHE = [
  './',
  'index.html',
  'machines.html',
  'grinders.html',
  'parts.html',
  'cafe.html',
  'manifest.webmanifest',
  'logo.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-192.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  'cov-machines.webp',
  'cov-grinders.webp',
  'cov-parts.webp',
  'cov-cafe-a.webp'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRECACHE.map(function (url) {
      return c.add(new Request(url, { cache: 'reload' })).catch(function () { /* one missing file must not break the install */ });
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function cachePut(req, res) {
  if (!res || res.status !== 200 || res.type === 'opaque') return;
  var copy = res.clone();
  caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.indexOf('/m/') === 0) return; /* share redirects: always go to the network */

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        cachePut(req, res);
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true })
          .then(function (hit) { return hit || caches.match('index.html'); })
          .then(function (hit) { return hit || caches.match('./'); });
      })
    );
    return;
  }

  if (req.destination === 'video' || req.headers.get('range')) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: false }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        cachePut(req, res);
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
