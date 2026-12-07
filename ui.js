/* ============================================================
   ui.js — власні вікна замість системних alert() / confirm().
   • znakiAlert(текст)            → Promise (закрилось)
   • znakiConfirm(текст)          → Promise<boolean>
   • window.alert перевизначено на znakiAlert;
     window.confirm НЕ перевизначено — використовуйте await znakiConfirm.
   ============================================================ */
(function () {
  'use strict';
  if (window.znakiConfirm) return;

  const tr = (k, fallback) => (window.t ? window.t(k) : fallback);
  let overlay, titleEl, textEl, okBtn, cancelBtn, resolver = null, lastFocus = null;

  function build() {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'z-modal-overlay';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="z-modal" role="dialog" aria-modal="true" aria-labelledby="zModalTitle" aria-describedby="zModalText">
        <div class="z-modal-head" id="zModalTitle"></div>
        <div class="z-modal-text" id="zModalText"></div>
        <div class="z-modal-actions">
          <button type="button" class="btn btn-secondary btn-sm z-modal-cancel"></button>
          <button type="button" class="btn btn-primary btn-sm z-modal-ok"></button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    titleEl = overlay.querySelector('.z-modal-head');
    textEl = overlay.querySelector('.z-modal-text');
    okBtn = overlay.querySelector('.z-modal-ok');
    cancelBtn = overlay.querySelector('.z-modal-cancel');
    okBtn.addEventListener('click', () => close(true));
    cancelBtn.addEventListener('click', () => close(false));
    overlay.addEventListener('click', e => { if (e.target === overlay) close(false); });
    document.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      if (e.key === 'Escape') close(false);
      if (e.key === 'Enter') close(true);
    });
  }

  function close(value) {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    const r = resolver;
    resolver = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (r) r(value);
  }

  function open(message, withCancel, opts) {
    build();
    if (resolver) close(false);
    opts = opts || {};
    lastFocus = document.activeElement;
    titleEl.textContent = opts.title || tr('app.name', 'Книга знаков');
    textEl.textContent = String(message == null ? '' : message);
    okBtn.textContent = opts.ok || tr('ui.ok', 'OK');
    cancelBtn.textContent = opts.cancel || tr('ui.cancel', 'Отмена');
    cancelBtn.hidden = !withCancel;
    okBtn.classList.toggle('btn-danger', !!opts.danger);
    okBtn.classList.toggle('btn-primary', !opts.danger);
    overlay.hidden = false;
    okBtn.focus();
    return new Promise(resolve => { resolver = resolve; });
  }

  window.znakiAlert = (message, opts) => open(message, false, opts).then(() => undefined);
  window.znakiConfirm = (message, opts) => open(message, true, opts);
  window.alert = message => { window.znakiAlert(message); };
})();
