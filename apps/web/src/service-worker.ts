import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self } from '$app/service-worker';

/* The app opens without internet. Games never come from the cache: a stale table is worse than none. */
const CACHE = `moose-${version}`;
const files = new Set([...immutable, ...assets].map((f) => new URL(f.path, self.location.origin).pathname));

self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/', ...files])).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (files.has(url.pathname)) e.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(e.request)));
  else if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(async () => (await caches.match('/')) ?? Response.error()));
});

self.addEventListener('push', (e) => {
  const a = e.data?.json() as { title: string; body: string; url: string; tag: string } | undefined;
  e.waitUntil(self.registration.showNotification(a?.title ?? 'HONK', { body: a?.body, tag: a?.tag, icon: '/icon-192.png', badge: '/badge.png', data: a?.url ?? '/home' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data as string, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (open) => {
    const tab = open[0];
    if (!tab) { await self.clients.openWindow(url); return; }
    await tab.focus(); tab.postMessage({ go: url });
  }));
});
