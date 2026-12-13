/* Service worker: menyimpan berkas aplikasi agar bisa dibuka tanpa internet.
   Hanya berkas milik situs ini; permintaan ke situs lain tidak disentuh.
   VERSI dicap otomatis oleh terbitkan.ps1. Cache Storage dipakai bersama seluruh asal (origin)
   github.io, jadi hanya cache berawalan AWALAN yang boleh dihapus. */
'use strict';
var AWALAN = 'chp-';
var VERSI = 'chp-183262a';
var BERKAS = ['./', 'index.html', 'vendor/desain/tema.js', 'vendor/desain/desain.min.css', 'css/gaya.css', 'js/bandara.js', 'js/situs.js', 'js/app.js', 'manifest.webmanifest',
  'ikon/ikon-192.png', 'ikon/ikon-512.png', 'ikon/ikon-maskable-512.png', 'ikon/apple-touch-icon.png'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(BERKAS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (n) { return n.indexOf(AWALAN) === 0 && n !== VERSI; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// Jaringan dulu (versi terbaru), cadangan dari cache saat luring.
self.addEventListener('fetch', function (ev) {
  var r = ev.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin || u.pathname.indexOf('/api/') >= 0) return;
  var kunci = u.origin + u.pathname; // tanpa query: ?cek= dari skrip terbit tidak menumpuk
  ev.respondWith(fetch(r).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var salin = res.clone();
      var tulis = caches.open(VERSI).then(function (c) { return c.put(kunci, salin); });
      if (ev.waitUntil) ev.waitUntil(tulis);
    }
    return res;
  }).catch(function () {
    return caches.match(kunci, { ignoreSearch: true }).then(function (m) {
      if (m) return m;
      return r.mode === 'navigate' ? caches.match('index.html') : Response.error();
    });
  }));
});
