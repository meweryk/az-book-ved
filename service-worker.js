// =============================================================
//  Service Worker «Книга Знаків»
//  - версія береться з version.js (одне місце для номера)
//  - відносні шляхи: працює на GitHub Pages у будь-якій підпапці
//  - локальний vendor/ (Bootstrap, іконки, шрифти) — без CDN
//  - дані (sings.json, kolyadaDar.json, HTML) — мережа з таймаутом
//  - нова версія встановлюється лише після згоди користувача
// =============================================================

importScripts('./version.js');
const CACHE_VERSION = 'v' + self.APP_VERSION;
const STATIC_CACHE_NAME = `az-book-static-${CACHE_VERSION}`;
const IMAGES_CACHE_NAME = `az-book-images-${CACHE_VERSION}`;
const DATA_CACHE_NAME = `az-book-data-${CACHE_VERSION}`;

const BASE_URL = new URL('./', self.location);
const FALLBACK_HTML = new URL('./index.html', BASE_URL).href;

// Усе, що потрібно для роботи без інтернету.
// Цей самий список використовує offline.js для індикатора.
const STATIC_URLS = [
  './',
  './index.html',
  './manifest.json',
  './version.js',
  './i18n.js',
  './datatr.js',
  './ui.js',
  './style.css',
  './vedic.css',
  './script.js',
  './offline.js',
  './sings.json',
  './sings.uk.json',
  './kolyadaDar.ru.json',
  './kolyadaDar.html',
  './kolyadaDar.css',
  './chertog.js',
  './kolyadaDar.js',
  './kolyadaDar.json',
  './clock.js',
  './app-native.js',
  './splash-bg.webp',
  './sokol.webp',
  './footer.webp',
  './meweryk-glyph.webp',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './vendor/bootstrap.min.css',
  './vendor/bootstrap.bundle.min.js',
  './vendor/bootstrap-icons.min.css',
  './vendor/fonts/bootstrap-icons.woff2',
  './vendor/fonts/bootstrap-icons.woff',
  './vendor/fonts.css',
  './vendor/fonts/noto-sans-runic-runic-400-normal.woff2',
  './vendor/fonts/noto-serif-devanagari-devanagari-400-normal.woff2',
  './vendor/fonts/ponomar-cyrillic-400-normal.woff2',
  './vendor/fonts/ponomar-cyrillic-ext-400-normal.woff2',
  './vendor/fonts/pt-serif-cyrillic-400-normal.woff2',
  './vendor/fonts/pt-serif-cyrillic-700-normal.woff2',
  './vendor/fonts/pt-serif-cyrillic-ext-400-normal.woff2',
  './vendor/fonts/pt-serif-cyrillic-ext-700-normal.woff2',
  './vendor/fonts/pt-serif-latin-400-normal.woff2',
  './vendor/fonts/pt-serif-latin-700-normal.woff2'
];

const DATA_FILES = ['/sings.json', '/kolyadaDar.json'];

// При поганому зв'язку не чекаємо хвилину:
// через NETWORK_TIMEOUT_MS віддаємо те, що є в кеші.
const NETWORK_TIMEOUT_MS = 4000;

function networkFirst(request, cacheName) {
  return new Promise(resolve => {
    let settled = false;
    const finish = response => {
      if (!settled && response) {
        settled = true;
        resolve(response);
      }
    };
    const fromCache = () => caches.match(request, { ignoreSearch: true });

    const timer = setTimeout(() => {
      fromCache().then(finish);
    }, NETWORK_TIMEOUT_MS);

    fetch(request, { cache: 'no-cache' })
      .then(response => {
        clearTimeout(timer);
        if (response && response.ok) {
          const clone = response.clone();
          caches.open(cacheName).then(c => c.put(request, clone)).catch(() => {});
        }
        finish(response);
      })
      .catch(() => {
        clearTimeout(timer);
        fromCache().then(cached => {
          if (!settled) {
            settled = true;
            resolve(cached || Response.error());
          }
        });
      });
  });
}

