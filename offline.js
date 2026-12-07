/* ============================================================
   offline.js — офлайн-режим та встановлення застосунку.
   • Індикатор «Офлайн»: показує, чи все (сторінки, бази, шрифти)
     збережено на пристрої, і докачує відсутнє за натисканням.
   • Кнопка «Встановити» (Android/Chrome/Edge) і підказка для iPhone.
   • Реєстрація Service Worker і оновлення лише за згодою користувача.
   ============================================================ */
(function () {
  'use strict';

  const chip = document.getElementById('offlineStatus');
  const chipText = chip ? chip.querySelector('.status-text') : null;
  const chipIcon = chip ? chip.querySelector('i') : null;

  let coreUrls = [];
  let lastStatus = { total: 0, cached: 0, missing: [] };
  let downloading = false;

  function setChip(state, text, title) {
    if (!chip) return;
    chip.hidden = false;
    chip.classList.remove('is-ready', 'is-partial', 'is-offline', 'is-busy');
    chip.classList.add(state);
    if (chipText) chipText.textContent = text;
    if (chipIcon) {
      chipIcon.className = 'bi ' + ({
        'is-ready': 'bi-cloud-check',
        'is-partial': 'bi-cloud-arrow-down',
        'is-offline': 'bi-wifi-off',
        'is-busy': 'bi-arrow-repeat spin'
      }[state] || 'bi-cloud');
    }
    chip.title = title || text;
  }

  function abs(u) {
    return new URL(u, document.baseURI).href;
  }

  // Питаємо в активного Service Worker, що він кешує (єдине джерело списку)
  function askWorker(worker, type) {
    return new Promise(resolve => {
      if (!worker) return resolve(null);
      try {
        const ch = new MessageChannel();
        ch.port1.onmessage = e => resolve(e.data || null);
        worker.postMessage({ type }, [ch.port2]);
        setTimeout(() => resolve(null), 1500);
      } catch (e) { resolve(null); }
    });
  }

  async function loadCoreUrls() {
    if (coreUrls.length) return coreUrls;
    const reg = await navigator.serviceWorker.ready;
    const answer = await askWorker(reg.active, 'GET_STATIC_URLS');
    if (answer && Array.isArray(answer.urls)) coreUrls = answer.urls.filter(u => u !== './');
    return coreUrls;
  }

  async function checkStatus() {
    const all = await loadCoreUrls();
    if (!all.length) return lastStatus;
    const missing = [];
    await Promise.all(all.map(async u => {
      const hit = await caches.match(abs(u), { ignoreSearch: true });
      if (!hit) missing.push(u);
    }));
    lastStatus = { total: all.length, cached: all.length - missing.length, missing };
    render();
    return lastStatus;
  }

  function render() {
    if (downloading) return;
    const { total, cached, missing } = lastStatus;
    if (!navigator.onLine) {
      setChip('is-offline', missing.length ? `Немає мережі · ${cached}/${total}` : 'Немає мережі',
        missing.length
          ? `Немає підключення. На пристрої ${cached} з ${total} файлів, частина розділів може не відкритися.`
          : 'Немає підключення. Усе збережено на пристрої, застосунок працює.');
      return;
    }
    if (total && missing.length === 0) {
      setChip('is-ready', 'Офлайн', 'Усе збережено на пристрої: застосунок працює без інтернету');
    } else if (total) {
      setChip('is-partial', `${cached}/${total}`, 'Не все збережено для роботи без інтернету. Натисніть, щоб завантажити');
    }
  }

  async function downloadMissing() {
    if (downloading) return;
    const missing = lastStatus.missing.slice();
    if (!missing.length) return;
    downloading = true;
    const names = await caches.keys();
    const cacheName = names.filter(n => n.startsWith('az-book-static-')).sort().pop() || 'az-book-static-extra';
    const cache = await caches.open(cacheName);
    let done = 0, failed = 0;
    setChip('is-busy', `0/${missing.length}`, 'Завантажую для офлайну…');
    for (const u of missing) {
      await cache.add(abs(u)).then(() => { done++; }).catch(() => { failed++; });
      setChip('is-busy', `${done + failed}/${missing.length}`, 'Завантажую для офлайну…');
    }
    downloading = false;
    await checkStatus();
    if (failed) {
      alert(`Завантажено ${done} з ${missing.length} файлів. ${failed} не вдалося завантажити.`);
    }
  }

  if (chip) {
    chip.addEventListener('click', () => {
      if (downloading) return;
      if (!navigator.onLine) {
        alert(chip.title);
        return;
      }
      if (lastStatus.missing.length) {
        if (confirm(`Для роботи без інтернету бракує ${lastStatus.missing.length} файлів.\n\nЗавантажити зараз?`)) {
          downloadMissing();
        }
      } else if (lastStatus.total) {
        alert(`Усе збережено на пристрої (${lastStatus.total} файлів).\nЗастосунок працює без інтернету.\n\nВаші зміни в базі знаків зберігаються лише в цьому браузері.`);
      }
    });
  }

  window.addEventListener('online', render);
  window.addEventListener('offline', render);

  // Просимо браузер не видаляти дані при нестачі місця
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }).catch(() => {});
  }

  // ========== SERVICE WORKER: реєстрація та оновлення ==========
  if ('serviceWorker' in navigator && 'caches' in window) {
    window.addEventListener('load', () => {
      const basePath = window.location.pathname.replace(/\/[^/]*$/, '');
      const hadController = !!navigator.serviceWorker.controller;

      navigator.serviceWorker.register(`${basePath}/service-worker.js`, {
        scope: `${basePath}/`,
        updateViaCache: 'none'
      }).then(reg => {
        setInterval(() => reg.update(), 30 * 60 * 1000);

        // Оновлення знайдено, поки сторінка відкрита
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              promptUpdate(worker);
            }
          });
        });
        // Оновлення вже чекає (сторінку відкрили після установки)
        if (reg.waiting && navigator.serviceWorker.controller) {
          promptUpdate(reg.waiting);
        }
      }).catch(err => console.warn('SW registration failed:', err));

      // Перезавантажуємо один раз, коли нова версія взяла контроль.
      // При першій установці не перезавантажуємо — нема що оновлювати.
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      setChip('is-busy', 'Офлайн…', 'Перевіряю, що збережено на пристрої');
      navigator.serviceWorker.ready.then(() => {
        checkStatus();
        // Перший візит: SW ще завантажує файли — перевіряємо повторно
        let tries = 0;
        const iv = setInterval(() => {
          tries++;
          if (tries > 12 || (lastStatus.total && !lastStatus.missing.length)) { clearInterval(iv); return; }
          if (!downloading) checkStatus();
        }, 3000);
      });
    });
  } else if (chip) {
    chip.hidden = true;
  }

  async function promptUpdate(worker) {
    const answer = await askWorker(worker, 'GET_VERSION');
    const next = answer && answer.version;
    const cur = self.APP_VERSION ? `v${self.APP_VERSION}` : '';
    const text = next && cur && next !== cur
      ? `Доступна нова версія: ${next} (у вас ${cur}). Оновити зараз?`
      : 'Доступна нова версія застосунку. Оновити зараз?';
    if (confirm(text)) worker.postMessage({ type: 'SKIP_WAITING' });
  }

  // ========== ВСТАНОВЛЕННЯ ==========
  const installBtn = document.getElementById('installBtn');
  let deferredPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) installBtn.hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
  });
  if (installBtn && isIOS && !isStandalone) installBtn.hidden = false;

  installBtn?.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice.catch(() => null);
      deferredPrompt = null;
      installBtn.hidden = true;
    } else if (isIOS) {
      alert('Щоб встановити «Книгу знаків» на iPhone або iPad:\n1. Натисніть «Поділитися» внизу Safari.\n2. Оберіть «На екран Додому».');
    }
  });
})();
