// Pathora service worker: app shell offline चलाने के लिए। Firebase/Google की requests cache नहीं होतीं।
const CACHE = 'pathora-v84';
const SHELL = ['./', 'index.html', 'app.js', 'content.js', 'ppt.js', 'tests.js', 'tests-data.js', 'tests-adv.js', 'stories-more.js', 'ncert.js', 'ppt/index.json', 'firebase-config.js', 'manifest.webmanifest', 'privacy.html', 'delete-account.html',
  'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // बाहर की requests सीधे network पर
  if (/\/(ppt\/(pdf|pptx)|books)\//.test(u.pathname)) return; // PPT/PDF फ़ाइलें बड़ी हैं: cache नहीं
  // PPT की सूची और छोटी तस्वीरें: cache में हों तो तुरंत, पीछे से ताज़ा कर लें
  if (/\/ppt\/(s\/|index\.json$)/.test(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(cc => cc.match(e.request).then(m => {
      const n = fetch(e.request).then(r => { if (r.ok) cc.put(e.request, r.clone()); return r; });
      if (m) { e.waitUntil(n.catch(() => {})); return m; }
      return n;
    })));
    return;
  }
  // पहले network, न मिले तो cache (ताकि नया version तुरंत दिखे)
  e.respondWith(
    fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then(r => {
      if (r.ok) { const c = r.clone(); caches.open(CACHE).then(cc => cc.put(e.request, c)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(m => m || caches.match('index.html')))
  );
});
