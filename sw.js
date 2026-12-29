/* Keeps a copy of every app file on the device so the journal opens without internet.
   Bump VERSION whenever any file below changes: the next visit installs the new copy and drops the old one.
   Only the app's own files are cached; journal entries live in IndexedDB and never pass through here. */
var VERSION = 'v14';
var CACHE = 'mood-journal-1-' + VERSION;
var FILES = [
  './',
  'index.html',
  'storage.js',
  'save-file.js',
  'moon.js',
  'manifest.webmanifest',
  'fonts/fonts.css',
  'fonts/amatic-sc-cyrillic.woff2',
  'fonts/amatic-sc-hebrew.woff2',
  'fonts/amatic-sc-latin-ext.woff2',
  'fonts/amatic-sc-latin.woff2',
  'fonts/amatic-sc-vietnamese.woff2',
  'fonts/varela-round-hebrew.woff2',
  'fonts/varela-round-latin-ext.woff2',
  'fonts/varela-round-latin.woff2',
  'fonts/varela-round-vietnamese.woff2',
  'icons/favicon-32.png',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-192.png',
  'icons/icon-maskable-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mood-journal-1-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(function (c) {
    var key = req.mode === 'navigate' ? './' : req;
    return c.match(key, { ignoreSearch: true }).then(function (hit) { return hit || fetch(req); });
  }));
});
