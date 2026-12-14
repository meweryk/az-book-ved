/* ============================================================
   app-native.js — зв'язок сайту з Android-застосунком (APK).
   На сайті (браузер, PWA) нічого не змінює, лише дає спільне
   збереження файлів (znakiApp.saveText) і посилання на APK у меню.
   У застосунку (Capacitor):
   • експорт CSV і резервна копія зберігаються в «Завантаження/Книга знаков»
     і одразу пропонують «Поділитися» (файл можна передати на ПК чи інший телефон);
   • пояс і початок доби з налаштувань календаря передаються віджету годинника;
   • у меню — «Віджет годинника на екран» і «Перевірити оновлення»;
   • будильник: година і частина Круголѣта → системний будильник телефону.
   ============================================================ */
(function () {
  'use strict';

  const Cap = window.Capacitor;
  const isApp = !!(Cap && Cap.isNativePlatform && Cap.isNativePlatform());
  const P = isApp && Cap.Plugins ? Cap.Plugins : {};
  const tr = (k, v) => (window.t ? window.t(k, v) : k);
  const say = text => (window.znakiAlert ? window.znakiAlert(text) : alert(text));

  if (isApp) document.documentElement.classList.add('is-app');

  // Зберегти текстовий файл: у браузері — звичайне завантаження, у застосунку — в «Завантаження»
  async function saveText(name, text, mime) {
    if (isApp && P.Znaki) {
      try {
        const r = await P.Znaki.saveFile({ name, text, share: true });
        if (typeof showToast === 'function') showToast(tr('app.saved', { where: r.where }));
        return true;
      } catch (e) {
        say(tr('app.saveFailed', { e: (e && e.message) || e }));
        return false;
      }
    }
    const blob = new Blob([text], { type: mime || 'application/octet-stream' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  }

  // Налаштування годинника для віджета: пояс UTC і початок доби
  function syncClock() {
    if (!isApp || !P.Znaki) return;
    const core = window.kolyadaCore;
    if (!core || !core.dayStart) return;
    const start = core.dayStart;
    P.Znaki.setClock({ utcOffset: core.utcOffset, dayStartMin: start.getHours() * 60 + start.getMinutes() }).catch(() => {});
  }

  async function pinWidget() {
    try {
      const r = await P.Znaki.pinWidget();
      say(tr(r && r.pinned ? 'app.widgetAsked' : 'app.widgetHow'));
    } catch (e) {
      say(tr('app.widgetHow'));
    }
  }

  // Оновлення: ZnUpdate дізнається версію з релізів GitHub, завантажує APK, звіряє підпис і відкриває встановлення
  async function checkUpdates(btn) {
    const Up = P.ZnUpdate;
    if (!Up) return;
    const label = btn.textContent;
    const done = () => { btn.disabled = false; btn.textContent = label; };
    btn.disabled = true;
    btn.textContent = tr('upd.checking');
    let sub = null;
    try {
      const r = await Up.check();
      if (!r.available) { done(); say(tr('upd.latest', { name: r.currentName, code: r.currentCode })); return; }
      const mb = r.size ? ` (${(r.size / 1048576).toFixed(1)} МБ)` : '';
      const ok = await window.znakiConfirm(tr('upd.available', {
        name: r.latestName, code: r.latestCode, mb, cur: r.currentName, curCode: r.currentCode
      }), { ok: tr('upd.install') });
      if (!ok) { done(); return; }
      sub = await Up.addListener('progress', p => {
        if (p.total) btn.textContent = tr('upd.loading', { p: Math.round(p.loaded * 100 / p.total) });
      });
      btn.textContent = tr('upd.loading', { p: 0 });
      await Up.download();
      const res = await Up.install();
      done();
      if (res && res.needsPermission) say(tr('upd.perm'));
    } catch (e) {
      done();
      say((e && e.message) || tr('upd.fail'));
    } finally {
      if (sub && sub.remove) sub.remove();
    }
  }

  // Системний будильник (годинник телефону) на годину:хвилину
  function setAlarm(hour, minutes, message) {
    if (!isApp || !P.Znaki) return Promise.reject(new Error('no app'));
    return P.Znaki.setAlarm({ hour, minutes, message });
  }

  // Дзвіночок на віджеті відкриває застосунок одразу на панелі «Година Круголѣта → наш час»
  function openAlarm() {
    document.querySelector('.nav-btn[data-page="home"]')?.click();
    setTimeout(() => window.homeClock && window.homeClock.showAlarm(), 300);
  }

  function setupMenu() {
    const web = document.querySelectorAll('.nav-web-only');
    const app = document.querySelectorAll('.nav-app-only');
    web.forEach(el => { el.hidden = isApp; });
    app.forEach(el => { el.hidden = !isApp; });
    if (!isApp) return;
    document.getElementById('navWidgetBtn')?.addEventListener('click', pinWidget);
    document.getElementById('navUpdateBtn')?.addEventListener('click', e => checkUpdates(e.currentTarget));
    // Ссылка на веб-версию: всегда во внешнем браузере, а не внутри приложения
    document.getElementById('navWebLink')?.addEventListener('click', e => {
      if (!P.Znaki) return;
      e.preventDefault();
      P.Znaki.openUrl({ url: e.currentTarget.href }).catch(() => { window.open(e.currentTarget.href, '_blank'); });
    });
  }

  async function start() {
    setupMenu();
    if (isApp && window.kolyadaCore && await window.kolyadaCore.ready()) syncClock();
    if (isApp && P.Znaki) {
      window.addEventListener('znakiOpenAlarm', openAlarm);
      P.Znaki.launchTarget().then(r => { if (r && r.target === 'alarm') openAlarm(); }).catch(() => {});
    }
  }

  window.znakiApp = { isApp, saveText, syncClock, setAlarm };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
