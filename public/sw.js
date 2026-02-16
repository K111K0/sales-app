const SW_VERSION = 'salespro-v3.0';
const APP_SHELL_CACHE = `${SW_VERSION}-app-shell`;
const STATIC_CACHE = `${SW_VERSION}-static`;
const IMAGE_CACHE = `${SW_VERSION}-images`;
const RUNTIME_CACHE = `${SW_VERSION}-runtime`;

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/sales/',
  '/sales/index.html',
  '/admin/',
  '/admin/index.html',
  '/manifest.json',
  '/manifest-sales.json',
  '/manifest-admin.json',
  '/offline.html',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png'
];

const ALLOWED_NETWORK_HOSTS = [
  'supabase.co',
  'googleapis.com',
  'generativelanguage.googleapis.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

const isAllowedExternalHost = (hostname) => {
  return ALLOWED_NETWORK_HOSTS.some((domain) => hostname === domain || hostname.endsWith(`.${domain}`));
};

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(APP_SHELL_CACHE);
      await Promise.all(
        PRECACHE_URLS.map(async (url) => {
          try {
            await cache.add(url);
          } catch {
            // Skip individual failures and keep install resilient.
          }
        })
      );
    })()
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((cacheName) => !cacheName.startsWith(SW_VERSION))
          .map((cacheName) => caches.delete(cacheName))
      );
      await self.clients.claim();
    })()
  );
});

const cacheFirst = async (request, cacheName) => {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && response.ok) {
    const cache = await caches.open(cacheName);
    cache.put(request, response.clone());
  }
  return response;
};

const staleWhileRevalidate = async (request, cacheName) => {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  return cached || networkPromise || new Response('', { status: 504, statusText: 'Gateway Timeout' });
};

const networkFirstDocument = async (request) => {
  const appShellCache = await caches.open(APP_SHELL_CACHE);

  try {
    const response = await fetch(request);
    if (response && response.ok) {
      appShellCache.put(request, response.clone());
    }
    return response;
  } catch {
    const cachedRequest = await caches.match(request);
    if (cachedRequest) return cachedRequest;

    const url = new URL(request.url);
    if (url.pathname.startsWith('/admin/')) {
      const adminShell =
        (await caches.match('/admin/index.html')) ||
        (await caches.match('/index.html'));
      if (adminShell) return adminShell;
    }

    if (url.pathname.startsWith('/sales/')) {
      const salesShell =
        (await caches.match('/sales/index.html')) ||
        (await caches.match('/index.html'));
      if (salesShell) return salesShell;
    }

    return (
      (await caches.match('/offline.html')) ||
      new Response('Offline', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      })
    );
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const requestUrl = new URL(request.url);

  if (requestUrl.origin !== self.location.origin) {
    if (!isAllowedExternalHost(requestUrl.hostname)) return;
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate' || request.destination === 'document') {
    event.respondWith(networkFirstDocument(request));
    return;
  }

  if (request.destination === 'image') {
    event.respondWith(
      cacheFirst(request, IMAGE_CACHE).catch(async () => {
        return (
          (await caches.match('/icons/icon-192x192.png')) ||
          new Response('', { status: 404 })
        );
      })
    );
    return;
  }

  if (
    request.destination === 'style' ||
    request.destination === 'script' ||
    request.destination === 'font'
  ) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
    return;
  }

  event.respondWith(
    cacheFirst(request, RUNTIME_CACHE).catch(async () => {
      return (
        (await caches.match(request)) ||
        new Response('Offline - resource unavailable', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        })
      );
    })
  );
});

self.addEventListener('message', (event) => {
  const message = event.data || {};

  if (message.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (message.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((cacheNames) => Promise.all(cacheNames.map((cacheName) => caches.delete(cacheName))))
    );
    return;
  }

  if (message.type === 'PRECACHE_URLS' && Array.isArray(message.urls)) {
    event.waitUntil(
      caches.open(STATIC_CACHE).then((cache) =>
        Promise.all(
          message.urls.map((url) =>
            cache.add(url).catch(() => {
              // Skip invalid runtime precache entries.
            })
          )
        )
      )
    );
  }
});

self.addEventListener('sync', (event) => {
  if (event.tag !== 'sync-offline-logs') return;
  event.waitUntil(Promise.resolve());
});
