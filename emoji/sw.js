/* Super Magick Emoji: offline helper (service worker), scope /emoji/.
   Pages: network first, so every update shows up right away; the saved copy is used only when offline.
   Icons and the hieroglyph font: saved copy first, since they rarely change. */
const CACHE = "magick-emoji-v1";
const CORE = ["/emoji/", "/emoji/manifest.webmanifest", "/emoji/icon-192.png", "/emoji/icon-512.png",
              "/emoji/apple-touch-icon.png", "/emoji/favicon-32.png", "/emoji/fonts/hieroglyphs.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("magick-emoji-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith("/emoji/")) return;   // leave the rest of the site alone
  if (req.mode === "navigate" || url.pathname === "/emoji/" || url.pathname === "/emoji/index.html"){
    e.respondWith(fetch(req).then(res => {
      if (res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put("/emoji/", copy)); }
      return res;
    }).catch(() => caches.match("/emoji/").then(r => r || caches.match(req))));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok && /\.(png|ico|woff2|webmanifest)$/.test(url.pathname)){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
