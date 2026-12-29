self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('HealthHarmonics AI', {
    body: 'You have an update from HealthHarmonics AI.',
    icon: '/icon-192.png'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/'));
});
