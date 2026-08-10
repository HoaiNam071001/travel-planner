/*
  Service worker viết tay (không dùng workbox để khỏi thêm dependency + đổi build config).

  Chiến lược:
  - Điều hướng (mở trang / F5): NETWORK-FIRST, hỏng mạng thì trả app shell trong cache.
    Không dùng cache-first cho HTML — nếu không, deploy mới sẽ không bao giờ tới được máy
    người dùng cho tới khi họ xoá app.
  - /assets/* (Vite băm hash vào tên file nên nội dung là bất biến): CACHE-FIRST.
  - Ảnh/icon/manifest cùng origin: STALE-WHILE-REVALIDATE.
  - Mọi request khác origin (Supabase, tile bản đồ, Google Fonts) và mọi method != GET:
    KHÔNG đụng tới — để trình duyệt tự xử lý. Cache nhầm request Supabase sẽ làm người
    dùng thấy dữ liệu cũ, còn nguy hiểm hơn là không có offline.
*/

const VERSION = "v1";
const SHELL_CACHE = `tp-shell-${VERSION}`;
const ASSET_CACHE = `tp-assets-${VERSION}`;
const CURRENT_CACHES = [SHELL_CACHE, ASSET_CACHE];

const SHELL_URL = "/index.html";
const PRECACHE_URLS = [
  SHELL_URL,
  "/logo.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      // addAll fail-all nếu 1 file lỗi -> thêm từng cái, thiếu 1 icon không nên chặn cài SW.
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => undefined)
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !CURRENT_CACHES.includes(key)).map((key) => caches.delete(key))
      );
      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable();
      }
      await self.clients.claim();
    })()
  );
});

// Trang gọi khi người dùng bấm "Cập nhật" trên banner có bản mới.
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isAssetRequest(url) {
  return url.pathname.startsWith("/assets/");
}

function isStaticRequest(request, url) {
  return (
    request.destination === "image" ||
    request.destination === "font" ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.endsWith(".svg") ||
    url.pathname.endsWith(".png") ||
    url.pathname.endsWith(".webmanifest")
  );
}

async function networkFirstNavigation(event) {
  try {
    const preload = await event.preloadResponse;
    const response = preload || (await fetch(event.request));
    // Chỉ làm mới app shell, không lưu theo từng URL: đây là SPA, mọi route đều trả
    // cùng 1 file index.html (xem rewrites trong vercel.json).
    if (response && response.ok) {
      const cache = await caches.open(SHELL_CACHE);
      await cache.put(SHELL_URL, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(SHELL_URL, { cacheName: SHELL_CACHE });
    if (cached) return cached;
    return new Response(
      "<!doctype html><meta charset='utf-8'><title>Offline</title><body style=\"font-family:system-ui;padding:2rem;text-align:center\"><h1>Đang offline</h1><p>Kết nối lại mạng rồi thử lại nhé.</p></body>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function cacheFirst(request, cacheName) {
  const cached = await caches.match(request, { cacheName });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response && response.ok) void cache.put(request, response.clone());
      return response;
    })
    .catch(() => undefined);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(event));
    return;
  }

  if (isAssetRequest(url)) {
    event.respondWith(cacheFirst(request, ASSET_CACHE));
    return;
  }

  if (isStaticRequest(request, url)) {
    event.respondWith(staleWhileRevalidate(request, ASSET_CACHE));
  }
});
