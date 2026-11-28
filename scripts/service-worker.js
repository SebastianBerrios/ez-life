/* Generated per production build. Only public routes, app shell and own static assets. */
const CACHE = 'ez-life-__BUILD_ID__';
const SHARED_INBOX_CACHE = 'ez-life-shared-inbox';
const SHARED_INBOX_KEY = '/shared-receipt';
const MAX_SHARED_RECEIPT_BYTES = 5 * 1024 * 1024;
const ROUTES = __ROUTES__;
const ASSETS = __ASSETS__;

function hasAuthCallbackParams(search) {
  if (!search) return false;
  const params = new URLSearchParams(search);
  return params.has('code') || params.has('error') || params.has('state') || params.has('token_hash');
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('ez-life-') && key !== CACHE && key !== SHARED_INBOX_CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);

  // PWA Web Share Target (spec 018): receive shared Yape/Plin/boleta screenshot offline
  // in an ephemeral cache (max 1 item) and redirect to /app?shared_receipt=1.
  if (event.request.method === 'POST' && url.origin === self.location.origin && url.pathname === '/share-target') {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        const file = formData.get('receipt');
        if (file && typeof file !== 'string' && file.size > 0 && file.size <= MAX_SHARED_RECEIPT_BYTES) {
          const inbox = await caches.open(SHARED_INBOX_CACHE);
          await inbox.put(SHARED_INBOX_KEY, new Response(file, {
            headers: {
              'Content-Type': file.type || 'image/png',
              'X-Receipt-Name': encodeURIComponent(file.name || 'comprobante.png'),
            },
          }));
          return Response.redirect('/app?shared_receipt=1', 303);
        }
      } catch {
        // Fall back to empty quick-record sheet if multipart parsing fails
      }
      return Response.redirect('/app?action=new-expense', 303);
    })());
    return;
  }

  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (hasAuthCallbackParams(url.search)) return;

  if (event.request.mode === 'navigate' && ROUTES.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try { return await fetch(event.request); }
      catch {
        return (await cache.match(url.pathname))
          || (await cache.match('/app'))
          || (await cache.match('/'))
          || Response.error();
      }
    })());
    return;
  }

  if (url.search || !ASSETS.includes(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.pathname)) || fetch(event.request);
  })());
});