// ---------- INSTALL ----------
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then(cache => Promise.all(
      // cache: 'reload' — беремо файли з сервера в обхід HTTP-кешу браузера,
      // щоб у нову версію не потрапили старі файли.
      // Помилка одного файлу не зриває всю установку.
      STATIC_URLS.map(url =>
        cache.add(new Request(url, { cache: 'reload' })).catch(err => {
          console.warn('[SW] Не закешовано:', url, '—', err.message);
        })
      )
    )).then(() => isLegacyWorkerActive()).then(legacy => {
      // Старий SW (до v1.9.0) не вміє приймати SKIP_WAITING,
      // тому при переході з нього активуємося одразу.
      if (legacy) return self.skipWaiting();
    })
  );
  // Інакше skipWaiting() не викликаємо: нова версія чекає,
  // поки користувач натисне «Оновити» (повідомлення SKIP_WAITING).
});

// Чи зараз працює стара версія SW (з абсолютними шляхами, без version.js)?
async function isLegacyWorkerActive() {
  const names = (await caches.keys())
    .filter(n => n.startsWith('az-book-static-') && n !== STATIC_CACHE_NAME);
  if (!names.length) return false;
  for (const name of names) {
    const cache = await caches.open(name);
    if (await cache.match(new URL('./version.js', BASE_URL).href, { ignoreSearch: true })) return false;
  }
  return true;
}

// ---------- ACTIVATE ----------
self.addEventListener('activate', event => {
  const current = [STATIC_CACHE_NAME, IMAGES_CACHE_NAME, DATA_CACHE_NAME];
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(
        names
          .filter(name => name.startsWith('az-book-') && !current.includes(name))
          .map(name => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

// ---------- FETCH ----------
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Зовнішні ресурси (інші сайти) — кеш, потім мережа
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        if (response && (response.ok || response.type === 'opaque')) {
          const clone = response.clone();
          caches.open(STATIC_CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
        }
        return response;
      }))
    );
    return;
  }

  // 1) Картинки з /pictures/ — спершу кеш
  if (url.pathname.includes('/pictures/')) {
    event.respondWith(
      caches.open(IMAGES_CACHE_NAME).then(cache =>
        cache.match(request).then(cached => cached || fetch(request).then(response => {
          if (response && response.ok) cache.put(request, response.clone());
          return response;
        }))
      ).catch(() => caches.match(request))
    );
    return;
  }

  // 2) Бази даних — спершу мережа (з таймаутом), потім кеш
  if (DATA_FILES.some(f => url.pathname.endsWith(f))) {
    event.respondWith(networkFirst(request, DATA_CACHE_NAME));
    return;
  }

  // 3) Сторінки (HTML) — спершу мережа (з таймаутом), запасний варіант — index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      networkFirst(request, STATIC_CACHE_NAME).then(response => {
        if (response && response.type !== 'error') return response;
        return caches.match(FALLBACK_HTML);
      })
    );
    return;
  }

  // 4) Решта (CSS, JS, шрифти, іконки) — з кешу одразу, оновлення у фоні
  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(cached => {
      const network = fetch(request).then(response => {
        if (response && response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(STATIC_CACHE_NAME).then(c => c.put(request, clone)).catch(() => {});
        }
        return response;
      }).catch(() => null);

      if (cached) return cached;
      return network.then(resp => resp || new Response('', { status: 504, statusText: 'Offline' }));
    })
  );
});

// ---------- MESSAGE ----------
self.addEventListener('message', event => {
  const type = event.data && event.data.type;
  if (type === 'GET_VERSION' && event.ports[0]) {
    event.ports[0].postMessage({ version: CACHE_VERSION });
  }
  if (type === 'GET_STATIC_URLS' && event.ports[0]) {
    event.ports[0].postMessage({ urls: STATIC_URLS });
  }
  if (type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
