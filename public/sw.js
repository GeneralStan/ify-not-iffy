/* Keeps what has loaded, so a revisit or a dropped connection doesn't fetch it again.
   - Files whose address changes with their content (/_astro/, or ?v=): from the device, for good.
   - Pages: the network, and the last copy if it fails or takes over 5 seconds.
   - Everything else from this site: the network, and the last copy if it fails.
   Clips are fetched and kept by the page itself (src/scripts/clips.ts).
   To turn this off everywhere: replace the file with one that unregisters itself. */
const BOX = 'ify-site-1';
const LIMIT = 400;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith('ify-site-') && name !== BOX) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

async function keep(request, response) {
  if (response.status !== 200 || response.type !== 'basic') return;
  if (Number(response.headers.get('Content-Length')) > 4e6) return;
  try {
    const box = await caches.open(BOX);
    const url = new URL(request.url);
    if (url.searchParams.has('v')) await box.delete(request, { ignoreSearch: true }); // the version this one replaces
    await box.put(request, response);
    const all = await box.keys();
    for (const old of all.slice(0, Math.max(0, all.length - LIMIT))) await box.delete(old);
  } catch {
    /* No room left: carry on without keeping it. */
  }
}

const late = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), ms));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || request.headers.has('range')) return;
  if (/\.(mp4|webm|mov|pdf)$/.test(url.pathname) || url.pathname === '/sw.js') return;

  const fromNetwork = async () => {
    const response = await fetch(request);
    const kept = keep(request, response.clone());
    try {
      event.waitUntil(kept);
    } catch {
      /* The page already has its answer; this finishes on its own. */
    }
    return response;
  };
  if (url.pathname.startsWith('/_astro/') || url.pathname.startsWith('/fonts/') || url.searchParams.has('v')) {
    event.respondWith(caches.match(request).then((kept) => kept || fromNetwork()));
    return;
  }
  event.respondWith(
    (async () => {
      const page = request.mode === 'navigate';
      const kept = await caches.match(request, { ignoreSearch: page });
      if (!kept) return fromNetwork();
      const network = fromNetwork();
      network.catch(() => {});
      return (page ? Promise.race([network, late(5000)]) : network).catch(() => kept);
    })(),
  );
});
