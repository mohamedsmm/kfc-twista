// Minimal service worker: makes the site installable and gives a readable
// page when the network is gone. It caches nothing, so prices, cart contents
// and tokens are always read live from the API. Requests to the API host and
// to anything that is not a page load are never intercepted.
const OFFLINE = [
  '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width,initial-scale=1">',
  '<title>مفيش نت | Offline</title><style>',
  'body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;',
  'background:#FFF6EC;color:#0B0B0C;font-family:system-ui,-apple-system,"IBM Plex Sans Arabic",sans-serif;padding:24px;text-align:center}',
  'b{display:block;font-size:20px;margin-bottom:8px}p{font-size:14px;color:#6E6A66;margin:0 0 18px}',
  'a{display:inline-block;background:#FF5500;color:#fff;border:1.5px solid #0B0B0C;border-radius:14px;',
  'padding:12px 20px;font-weight:700;text-decoration:none;box-shadow:0 3px 0 #0B0B0C}',
  '</style></head><body><div><b>مفيش اتصال بالنت</b>',
  '<p>اتأكد من الشبكة وجرب تاني.</p><a href="/ar">رجوع للمنيو</a></div></body></html>'
].join("");

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API host: never touched
  if (url.pathname.indexOf("/api/") === 0) return;
  if (url.pathname.indexOf("/icons/") === 0) return;
  if (req.mode !== "navigate") return; // only page loads, never data
  event.respondWith(
    fetch(req).catch(
      () =>
        new Response(OFFLINE, {
          status: 200,
          headers: { "Content-Type": "text/html; charset=utf-8" }
        })
    )
  );
});
