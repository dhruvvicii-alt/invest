/**
 * Browser notifications — uses Notification API + Service Worker (when available).
 * Single-user local app; no VAPID push subscription required.
 */

export function notificationsSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export async function requestPermission() {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted" || Notification.permission === "denied") {
    return Notification.permission;
  }
  return await Notification.requestPermission();
}

export async function notify(title, options = {}) {
  if (!notificationsSupported()) return;
  if (Notification.permission !== "granted") return;
  const opts = {
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    silent: false,
    ...options,
  };
  try {
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, opts);
    } else {
      new Notification(title, opts);
    }
  } catch (e) {
    // Fallback
    try { new Notification(title, opts); } catch (e2) {}
  }
}
