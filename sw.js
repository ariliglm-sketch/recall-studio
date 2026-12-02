// Recall Studio offline worker.
// - The app itself (page, script, course data, icons) is cached on install, so it opens offline.
// - Lesson audio is cached only when the learner taps "Save for offline" (see pwa.js),
//   and is served from the cache with byte-range support so iPhone and Android can seek in it.
// App files are fetched network-first, so edits reach phones on their next online launch.
// Bump VERSION only if you change the list of CORE_FILES.
const VERSION = "v2";
const CORE = "rs-core-" + VERSION;
const MEDIA = "rs-media-v1";   // kept across app updates so downloads aren't lost
const FONTS = "rs-fonts-v1";
const CORE_FILES = ["./", "index.html", "pwa.js", "course.json", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith("rs-core-") && k !== CORE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Google Fonts: keep a copy so the typefaces still load offline.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === "opaque") c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;

  // Lesson audio: from the offline copy if saved, otherwise stream from the network.
  if (url.pathname.includes("/media/")) {
    e.respondWith((async () => {
      const cache = await caches.open(MEDIA);
      const hit = await cache.match(url.href);
      if (!hit) return fetch(req);
      return rangeResponse(req, hit);
    })());
    return;
  }

  // Course data: network first so content updates arrive, cached copy when offline.
  if (url.pathname.endsWith("/course.json")) {
    e.respondWith(fetch(req).then(r => { if (r.ok) caches.open(CORE).then(c => c.put(req, r.clone())); return r; })
      .catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }

  // Page loads: network first, fall back to the cached app when offline.
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CORE).then(c => c.put("index.html", copy)); } return r; })
      .catch(() => caches.match("index.html")));
    return;
  }

  // Everything else from the app: network first (so updates arrive), saved copy when offline.
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CORE).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});

async function rangeResponse(req, full) {
  const range = req.headers.get("range");
  const type = full.headers.get("Content-Type") || "audio/mpeg";
  const blob = await full.blob();
  if (!range) {
    return new Response(blob, { status: 200, headers: { "Content-Type": type, "Content-Length": String(blob.size), "Accept-Ranges": "bytes" } });
  }
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : blob.size - 1;
  if (m && !m[1] && m[2]) { start = Math.max(0, blob.size - parseInt(m[2], 10)); end = blob.size - 1; }
  end = Math.min(end, blob.size - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${blob.size}` } });
  return new Response(blob.slice(start, end + 1, type), { status: 206, headers: {
    "Content-Type": type, "Content-Length": String(end - start + 1),
    "Content-Range": `bytes ${start}-${end}/${blob.size}`, "Accept-Ranges": "bytes" } });
}
