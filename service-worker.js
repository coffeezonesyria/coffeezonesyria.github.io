/* Coffee Zone service worker.
   Goal: the site still opens when the network is down, but a fresh deploy is never hidden behind a stale cache.
   Pages are network-first and bypass the browser HTTP cache; the cache is only the offline fallback. */
var VERSION = 'cz-v11';
var CACHE = VERSION;

var PRECACHE = [
  './',
  'index.html',
  'machines.html',
  'grinders.html',
  'parts.html',
  'cafe.html',
  'v60.html',
  'capsules.html',
  'beans.html',
  'accessories.html',
  'manifest.webmanifest',
  'logo.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRECACHE.map(function (url) {
      return c.add(new Request(url, { cache: 'reload' })).catch(function () {});
    }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function put(req, res) {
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

  // Pages: always ask the network, never the HTTP cache, so a publish shows up on the next load.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'reload' }).then(function (res) {
        put(req, res);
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

  // CSS and JS: network-first with a cache fallback, so a styling fix is never one reload behind.
  if (req.destination === 'style' || req.destination === 'script') {
    e.respondWith(
      fetch(req).then(function (res) {
        put(req, res);
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }

  // Images and the rest: network-first (revalidated, so an unchanged file costs a 304),
  // with the cache only as the offline fallback. A changed image shows on the first load of a visit.
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      put(req, res);
      return res;
    }).catch(function () { return caches.match(req); })
  );
});
