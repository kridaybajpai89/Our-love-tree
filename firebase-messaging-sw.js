importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');
firebase.initializeApp(JSON.parse(new URL(self.location).searchParams.get('c') || '{}'));
firebase.messaging().onBackgroundMessage(p => {
  const d = p.data || {};
  self.registration.showNotification(d.title || '🌳 Our tree', { body: d.body || '', data: { url: d.url || './' }, tag: 'our-tree' });
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.url));
});
