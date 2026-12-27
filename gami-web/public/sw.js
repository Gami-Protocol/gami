// Minimal service worker: exists so Chrome/Edge treat the site as an
// installable PWA (a registered SW is one of the install criteria) and so
// the app shell — including the JS/CSS it needs to boot — still opens,
// offline, after the first visit.
//
// The precache list is build-specific (hashed asset filenames change every
// deploy), so it's not hardcoded here: `/sw-manifest.json` is generated at
// build time (see vite.config.ts) with the current commit as its version
// and every JS/CSS asset the shell needs. Caching under a version-qualified
// name means a new deployment gets its own cache and the old one is swept
// in `activate`, instead of silently keeping the previous build's shell.
const CACHE_PREFIX = 'gami-shell-';
const FALLBACK_URLS = ['/', '/favicon.svg'];

async function loadManifest() {
  try {
    const res = await fetch('/sw-manifest.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`sw-manifest ${res.status}`);
    const manifest = await res.json();
    if (typeof manifest.version !== 'string' || !Array.isArray(manifest.urls)) {
      throw new Error('malformed sw-manifest');
    }
    return manifest;
  } catch {
    // No manifest (e.g. local dev without a build) — fall back to a static
    // shell so the worker still installs, just without full offline JS/CSS.
    return { version: 'dev', urls: FALLBACK_URLS };
  }
}

function cacheName(version) {
  return `${CACHE_PREFIX}${version}`;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    loadManifest()
      .then(({ version, urls }) => caches.open(cacheName(version)).then((cache) => cache.addAll(urls)))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    loadManifest()
      .then(({ version }) => {
        const keep = cacheName(version);
        return caches
          .keys()
          .then((keys) =>
            Promise.all(
              keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== keep).map((key) => caches.delete(key)),
            ),
          );
      })
      .catch(() => undefined)
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;

      // Only a page navigation should fall back to the cached app shell —
      // a failed subresource (a JS chunk, an API GET) returning that HTML
      // with status 200 would otherwise look like a valid response to its
      // caller instead of the failure it is.
      if (event.request.mode === 'navigate') {
        const shell = await caches.match('/');
        if (shell) return shell;
      }
      return Response.error();
    }),
  );
});
