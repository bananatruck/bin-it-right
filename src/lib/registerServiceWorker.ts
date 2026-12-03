// Cache the site on the first visit so it keeps working offline: once the worker is active,
// hand it every same-origin file this page has already loaded (scripts, styles, fonts).
// Both pages register the same worker; its install also stores the other page (public/sw.js).
export function registerServiceWorker(): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        const urls = [window.location.href, ...performance.getEntriesByType('resource').map((entry) => entry.name)]
        registration.active?.postMessage({ type: 'precache', urls })
      })
  })
}
