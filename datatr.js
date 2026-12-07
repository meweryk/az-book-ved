/* ============================================================
   datatr.js — переклад текстів даних при перемиканні мови.
   sings.json написано російською, kolyadaDar.json — українською.
   sings.uk.json: російський текст → український;
   kolyadaDar.ru.json: український текст → російський.
   dataTr.tr(text) повертає текст мовою інтерфейсу (або сам текст,
   якщо перекладу немає: власні додавання користувача, давні молитви).
   dataTr.toBase(text) повертає український текст назад до російської
   основи, щоб при збереженні з української форми база не змішувалась.
   ============================================================ */
(function () {
  'use strict';
  const norm = s => String(s).replace(/­/g, '').replace(/\s+/g, ' ').trim();
  const maps = { uk: null, ru: null, back: null };

  function load(url) {
    return fetch(url, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : {})).catch(() => ({}));
  }
  const toMap = obj => new Map(Object.entries(obj).map(([k, v]) => [norm(k), v]));

  const ready = Promise.all([load('sings.uk.json'), load('kolyadaDar.ru.json')]).then(([uk, ru]) => {
    maps.uk = toMap(uk);
    maps.ru = toMap(ru);
    maps.back = new Map([...maps.uk].map(([k, v]) => [norm(v), k]));
    document.dispatchEvent(new Event('datatrready'));
  });

  function tr(text) {
    if (typeof text !== 'string' || !text) return text;
    const m = maps[window.i18n ? i18n.lang : 'ru'];
    if (!m) return text;
    const v = m.get(norm(text));
    return v === undefined ? text : v;
  }

  function toBase(text) {
    if (typeof text !== 'string' || !text || !maps.back) return text;
    const v = maps.back.get(norm(text));
    return v === undefined ? text : v;
  }

  window.dataTr = { ready, tr, toBase };
})();
