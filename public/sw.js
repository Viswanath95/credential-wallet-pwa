/* eslint-disable no-restricted-globals */
/**
 * Sandbox Wallet - Service Worker (vanilla JS, no Workbox).
 *
 *  GET /api/credentials  -> NETWORK FIRST, fall back to the last good copy in Cache Storage.
 *  Page navigations      -> network first, fall back to the cached app shell (index.html).
 *  Built JS/CSS (/assets) -> cache first (file names are content-hashed, so they never go stale).
 */
const VERSION = 'v1';
const SHELL_CACHE = `wallet-shell-${VERSION}`;
const API_CACHE = `wallet-api-${VERSION}`;
const API_PATH = '/api/credentials';
const SHELL_URLS = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell());
  self.skipWaiting();
});

/**
 * Cache the app shell AND the hashed JS/CSS bundles it references.
 * The bundles load before this worker takes control on the very first visit,
 * so we read their URLs out of index.html instead of waiting to intercept them.
 */
async function precacheShell() {
  const cache = await caches.open(SHELL_CACHE);
  await cache.addAll(SHELL_URLS);
  const html = await (await cache.match('/index.html')).text();
  const assetUrls = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await cache.addAll(assetUrls);
}

self.addEventListener('activate', (event) => {
  // Remove caches from older versions of this worker.
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('wallet-') && key !== SHELL_CACHE && key !== API_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => warmCredentialCache())
      .then(() => self.clients.claim()),
  );
});

/**
 * On the very first visit the app fetches /api/credentials before this worker is active,
 * so nothing was saved. Fetch it once now (best effort) so offline mode works straight away.
 */
async function warmCredentialCache() {
  const cache = await caches.open(API_CACHE);
  if (await cache.match(API_PATH, { ignoreVary: true })) return;
  try {
    await credentialsNetworkFirst(new Request(API_PATH, { headers: { Accept: 'application/json' } }));
  } catch {
    /* offline during activation - it will be cached on the next successful request */
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname === API_PATH) {
    event.respondWith(credentialsNetworkFirst(request));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/index.html', { ignoreVary: true })));
    return;
  }
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirst(request));
  }
});

/**
 * THE KEY PART FOR THE ASSIGNMENT.
 * Try the network. On success, save a copy (stamped with the time) and return it.
 * If the network is unreachable, return the last saved copy, marked so the UI can tell.
 */
async function credentialsNetworkFirst(request) {
  const cache = await caches.open(API_CACHE);

  try {
    const response = await fetch(request);

    // Only remember good responses - never overwrite a good copy with an error page.
    if (response.ok) {
      const headers = new Headers(response.headers);
      headers.set('X-Cached-At', new Date().toISOString());
      const body = await response.clone().arrayBuffer();
      // Cache under the bare path so mock-scenario headers / query strings don't create extra entries.
      await cache.put(API_PATH, new Response(body, { status: 200, statusText: 'OK', headers }));
    }
    return response;
  } catch (networkError) {
    // fetch() rejects only when the network itself failed (offline, DNS, connection reset).
    const cached = await cache.match(API_PATH, { ignoreVary: true });
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set('X-Served-From', 'sw-cache');
      return new Response(cached.body, { status: 200, statusText: 'OK', headers });
    }

    return new Response(
      JSON.stringify({ message: 'You are offline and no saved copy of your credentials is available yet.' }),
      { status: 503, statusText: 'Service Unavailable', headers: { 'Content-Type': 'application/json' } },
    );
  }
}

async function cacheFirst(request) {
  // ignoreVary: Vite adds crossorigin to its <script>/<link>, so requests carry an Origin header
  // that would otherwise stop the cached copy (saved without one) from matching.
  const cached = await caches.match(request, { ignoreVary: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(SHELL_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

/** The app can post { type: 'CLEAR_CREDENTIAL_CACHE' } on logout to wipe saved identity data. */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_CREDENTIAL_CACHE') {
    event.waitUntil(caches.delete(API_CACHE));
  }
});
