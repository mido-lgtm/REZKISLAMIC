// الشبكة أولا، ومن غير نت نرجع للنسخة المحفوظة
const C = "rezk-web-12";
self.addEventListener("install", e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(["./", "index.html", "css/app.css", "js/adhkar.js", "js/data.js", "js/app.js", "js/mushaf.js", "js/pages.js", "css/AmiriQuran.ttf", "manifest.webmanifest", "icon-192.png", "me.jpg"])));
  self.skipWaiting();
});
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin || r.headers.has("range")) return;
  e.respondWith(fetch(r).then(res => {
    if (res.status === 200) { const copy = res.clone(); caches.open(C).then(c => c.put(r, copy)); }
    return res;
  }).catch(() => caches.match(r)));
});
