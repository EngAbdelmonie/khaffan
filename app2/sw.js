// Service Worker — خفّان (نسخة المنتج التجارية)
// PWA: تخزين هيكل التطبيق للعمل دون اتصال. بيانات المستخدم الصحية كلها في localStorage على جهازه فقط — لا تُرسل لأي مكان.
// طلبات خارجية (YouTube وصور مصغّراته) لا تُخزَّن أبدًا — تمر مباشرة للشبكة.
var CACHE = 'brand-product-v20';
var CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  '../app/fonts/cairo-arabic.woff2',
  '../app/fonts/cairo-latin.woff2',
  '../app/icons/icon-192.png',
  '../app/icons/icon-512.png',
  '../app/icons/icon-maskable-512.png',
  '../app/icons/apple-touch-icon.png',
  '../app/assets/captain.webp',
  '../app/assets/chair-squat.webp',
  '../app/assets/plank.webp',
  '../app/assets/glute-bridge.webp',
  '../app/assets/measure-belly.webp',
  '../app/assets/dead-bug.webp',
  '../app/assets/incline-pushup.webp',
  '../app/assets/marching.webp',
  '../app/assets/side-steps.webp',
  '../app/assets/photos/walk.webp',
  '../app/assets/photos/run.webp',
  '../app/assets/photos/gym.webp',
  '../app/assets/photos/home.webp',
  '../app/assets/photos/mobility.webp',
  '../app/assets/photos/custom.webp'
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
