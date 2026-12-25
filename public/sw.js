self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  if (data.type === 'SHOW_DRIVING_WEATHER_ALERT') {
    const { title, body } = data.payload || {};
    if (!title) return;
    event.waitUntil(
      self.registration.showNotification(title, {
        body: body || '현재 위치 기상 조건에 맞춘 운전 유의 안내를 확인하세요.',
        icon: '/icon-192.png',
        badge: '/badge-96.png',
        tag: 'car-wash-driving-alert',
        renotify: true,
        data: { url: '/' },
      }),
    );
    return;
  }

  if (data.type !== 'UPDATE_CAR_LOCKSCREEN_WIDGET') {
    return;
  }
  const { title, body, icon, image, vehicleId, url } = data.payload || {};
  if (!title) return;

  event.waitUntil(
    self.registration.showNotification(title, {
      body: body || '터치하여 내 차 세차 가이드 열기',
      icon: icon || '/icon-192.png',
      image,
      badge: '/badge-96.png',
      tag: 'car-wash-lockscreen-widget',
      renotify: false,
      silent: true,
      data: { url: url || (vehicleId ? `/?vehicle=${encodeURIComponent(vehicleId)}` : '/') },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    }),
  );
});
