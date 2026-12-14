/* Service Worker — يشغّل الموقع بدون نت (من آخر نسخة) ويعرض الإشعارات */
const CACHE = 'watani-pos-1.1';
const ASSETS = ['./', 'index.html', 'css/style.css', 'js/store.js', 'js/sync.js', 'js/firebase-config.js', 'js/fb.js', 'js/auth.js', 'js/notify.js', 'js/app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'privacy.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولاً (حتى يوصل أي تحديث فوراً)، والكاش إذا ماكو نت
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  // مكتبة Firebase: من الكاش أوّلاً حتى يشتغل الدخول بدون نت
  if (e.request.method === 'GET' && u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return res; })));
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(
    // no-cache: دائماً يتأكد من السيرفر حتى يوصل أي تحديث فوراً
    fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then(r => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); } return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => 'focus' in x);
    return c ? c.focus() : self.clients.openWindow('./#sales');
  }));
});
