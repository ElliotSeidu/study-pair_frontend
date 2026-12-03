/**
 * StudyPair Progressive Web App Service Worker
 * Handles offline caching, SPA navigation fallbacks, push notifications, and background notification clicks.
 */

const CACHE_NAME = "studypair-cache-v4";
const ASSETS_TO_CACHE = [
  "/",
  "/index.html",
  "/favicon.svg",
  "/icon.svg",
  "/icon-192.png",
  "/manifest.webmanifest"
];

// Install: Cache core assets and activate immediately
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up old caches and take control
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch: Handles SPA navigation requests and asset caching
self.addEventListener("fetch", (event) => {
  // Only handle GET requests and skip chrome-extension requests
  if (event.request.method !== "GET" || !event.request.url.startsWith("http")) {
    return;
  }

  const url = new URL(event.request.url);
  // Never touch the API or other origins: responses are private, per-user and must never sit in Cache Storage.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
    return;
  }
  // Never intercept Vite dev server requests, source code modules, or dev endpoints
  if (
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.includes("node_modules") ||
    (url.hostname === "localhost" && url.port === "5173")
  ) {
    return;
  }

  // SPA Navigation requests: network-first with /index.html cache fallback
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((networkResponse) => {
          // Hosts without SPA rewrites answer deep links with a 404: serve the app shell instead.
          if (!networkResponse || !networkResponse.ok) {
            return caches.match("/index.html").then((shell) => shell || networkResponse);
          }
          return networkResponse;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }

  // Stale-while-revalidate for static assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      }).catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// Push Event: Handle server push notifications sent to student's device
self.addEventListener("push", (event) => {
  let data = {
    title: "StudyPair Notification",
    body: "You have an update regarding your study sessions.",
    icon: "/icon-192.png",
    badge: "/favicon.svg",
    data: { url: "/app/notifications" },
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || "/icon-192.png",
    badge: data.badge || "/favicon.svg",
    vibrate: [100, 50, 100],
    data: data.data || { url: "/app/notifications" },
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// Notification Click: Navigate to target page when clicked
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/app/notifications";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Message listener from React client
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "TRIGGER_NOTIFICATION") {
    const { title, options } = event.data.payload;
    self.registration.showNotification(title, {
      icon: "/icon-192.png",
      badge: "/favicon.svg",
      ...options,
    });
  }
});
