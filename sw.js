const CACHE = 'sc-diary-v2';
const ASSETS = [
  '/sc-diary/',
  '/sc-diary/index.html',
  '/sc-diary/manifest.json',
  '/sc-diary/icon-192.png',
  '/sc-diary/icon-512.png'
];

// Stored scheduled notifications
let scheduledNotifs = {};

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});

// Receive scheduled notification requests from the app
self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SCHEDULE_NOTIF') {
    const { key, fireAt, title, body, tag } = e.data;
    const delay = fireAt - Date.now();
    if (delay <= 0) return;

    // Clear any existing timer for this key
    if (scheduledNotifs[key]) clearTimeout(scheduledNotifs[key]);

    scheduledNotifs[key] = setTimeout(() => {
      self.registration.showNotification(title, {
        body,
        icon: '/sc-diary/icon-192.png',
        badge: '/sc-diary/icon-192.png',
        tag,
        requireInteraction: true,
        vibrate: [200, 100, 200],
        data: { url: '/sc-diary/' }
      });
      delete scheduledNotifs[key];
    }, delay);
  }

  if (e.data && e.data.type === 'CLEAR_NOTIF') {
    const { key } = e.data;
    if (scheduledNotifs[key]) {
      clearTimeout(scheduledNotifs[key]);
      delete scheduledNotifs[key];
    }
  }
});

// Open app when notification is tapped
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/sc-diary/';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const client of list) {
        if (client.url.includes('/sc-diary') && 'focus' in client) {
          return client.focus();
        }
      }
      return clients.openWindow(url);
    })
  );
});
