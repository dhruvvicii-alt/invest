// Service Worker — Investment Terminal
// Minimal: enables PWA installability + handles notification clicks.

const CACHE = "investment-terminal-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) {
        const url = event.notification.data?.url || "/";
        return self.clients.openWindow(url);
      }
    })
  );
});

// No fetch interception — we always go to network for freshness
