/**
 * Registers /sw.js. Only in production builds: in `vite dev` a worker caching files
 * would fight with hot-reload. Use `npm run build && npm run preview` to test offline mode.
 */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err);
    });
  });
}

/** Call on logout so identity data doesn't stay in Cache Storage. */
export function clearCredentialCache() {
  navigator.serviceWorker?.controller?.postMessage({ type: 'CLEAR_CREDENTIAL_CACHE' });
}
