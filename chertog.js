/* ============================================================
   chertog.js — значки й розкривні описи Чертогів.
   Значки намальовані лініями (SVG), без верхньої риски,
   тому чіткі в малому розмірі й беруть колір тексту.
   Згорнуто: короткий опис і «⋯»; розгорнуто: весь опис
   та етапи (покровитель, дерево, вдача…), кожен окремо.
   Ключ значка — index чертога в kolyadaDar.json (1 Вепр … 16 Діва).
   ============================================================ */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const arm = '<path d="M2.6 0V-16.5H-17.5M-2.6 0V-9.8H-17.5"/>';
  const GLYPHS = {
    1: `<g transform="translate(24 24) rotate(45)" stroke-width="3.2">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a})">${arm}</g>`).join('')}</g>`,
    2: '<circle cx="10" cy="24" r="6"/><circle cx="38" cy="24" r="6"/><path d="M16 24H32"/>',
    3: '<circle cx="11" cy="23" r="6"/><path d="M11 29C24 30 35 28 43 21"/>',
    4: '<circle cx="24" cy="24" r="4.2"/><circle cx="24" cy="8" r="4.2"/><circle cx="24" cy="40" r="4.2"/><circle cx="8" cy="24" r="4.2"/><circle cx="40" cy="24" r="4.2"/><path d="M24 12.2V19.8M24 28.2V35.8M12.2 24H19.8M28.2 24H35.8"/>',
    5: '<path d="M24 45V8M12 11L14 29H34L36 11"/><path class="f" d="M24 2L28.5 11H19.5ZM11.3 5L16.3 13.3L7.6 14.3ZM36.7 5L40.4 14.3L31.7 13.3Z"/>',
    6: '<circle cx="24" cy="24" r="17"/>',
    7: '<path d="M5 16H36M43 32H12"/><path class="f" d="M45 16L35 21V11ZM3 32L13 27V37Z"/>',
    8: '<path d="M13 5L35 29L24 41L13 29L35 5"/>',
    9: '<path d="M24 4V44M13 17H35M13 29H35"/>',
    10: '<path d="M24 4V44M24 13L34 24L24 35L14 24Z"/>',
    11: '<path d="M24 4V44M12 14L36 34M36 14L12 34"/>',
    12: '<circle cx="24" cy="24" r="18"/><path d="M24 6V42M8.4 15L39.6 33M39.6 15L8.4 33"/>',
    13: '<path d="M23 5L11 17L22 28M26 18L37 29L26 42"/>',
    14: '<path d="M30 4L14 24H34L18 44"/>',
    15: '<path d="M13 44V5L35 14L13 24L38 43"/>',
    16: '<path d="M15 5H33V13H15ZM24 5V13M24 14L39 43H9Z"/>'
  };

  const STAGES = [
    ['patron', 'bi-sun'], ['tree', 'bi-tree'], ['nature', 'bi-stars'],
    ['men', 'bi-shield'], ['women', 'bi-flower1'], ['advice', 'bi-compass']
  ];

  function glyph(index) {
    const g = GLYPHS[index];
    return g ? `<svg class="ch-glyph" viewBox="0 0 48 48" aria-hidden="true">${g}</svg>` : '';
  }

  // Опис: короткий текст, «⋯» і етапи. ch — чертог із toSlavic() (вже перекладений)
  function text(ch) {
    const sec = ch.sections || {};
    const period = `${ch.period_start.day} ${ch.period_start.month} – ${ch.period_end.day} ${ch.period_end.month}`;
    const stages = STAGES.filter(([k]) => sec[k]).map(([k, icon]) =>
      `<details class="ch-stage"><summary><i class="bi ${icon}" aria-hidden="true"></i>${esc(t('chertog.' + k))}` +
      `${k === 'tree' ? `: ${esc(ch.tree)}` : k === 'patron' ? `: ${esc(ch.god)}` : ''}</summary><p>${esc(sec[k])}</p></details>`).join('');
    return `<div class="ch-lead">${esc(ch.description)}</div>` +
      `<button type="button" class="ch-more" aria-expanded="false" aria-label="${esc(t('chertog.more'))}">⋯</button>` +
      `<div class="ch-stages"><div class="ch-meta">${esc(t('chertog.place', { n: ch.index }))} · ${esc(period)}</div>${stages}</div>`;
  }

  // Повний блок із заголовком (сторінка календаря, переклад дати)
  function box(ch) {
    return `<div class="ch-box"><div class="ch-head">${glyph(ch.index)}<span>${esc(t('kolyada.chertog'))} ${esc(ch.name.toUpperCase())}` +
      `<small>${esc(t('kolyada.patron'))} ${esc(ch.god)} · ${esc(ch.tree)}</small></span></div>${text(ch)}</div>`;
  }

  // Натискання на блок розкриває/згортає його; етапи всередині живуть окремо
  document.addEventListener('click', e => {
    const b = e.target.closest('.ch-box');
    if (!b || e.target.closest('.ch-stages')) return;
    const open = b.classList.toggle('open');
    const btn = b.querySelector('.ch-more');
    if (btn) btn.setAttribute('aria-expanded', open);
  });

  window.chertogView = { glyph, text, box };
})();
