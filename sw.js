const CACHE = 'solo-per-te-v8-giochi';
const APP_FILES = ['/', '/index.html', '/styles.css', '/app-simple.js', '/calendar-data.js', '/calendar-utils.js', '/games.js', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png', '/icons/badge-96.png', '/icons/notifica-1.png', '/icons/notifica-2.png', '/icons/notifica-3.png', '/icons/notifica-4.png', '/icons/notifica-5.png', '/icons/notifica-6.png', '/icons/notifica-7.png', '/icons/notifica-8.png', '/icons/notifica-9.png'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([clients.claim(), caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('solo-per-te-') && k !== CACHE).map(k => caches.delete(k))))]));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/index.html')));
  } else {
    event.respondWith(fetch(event.request).then(response => {if(response.ok) {const copy=response.clone(); caches.open(CACHE).then(cache=>cache.put(event.request,copy)).catch(()=>{});}return response;}).catch(() => caches.match(event.request)));
  }
});
self.addEventListener('push', event => {
  let data = {title:'Un piccolo segreto',body:'Apri il calendario per scoprire di più.',url:'/',tag:'avvento'};
  try { if (event.data) data = {...data,...event.data.json()}; } catch {}
  // Rotazione delle immagini anche quando il backend usa ancora i tre vecchi percorsi.
  const day = Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',day:'numeric'}).format(new Date()));
  const teaser = /messagg|teas|pensando/i.test(`${data.tag} ${data.title}`);
  const photo = ((day - 1 + (teaser ? 4 : 0)) % 9) + 1;
  const icon = `/icons/notifica-${photo}.png`;
  event.waitUntil(self.registration.showNotification(data.title, {
    body:data.body, icon, image:icon, badge:'/icons/badge-96.png', tag:data.tag,
    data:{url:data.url || '/'}, vibrate:[100,50,100]
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destination = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows => {
    const opened = windows.find(c=>new URL(c.url).origin===self.location.origin);
    if (opened) { await opened.navigate(destination); return opened.focus(); }
    return clients.openWindow(destination);
  }));
});
