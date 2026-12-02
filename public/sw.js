/* Rider Garage (Pi edition) · offline cache
   배포할 때마다 아래 CACHE 숫자만 올리면 사용자 폰이 새 버전을 받습니다. (pi-v1 -> pi-v2) */
const CACHE = "rider-garage-pi-v10";
const ASSETS = ["/", "/manifest.webmanifest", "/favicon.ico",
  "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-180.png", "/icons/favicon-32.png"];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* 서버(/api)와 Pi SDK는 캐시하지 않음. 앱 파일은 캐시 우선 + 백그라운드 갱신. */
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (url.hostname.endsWith("minepi.com")) return;            // Pi SDK: always network
    e.respondWith(fetch(req).catch(() => caches.match(req)));   // fonts: network first
    return;
  }
  if (url.pathname.startsWith("/api/") || url.pathname === "/validation-key.txt") return;
  e.respondWith(caches.match(req).then((cached) => {
    const net = fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {}); }
      return res;
    }).catch(() => cached);
    return cached || net;
  }));
});
