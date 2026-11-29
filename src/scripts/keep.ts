/** Registers public/sw.js, which keeps what has loaded on the device. Built site only. */
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined));
}
// Tells BaseLayout's timer the scripts have arrived.
(window as Window & { __ifyScripts?: boolean }).__ifyScripts = true;
export {};
