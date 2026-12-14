/* ============================================================
   offline.js — офлайн-режим та встановлення застосунку.
   • Індикатор «Офлайн»: показує, чи все (сторінки, бази, шрифти)
     збережено на пристрої, і докачує відсутнє за натисканням.
   • Кнопка «Встановити» (Android/Chrome/Edge) і підказка для iPhone.
   • Реєстрація Service Worker і оновлення лише за згодою користувача.
   ============================================================ */
(function () {
  'use strict';

  // В Android-застосунку все файли вже всередині APK: офлайн-кеш, індикатор і «Встановити» не потрібні
  const IN_APP = !!(window.znakiApp && window.znakiApp.isApp);
  const chip = IN_APP ? null : document.getElementById('offlineStatus');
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
      setChip('is-offline', missing.length ? `${t('off.noNet')} · ${cached}/${total}` : t('off.noNet'),
        missing.length
          ? t('off.noNetPartial', { c: cached, t: total })
          : t('off.noNetAll'));
      return;
    }
    if (total && missing.length === 0) {
      setChip('is-ready', t('off.ready'), t('off.readyTitle'));
    } else if (total) {
      setChip('is-partial', `${cached}/${total}`, t('off.partialTitle'));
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
    setChip('is-busy', `0/${missing.length}`, t('off.downloading'));
    for (const u of missing) {
      await cache.add(abs(u)).then(() => { done++; }).catch(() => { failed++; });
      setChip('is-busy', `${done + failed}/${missing.length}`, t('off.downloading'));
    }
    downloading = false;
    await checkStatus();
    if (failed) {
      alert(t('off.downloadFailed', { d: done, m: missing.length, f: failed }));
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
        window.znakiConfirm(t('off.askDownload', { n: lastStatus.missing.length })).then(ok => {
          if (ok) downloadMissing();
        });
      } else if (lastStatus.total) {
        alert(t('off.allSaved', { n: lastStatus.total }));
      }
    });
  }

  window.addEventListener('online', render);
  document.addEventListener('langchange', render);
  window.addEventListener('offline', render);

  // Просимо браузер не видаляти дані при нестачі місця
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }).catch(() => {});
  }

  // ========== SERVICE WORKER: реєстрація та оновлення ==========
  if (!IN_APP && 'serviceWorker' in navigator && 'caches' in window) {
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

      setChip('is-busy', t('off.checking'), t('off.checkingTitle'));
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
      ? t('off.updateTo', { next, cur })
      : t('off.update');
    if (await window.znakiConfirm(text, { ok: t('off.updateBtn') })) worker.postMessage({ type: 'SKIP_WAITING' });
  }

  // ========== ВСТАНОВЛЕННЯ ==========
  const installBtn = IN_APP ? null : document.getElementById('installBtn');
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
      alert(t('off.iosInstall'));
    }
  });
  // ========== РЕЗЕРВНА КОПІЯ ==========
  // Усі дані застосунку з localStorage (база знаків, мова, налаштування календаря)
  // в один JSON-файл. Кеш даних календаря не зберігаємо: він завантажується заново.
  const OWN_KEY = k => (k.startsWith('az-book-ved') || k === 'koleda_settings') && !k.endsWith('kolyadaData');

  function collectBackup() {
    const data = {};
    Object.keys(localStorage).filter(OWN_KEY).forEach(k => { data[k] = localStorage.getItem(k); });
    const prefix = window.appStorage ? appStorage.prefix : '';
    return { app: 'az-book-ved', format: 1, version: self.APP_VERSION || '', created: new Date().toISOString(), prefix, data };
  }

  async function saveBackup() {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    // У застосунку файл ляже в «Завантаження» і відкриється «Поділитися» (app-native.js)
    const ok = await window.znakiApp.saveText(`znaki_backup_${stamp}.json`, JSON.stringify(collectBackup(), null, 1), 'application/json');
    if (ok && !window.znakiApp.isApp && typeof showToast === 'function') showToast(t('backup.saved'));
  }

  function restoreBackup(file) {
    const reader = new FileReader();
    reader.onload = async () => {
      let backup = null;
      try { backup = JSON.parse(reader.result); } catch (e) { backup = null; }
      if (!backup || backup.app !== 'az-book-ved' || !backup.data || typeof backup.data !== 'object') {
        window.znakiAlert(t('backup.bad'));
        return;
      }
      // Копія з іншої адреси (сайт /az-book-ved/, /az-book-ved/index.html чи Android-застосунок) має інший
      // префікс ключів бази знаків — переносимо їх під префікс цієї сторінки
      const here = window.appStorage ? appStorage.prefix : '';
      const from = typeof backup.prefix === 'string' && backup.prefix ? backup.prefix
        : ['az-book-ved_index.html_', 'az-book-ved_'].find(p => Object.keys(backup.data).some(k => k.startsWith(p + 'symbolDB'))) || '';
      if (here && from && from !== here) {
        const moved = {};
        Object.keys(backup.data).forEach(k => {
          const rest = k.startsWith(from) ? k.slice(from.length) : null;
          if (rest !== null && k !== 'az-book-ved_lang' && !rest.startsWith('index.html_')) moved[here + rest] = backup.data[k];
          else if (!(k in moved)) moved[k] = backup.data[k];
        });
        backup.data = moved;
      }
      const keys = Object.keys(backup.data).filter(k => OWN_KEY(k) && typeof backup.data[k] === 'string');
      const when = backup.created ? new Date(backup.created).toLocaleString(window.i18n ? i18n.locale : undefined) : '?';
      const ok = await window.znakiConfirm(t('backup.ask', { when }), { ok: t('backup.restore'), danger: true });
      if (!ok) return;
      const before = collectBackup().data;
      const clearOwn = () => Object.keys(localStorage).filter(OWN_KEY).forEach(k => localStorage.removeItem(k));
      try {
        clearOwn();
        keys.forEach(k => localStorage.setItem(k, backup.data[k]));
      } catch (err) {
        // Повертаємо як було, щоб не втратити дані
        try {
          clearOwn();
          Object.keys(before).forEach(k => localStorage.setItem(k, before[k]));
        } catch (e2) { /* нічого не вдієш */ }
        window.znakiAlert(t('backup.full'));
        return;
      }
      window.location.reload();
    };
    reader.readAsText(file, 'UTF-8');
  }

  document.getElementById('backupSaveBtn')?.addEventListener('click', saveBackup);
  document.getElementById('backupRestoreBtn')?.addEventListener('click', () => document.getElementById('backupFileInput')?.click());
  document.getElementById('backupFileInput')?.addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (file) restoreBackup(file);
  });
})();
