/* ============================================================
   clock.js — круговий годинник Круголѣта на головній сторінці.
   Кільця (ззовні всередину): 9 місяців, 9 днів тижня, 16 годин.
   Стрілка показує час доби, у центрі — година, частина і місцевий час.
   Під годинником — описи поточного лѣта, дня, години, чертога і залу.
   Розрахунки бере з kolyadaDar.js (window.kolyadaCore).
   ============================================================ */
(function () {
  'use strict';

  const root = document.getElementById('homeClock');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const R = { mOut: 156, mIn: 126, wOut: 124, wIn: 98, hOut: 96, hIn: 70, part: 64 };
  let svg = null, info = null, timer = null, built = false, lastKey = '';

  function el(name, attrs, parent) {
    const node = document.createElementNS(NS, name);
    Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
    if (parent) parent.appendChild(node);
    return node;
  }

  // Точка на колі: кут 0° — угорі, за годинниковою стрілкою
  function pt(r, deg) {
    const a = (deg - 90) * Math.PI / 180;
    return [+(r * Math.cos(a)).toFixed(2), +(r * Math.sin(a)).toFixed(2)];
  }

  function sectorPath(r1, r2, a1, a2) {
    const large = a2 - a1 > 180 ? 1 : 0;
    const [x1, y1] = pt(r2, a1), [x2, y2] = pt(r2, a2);
    const [x3, y3] = pt(r1, a2), [x4, y4] = pt(r1, a1);
    return `M${x1} ${y1}A${r2} ${r2} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${large} 0 ${x4} ${y4}Z`;
  }

  // Дуга для підпису: у нижній половині кола — у зворотний бік, щоб текст не був догори дриґом
  function labelArc(r, a1, a2) {
    const mid = (a1 + a2) / 2;
    const flip = mid > 90 && mid < 270;
    const large = a2 - a1 > 180 ? 1 : 0;
    if (flip) {
      const [x1, y1] = pt(r, a2), [x2, y2] = pt(r, a1);
      return `M${x1} ${y1}A${r} ${r} 0 ${large} 0 ${x2} ${y2}`;
    }
    const [x1, y1] = pt(r, a1), [x2, y2] = pt(r, a2);
    return `M${x1} ${y1}A${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  }

  function ring(group, cls, count, r1, r2, labels, fontSize, idPrefix) {
    const step = 360 / count;
    const cells = [];
    for (let i = 0; i < count; i++) {
      const a1 = i * step, a2 = (i + 1) * step;
      const g = el('g', { class: cls }, group);
      el('path', { d: sectorPath(r1, r2, a1 + 0.4, a2 - 0.4), class: 'cell' }, g);
      const mid = (r1 + r2) / 2;
      if (labels.arc) {
        const midA = (a1 + a2) / 2;
        const flip = midA > 90 && midA < 270;
        const id = `${idPrefix}${i}`;
        el('path', { id, d: labelArc(mid + (flip ? fontSize * 0.36 : -fontSize * 0.36), a1, a2), fill: 'none' }, g);
        const text = el('text', { class: 'label', 'font-size': fontSize }, g);
        const tp = el('textPath', { href: `#${id}`, startOffset: '50%', 'text-anchor': 'middle' }, text);
        tp.textContent = labels.arc[i];
        cells.push({ g, label: tp });
      } else {
        const [x, y] = pt(mid, (a1 + a2) / 2);
        const text = el('text', { x, y, class: 'label', 'font-size': fontSize, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
        text.textContent = labels.plain[i];
        cells.push({ g, label: text });
      }
    }
    return cells;
  }

  let months = [], weekdays = [], hours = [], hand, partArc, centerHour, centerPart, centerTime;

  function build(data) {
    root.innerHTML = '';
    svg = el('svg', { viewBox: '-160 -160 320 320', class: 'kclock', role: 'img' });
    root.appendChild(svg);
    el('circle', { r: 158, class: 'kclock-bg' }, svg);
    months = ring(el('g', {}, svg), 'k-month', 9, R.mIn, R.mOut, { arc: data.months.map(m => m.name) }, 12, 'kcm');
    weekdays = ring(el('g', {}, svg), 'k-week', 9, R.wIn, R.wOut, { arc: data.weekdays.map(w => w.name) }, 9.5, 'kcw');
    hours = ring(el('g', {}, svg), 'k-hour', 16, R.hIn, R.hOut, { plain: data.hours_16.map(h => h.index) }, 10, 'kch');
    el('circle', { r: R.part, class: 'kclock-face' }, svg);
    // 144 частини години — тонкі риски
    const ticks = el('g', { class: 'k-ticks' }, svg);
    for (let i = 0; i < 144; i += 4) {
      const [x1, y1] = pt(R.part - 2, i * 2.5), [x2, y2] = pt(R.part - (i % 36 === 0 ? 9 : 5), i * 2.5);
      el('line', { x1, y1, x2, y2 }, ticks);
    }
    partArc = el('path', { class: 'k-part' }, svg);
    hand = el('g', { class: 'k-hand' }, svg);
    el('line', { x1: 0, y1: 8, x2: 0, y2: -R.mOut + 4 }, hand);
    el('circle', { cy: -R.mOut + 4, r: 3.2 }, hand);
    el('circle', { r: 4.5, class: 'k-pin' }, svg);
    centerHour = el('text', { y: -14, class: 'k-c-hour', 'text-anchor': 'middle' }, svg);
    centerPart = el('text', { y: 8, class: 'k-c-part', 'text-anchor': 'middle' }, svg);
    centerTime = el('text', { y: 30, class: 'k-c-time', 'text-anchor': 'middle' }, svg);

    info = document.createElement('div');
    info.className = 'kclock-info';
    root.appendChild(info);
    built = true;
  }

  function mark(cells, index) {
    cells.forEach((c, i) => c.g.classList.toggle('on', i === index));
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  function card(title, main, text, extra) {
    return `<div class="kc-card"><div class="kc-title">${esc(title)}</div>` +
      `<div class="kc-main">${main}</div>` +
      (text ? `<div class="kc-text">${esc(text)}</div>` : '') + (extra || '') + '</div>';
  }

  function render() {
    const core = window.kolyadaCore;
    if (!core || !core.data) return;
    if (!built) build(core.data);
    const now = new Date();
    const s = core.toSlavic(now);
    if (!s) return;
    const data = core.data;

    mark(months, s.monthIdx - 1);
    mark(weekdays, data.weekdays.findIndex(w => w.name === s.weekday));
    mark(hours, s.hour - 1);

    // Стрілка: частка доби від її початку
    const start = core.dayStart;
    const startSec = start.getHours() * 3600 + start.getMinutes() * 60;
    let sec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() - startSec;
    if (sec < 0) sec += 86400;
    hand.setAttribute('transform', `rotate(${(sec / 86400 * 360).toFixed(2)})`);
    const partDeg = Math.min(359.9, (s.part - 1 + (s.sig - 1) / 144) / 144 * 360);
    const [x1, y1] = pt(R.part - 2, 0), [x2, y2] = pt(R.part - 2, partDeg);
    partArc.setAttribute('d', `M${x1} ${y1}A${R.part - 2} ${R.part - 2} 0 ${partDeg > 180 ? 1 : 0} 1 ${x2} ${y2}`);

    centerHour.textContent = s.hourName;
    centerPart.textContent = `${t('kolyada.hour')} ${s.hour} · ${t('kolyada.part')} ${s.part}`;
    centerTime.textContent = now.toLocaleTimeString(i18n.locale, { hour: '2-digit', minute: '2-digit' });

    // Описи оновлюємо лише при зміні години/дня/мови
    const key = [s.year, s.monthIdx, s.day, s.hour, i18n.lang].join('|');
    if (key === lastKey) return;
    lastKey = key;
    const swatch = `<span class="kc-swatch" style="background:${esc(s.elementHex)}"></span>`;
    info.innerHTML =
      card(t('kolyada.year'), `${s.year} · ${esc(s.yearName)}`, '',
        `<div class="kc-text">${swatch}${esc(s.elementName)} (${esc(s.elementColor)}) — ${esc(s.elementMeaning)}</div>`) +
      card(t('kolyada.day'), `${s.day} ${esc(s.month)} · ${esc(s.weekday)}`,
        `${s.monthDescription}. ${s.weekdayDescription}`) +
      card(t('kolyada.hour'), `${s.hour} · ${esc(s.hourName)}`, s.hourDescription) +
      (s.chertog ? card(t('kolyada.chertog'), `${esc(s.chertog.name)} · ${esc(s.chertog.god)}`,
        s.chertog.description, `<div class="kc-text"><em>${esc(t('kolyada.tree'))}: ${esc(s.chertog.tree)}</em></div>`) : '') +
      (s.hall ? card(t('kolyada.hall'), `${s.hall.index} · ${esc(s.hall.name)}`, s.hall.description) : '');
    info.querySelectorAll('.kc-card').forEach(c => c.addEventListener('click', () => c.classList.toggle('open')));
  }

  function visible() {
    return !document.hidden && root.offsetParent !== null;
  }

  function tick() {
    if (visible()) render();
  }

  async function start() {
    if (!window.kolyadaCore || !(await window.kolyadaCore.ready())) return;
    render();
    if (!timer) timer = setInterval(tick, 1000);
  }

  document.addEventListener('langchange', () => { lastKey = ''; tick(); });
  document.addEventListener('visibilitychange', tick);
  window.homeClock = { refresh: () => { lastKey = ''; tick(); } };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
