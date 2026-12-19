// Service Worker — خفّان (نسخة المنتج التجارية)
// PWA: تخزين هيكل التطبيق للعمل دون اتصال. بيانات المستخدم الصحية كلها في localStorage على جهازه فقط — لا تُرسل لأي مكان.
// طلبات خارجية (YouTube وصور مصغّراته) لا تُخزَّن أبدًا — تمر مباشرة للشبكة.
var CACHE = 'brand-product-v15';
var CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './fonts/cairo-arabic.woff2',
  './fonts/cairo-latin.woff2',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './assets/captain.webp',
  './assets/chair-squat.webp',
  './assets/plank.webp',
  './assets/glute-bridge.webp',
  './assets/measure-belly.webp',
  './assets/dead-bug.webp',
  './assets/incline-pushup.webp',
  './assets/marching.webp',
  './assets/side-steps.webp',
  './assets/photos/walk.webp',
  './assets/photos/run.webp',
  './assets/photos/gym.webp',
  './assets/photos/home.webp',
  './assets/photos/mobility.webp',
  './assets/photos/custom.webp'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.add('./index.html').then(function () {
        return Promise.all(CORE.filter(function (u) { return u !== './index.html'; }).map(function (u) { return c.add(u).catch(function () {}); }));
      });
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return (k === CACHE || k.indexOf('brand-product-') !== 0) ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // أي مصدر خارجي (YouTube...): شبكة مباشرة بلا تخزين وبلا تدخل
  if (url.origin !== self.location.origin) return;

  // تنقّل الصفحات: الشبكة أولًا (أحدث نسخة دائمًا)، وعند انقطاعها النسخة المخزنة
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        }
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true });
      })
    );
    return;
  }

  // الأصول الثابتة (أيقونات/صور/مانيفست): الكاش أولًا مع تحديث في الخلفية
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});

// زر «تحديث الآن» داخل التطبيق يطلب تفعيل النسخة المنتظرة فورًا
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// الضغط على إشعار يفتح التطبيق أو يركّز نافذته
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].url.indexOf(self.registration.scope) === 0) return list[i].focus();
      }
      return self.clients.openWindow(self.registration.scope);
    })
  );
});
