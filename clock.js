/* ============================================================
   clock.js — круговий годинник Круголѣта на головній сторінці.
   Кільця (ззовні всередину): числа місяця, 9 місяців, 9 днів тижня,
   циферблат 144 частин години, 16 годин. Золота стрілка — частина години,
   червона «секундна» — хід усередині частини (оберт за 37,5 с).
   У центрі, як у Круголѣті: назва години, «година.частини», час і пояс UTC.
   Під годинником — описи поточного лѣта, дня, години, чертога і залу.
   Розрахунки бере з kolyadaDar.js (window.kolyadaCore).
   ============================================================ */
(function () {
  'use strict';

  const root = document.getElementById('homeClock');
  if (!root) return;

  const NS = 'http://www.w3.org/2000/svg';
  const R = { mOut: 146, mIn: 123, wOut: 121, wIn: 101, dOut: 99, hOut: 76, hIn: 55 };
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

  let months = [], weekdays = [], hours = [], days = [], daysGroup, daysCount = 0;
  let partHand, secHand, centerName, centerNum, centerTime;
  let lastText = '', lastDays = '', daysState = null, tip = null, tipDay = 0, tipTimer = null;
  const D_R = 157, D_DOT = 8.2;

  function build(data) {
    root.innerHTML = '';
    svg = el('svg', { viewBox: '-168 -168 336 336', class: 'kclock', role: 'img' });
    root.appendChild(svg);
    el('circle', { r: 167, class: 'kclock-bg' }, svg);
    daysGroup = el('g', { class: 'k-days' }, svg);
    daysGroup.addEventListener('click', onDayClick);
    months = ring(el('g', {}, svg), 'k-month', 9, R.mIn, R.mOut, { arc: data.months.map(m => m.name) }, 11.5, 'kcm');
    weekdays = ring(el('g', {}, svg), 'k-week', 9, R.wIn, R.wOut, { arc: data.weekdays.map(w => w.name) }, 8.6, 'kcw');
    // Циферблат 144 частин години
    el('circle', { r: R.dOut, class: 'kclock-dial' }, svg);
    const ticks = el('g', { class: 'k-ticks' }, svg);
    for (let i = 0; i < 144; i++) {
      const long = i % 12 === 0, mid = i % 4 === 0;
      const [x1, y1] = pt(R.dOut - 1, i * 2.5), [x2, y2] = pt(R.dOut - (long ? 7 : mid ? 4.5 : 2.6), i * 2.5);
      el('line', { x1, y1, x2, y2, class: long ? 'long' : '' }, ticks);
      if (long) {
        const [x, y] = pt(R.dOut - 12.5, i * 2.5);
        const tx = el('text', { x, y, class: 'k-tick-num', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, ticks);
        tx.textContent = i || 144;
      }
    }
    hours = ring(el('g', {}, svg), 'k-hour', 16, R.hIn, R.hOut, { plain: data.hours_16.map(h => h.index) }, 9.5, 'kch');
    el('circle', { r: R.hIn - 2, class: 'kclock-face' }, svg);
    // Стрілки: золота — частина години (оберт за 1,5 год), червона — «секундна» (оберт за одну частину, 37,5 с)
    partHand = el('g', { class: 'k-hand-part' }, svg);
    el('line', { x1: 0, y1: -R.hIn + 3, x2: 0, y2: -R.dOut + 1 }, partHand);
    el('path', { d: `M0 ${-R.dOut + 1}l-3.2 7h6.4z` }, partHand);
    secHand = el('g', { class: 'k-hand-sec' }, svg);
    el('line', { x1: 0, y1: -R.hIn + 3, x2: 0, y2: -R.dOut }, secHand);
    el('circle', { cy: -R.dOut + 3, r: 2.2 }, secHand);
    centerName = el('text', { y: -19, class: 'k-c-name', 'text-anchor': 'middle' }, svg);
    centerNum = el('text', { y: 8, class: 'k-c-num', 'text-anchor': 'middle' }, svg);
    centerTime = el('text', { y: 27, class: 'k-c-time', 'text-anchor': 'middle' }, svg);


    tip = document.createElement('div');
    tip.className = 'kday-tip';
    tip.hidden = true;
    root.appendChild(tip);

    info = document.createElement('div');
    info.className = 'kclock-info';
    root.appendChild(info);
    buildAlarm(data);
    built = true;
  }

  // ---------- Будильник: славянський час ⇄ наш час (сайт — лише перерахунок) ----------
  // Два пов'язані рядки: «Славянское время» (година 1–16 і пройдені частини 0–143, як у центрі
  // годинника: 4.030) та «Наше время» (ГГ:ХХ). Змінюєте будь-який — інший перераховується.
  const PICK_KEY = 'az-book-ved_alarmPick';
  let alarmBox = null, alarmHour = null, alarmPart = null, alarmRange = null, alarmOurs = null,
    alarmBig = null, alarmName = null, alarmOut = null, alarmBtn = null, alarmMode = 'slavic';

  function readPick() {
    try {
      const p = JSON.parse(localStorage.getItem(PICK_KEY) || '{}');
      return { h: Math.min(16, Math.max(1, +p.h || 1)), p: Math.min(143, Math.max(0, +p.p || 0)) };
    } catch (e) { return { h: 1, p: 0 }; }
  }

  function buildAlarm(data) {
    const pick = readPick();
    alarmBox = document.createElement('div');
    alarmBox.className = 'kalarm';
    alarmBox.id = 'kAlarm';
    alarmBox.innerHTML =
      '<div class="kc-title" data-a="title"></div>' +
      '<div class="kalarm-label" data-a="slavic"></div>' +
      '<div class="kalarm-row">' +
        '<select class="form-select form-select-sm kalarm-hour"></select>' +
        '<span class="kalarm-dot">.</span>' +
        '<input type="number" class="form-control form-control-sm kalarm-part" min="0" max="143" step="1" inputmode="numeric">' +
        '<span class="kalarm-big"></span>' +
      '</div>' +
      '<input type="range" class="form-range kalarm-range" min="0" max="143" step="1">' +
      '<div class="kalarm-hint" data-a="partHint"></div>' +
      '<div class="kalarm-label" data-a="ours"></div>' +
      '<div class="kalarm-row"><input type="time" class="form-control form-control-sm kalarm-ours"><span class="kalarm-name"></span></div>' +
      '<div class="kalarm-out"></div>' +
      '<div class="kalarm-hint" data-a="how"></div>' +
      '<button type="button" class="btn btn-primary btn-sm kalarm-set" hidden></button>';
    alarmHour = alarmBox.querySelector('.kalarm-hour');
    alarmPart = alarmBox.querySelector('.kalarm-part');
    alarmRange = alarmBox.querySelector('.kalarm-range');
    alarmOurs = alarmBox.querySelector('.kalarm-ours');
    alarmBig = alarmBox.querySelector('.kalarm-big');
    alarmName = alarmBox.querySelector('.kalarm-name');
    alarmOut = alarmBox.querySelector('.kalarm-out');
    alarmBtn = alarmBox.querySelector('.kalarm-set');
    data.hours_16.forEach((h, i) => {
      const o = document.createElement('option');
      o.value = i + 1;
      o.textContent = `${i + 1} · ${h.name}`;
      alarmHour.appendChild(o);
    });
    setSlavic(pick.h, pick.p);
    const fromSlavic = e => {
      alarmMode = 'slavic';
      if (e && e.target === alarmRange) alarmPart.value = alarmRange.value;
      const v = readSlavic();
      if (e && e.target !== alarmPart) alarmPart.value = v.p;   // не заважаємо набирати число
      alarmRange.value = v.p;
      try { localStorage.setItem(PICK_KEY, JSON.stringify(v)); } catch (err) { /* ignore */ }
      updateAlarm(true);
    };
    alarmHour.addEventListener('change', fromSlavic);
    alarmPart.addEventListener('input', fromSlavic);
    alarmRange.addEventListener('input', fromSlavic);
    alarmOurs.addEventListener('input', () => {
      if (!alarmOurs.value) return;
      alarmMode = 'ours';
      const m = alarmMoment();
      setSlavic(m.h, m.p);
      try { localStorage.setItem(PICK_KEY, JSON.stringify({ h: m.h, p: m.p })); } catch (err) { /* ignore */ }
      updateAlarm(false);
    });
    alarmBtn.addEventListener('click', setAlarm);
    labelAlarm();
    root.appendChild(alarmBox);
  }

  function setSlavic(h, p) {
    alarmHour.value = h;
    alarmPart.value = p;
    alarmRange.value = p;
  }

  function labelAlarm() {
    if (!alarmBox) return;
    alarmBox.querySelectorAll('[data-a]').forEach(el => { el.textContent = t('alarm.' + el.dataset.a); });
    alarmHour.setAttribute('aria-label', t('alarm.hour'));
    alarmPart.setAttribute('aria-label', t('alarm.part'));
    alarmRange.setAttribute('aria-label', t('alarm.part'));
    alarmOurs.setAttribute('aria-label', t('alarm.ours'));
    alarmBtn.hidden = !(window.znakiApp && window.znakiApp.isApp);
    alarmBtn.textContent = t('alarm.set');
    updateAlarm(alarmMode === 'slavic');
  }

  function readSlavic() {
    let p = parseInt(alarmPart.value, 10);
    if (!Number.isFinite(p)) p = 0;
    return { h: Math.min(16, Math.max(1, +alarmHour.value || 1)), p: Math.min(143, Math.max(0, p)) };
  }

  // Найближча мить: від славянського часу (початок вибраної частини) або від нашого ГГ:ХХ
  function alarmMoment() {
    const core = window.kolyadaCore;
    const now = new Date();
    if (alarmMode === 'ours' && alarmOurs.value) {
      const [hh, mm] = alarmOurs.value.split(':').map(Number);
      const at = new Date(now);
      at.setHours(hh, mm, 0, 0);
      if (at <= now) at.setDate(at.getDate() + 1);
      const s = core.toSlavic(at);
      return { at, delta: (at - now) / 1000, h: s.hour, p: s.part - 1 };
    }
    const s = core.toSlavic(now);
    const { h, p } = readSlavic();
    const target = (h - 1) * core.data.meta.hour_seconds + p * core.data.meta.part_seconds;
    let delta = (((target - s.secInDay) % 86400) + 86400) % 86400;
    if (delta < 0.5) delta += 86400;
    return { at: new Date(now.getTime() + delta * 1000), delta, h, p };
  }

  function updateAlarm(fillOurs) {
    if (!alarmBox || !window.kolyadaCore || !window.kolyadaCore.data) return;
    const m = alarmMoment();
    alarmBig.textContent = `${m.h}.${String(m.p).padStart(3, '0')}`;
    alarmName.textContent = '';
    const name = window.kolyadaCore.data.hours_16[m.h - 1].name;
    alarmBig.title = name;
    if (fillOurs && document.activeElement !== alarmOurs) {
      // Наше время — до хвилини (так ставиться будильник)
      const r = new Date(Math.round(m.at.getTime() / 60000) * 60000);
      alarmOurs.value = `${String(r.getHours()).padStart(2, '0')}:${String(r.getMinutes()).padStart(2, '0')}`;
    }
    alarmName.textContent = `${m.h} ${t('alarm.hourShort')} · ${name}`;
    const mins = Math.round(m.delta / 60), hh = Math.floor(mins / 60);
    const left = hh ? t('alarm.hm', { h: hh, m: mins % 60 }) : t('alarm.m', { m: mins % 60 });
    alarmOut.textContent = t('alarm.left', { left });
  }

  async function setAlarm() {
    const m = alarmMoment();
    const [hh, mm] = alarmOurs.value ? alarmOurs.value.split(':').map(Number) : [m.at.getHours(), m.at.getMinutes()];
    const name = window.kolyadaCore.data.hours_16[m.h - 1].name;
    const time = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    try {
      await window.znakiApp.setAlarm(hh, mm, t('alarm.label', { h: m.h, name, p: m.p }));
      if (typeof showToast === 'function') showToast(t('alarm.done', { time }));
    } catch (e) {
      window.znakiAlert(t('alarm.fail', { e: (e && e.message) || e }));
    }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  function card(title, main, text, extra) {
    return `<div class="kc-card"><div class="kc-title">${esc(title)}</div>` +
      `<div class="kc-main">${main}</div>` +
      (text ? `<div class="kc-text">${esc(text)}</div>` : '') + (extra || '') + '</div>';
  }

  // Минулі — «past», поточний — «on»
  function mark(cells, index) {
    cells.forEach((c, i) => {
      c.g.classList.toggle('on', i === index);
      c.g.classList.toggle('past', i < index);
    });
  }

  // Числа місяця по зовнішньому колу (40 або 41)
  function buildDays(s) {
    const key = `${s.year}|${s.monthIdx}|${s.day}`;
    if (key === lastDays) return;
    lastDays = key;
    daysState = s;
    hideTip();
    daysGroup.innerHTML = '';
    days = [];
    daysCount = s.monthDays;
    const step = 360 / daysCount;
    for (let d = 1; d <= daysCount; d++) {
      const wd = (((s.weekdayIdx - (s.day - d)) % 9) + 9) % 9;
      const cls = ['k-day'];
      if (wd === 8) cls.push('rest-big');            // Неделя
      else if (wd === 2 || wd === 6) cls.push('rest'); // Третейникъ, Седмица
      if (d < s.day) cls.push('past');
      if (d === s.day) cls.push('on');
      // Натискати можна лише на червоні й світлі точки (дні відпочинку)
      if (wd === 8 || ((wd === 2 || wd === 6) && d >= s.day)) cls.push('tap');
      const g = el('g', { class: cls.join(' '), 'data-d': d, 'data-wd': wd }, daysGroup);
      const [x, y] = pt(D_R, (d - 1) * step);
      el('circle', { cx: x, cy: y, r: D_DOT }, g);
      const tx = el('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, g);
      tx.textContent = d;
    }
  }

  // Підказка до числа місяця: «20 Бейлетъ · Неделя» і, якщо треба, «день відпочинку»
  function hideTip() {
    if (!tip) return;
    tip.hidden = true;
    tipDay = 0;
    clearTimeout(tipTimer);
  }

  function onDayClick(e) {
    const g = e.target.closest('.k-day.tap');
    if (!g || !daysState) return;
    e.stopPropagation();
    const d = +g.dataset.d, wd = +g.dataset.wd;
    if (tipDay === d && !tip.hidden) { hideTip(); return; }
    const data = window.kolyadaCore.data;
    const tr = v => (window.dataTr ? dataTr.tr(v) : v);
    const notes = [];
    if (d === daysState.day) notes.push(t('clock.today'));
    if (wd === 8) notes.push(t('clock.restBig'));
    else if (wd === 2 || wd === 6) notes.push(t('clock.rest'));
    tip.innerHTML = `<b>${esc(tr(data.weekdays[wd].name))} · ${d} ${esc(daysState.month)}</b>` +
      (notes.length ? `<span>${esc(notes.join(' · '))}</span>` : '');
    tip.hidden = false;
    tipDay = d;
    // Ставимо над точкою, у межах годинника
    const box = root.getBoundingClientRect(), dot = g.getBoundingClientRect();
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let x = dot.left + dot.width / 2 - box.left - w / 2;
    x = Math.max(4, Math.min(x, box.width - w - 4));
    let y = dot.top - box.top - h - 6;
    if (y < 0) y = dot.bottom - box.top + 6;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    clearTimeout(tipTimer);
    tipTimer = setTimeout(hideTip, 4000);
  }

  document.addEventListener('click', e => { if (tip && !tip.hidden && !tip.contains(e.target)) hideTip(); });

  function render() {
    const core = window.kolyadaCore;
    if (!core || !core.data) return;
    if (!built) build(core.data);
    const now = new Date();
    const s = core.toSlavic(now);
    if (!s) return;
    const data = core.data;
    const partSec = data.meta.part_seconds, hourSec = data.meta.hour_seconds;
    const inHour = s.secInDay % hourSec;
    const inPart = inHour % partSec;

    partHand.setAttribute('transform', `rotate(${(inHour / hourSec * 360).toFixed(2)})`);
    secHand.setAttribute('transform', `rotate(${(inPart / partSec * 360).toFixed(2)})`);

    // Текст і кільця — не частіше разу на секунду
    const sec = Math.floor(now.getTime() / 1000);
    if (sec === lastText) return;
    lastText = sec;
    if (document.activeElement !== alarmPart) updateAlarm(alarmMode === 'slavic');
    buildDays(s);
    mark(months, s.monthIdx - 1);
    mark(weekdays, s.weekdayIdx);
    mark(hours, s.hour - 1);
    centerName.textContent = s.hourName;
    // Як у Круголѣті: година . пройдені частини
    centerNum.textContent = `${s.hour}.${String(s.part - 1).padStart(3, '0')}`;
    centerTime.textContent = `${now.toLocaleTimeString(i18n.locale, { hour: '2-digit', minute: '2-digit', second: '2-digit' })} · ${core.utcLabel()}`;

    // Описи оновлюємо лише при зміні години/дня/мови
    const key = [s.year, s.monthIdx, s.day, s.hour, i18n.lang].join('|');
    if (key === lastKey) return;
    lastKey = key;
    const swatch = `<span class="kc-swatch" style="background:${esc(s.elementHex)}"></span>`;
    info.innerHTML =
      card(t('kolyada.year'), `${s.year} · ${esc(s.yearName)}`, '',
        `<div class="kc-text"><b>${esc(t('kolyada.krug'))}:</b> ${s.krugYearName ? `«${esc(s.krugYearName)}» · ` : ''}${esc(t('kolyada.krugText', { n: s.krugLeto, c: s.krugCircle, l: s.letoInCircle }))}</div>` +
        (s.krugYearDesc ? `<div class="kc-text"><em>${esc(s.krugYearDesc)}</em></div>` : '') +
        `<div class="kc-text">${swatch}${esc(s.elementName)} (${esc(s.elementColor)}) — ${esc(s.elementMeaning)}</div>`) +
      card(t('kolyada.day'), `${s.day} ${esc(s.month)} · ${esc(s.weekday)}`,
        `${s.monthDescription}. ${s.weekdayDescription}`) +
      card(t('kolyada.hour'), `${s.hour} · ${esc(s.hourName)} · ${t('kolyada.part')} ${s.part}`, s.hourDescription) +
      (s.chertog ? `<div class="kc-card ch-box"><div class="kc-title">${esc(t('kolyada.chertog'))}</div>` +
        `<div class="kc-main ch-head">${chertogView.glyph(s.chertog.index)}<span>${esc(s.chertog.name)} · ${esc(s.chertog.god)}</span></div>` +
        `${chertogView.text(s.chertog)}</div>` : '') +
      (s.hall ? card(t('kolyada.hall'), `${s.hall.index} · ${esc(s.hall.name)}`, s.hall.description) : '');
    info.querySelectorAll('.kc-card:not(.ch-box)').forEach(c => c.addEventListener('click', () => c.classList.toggle('open')));
  }

  function visible() {
    return !document.hidden && root.offsetParent !== null;
  }

  function tick() {
    if (visible()) render();
  }

  // Плавний хід стрілок: кадр анімації, поки годинник видно
  function frame() {
    tick();
    timer = requestAnimationFrame(frame);
  }

  async function start() {
    if (!window.kolyadaCore || !(await window.kolyadaCore.ready())) return;
    render();
    if (!timer) timer = requestAnimationFrame(frame);
  }

  document.addEventListener('langchange', () => { lastKey = ''; lastText = ''; hideTip(); labelAlarm(); tick(); });
  document.addEventListener('visibilitychange', tick);
  document.addEventListener('datatrready', () => { lastKey = ''; tick(); });
  window.homeClock = {
    refresh: () => { lastKey = ''; lastText = ''; lastDays = ''; tick(); },
    // Відкрито з віджета (кнопка будильника): показуємо панель
    showAlarm: () => { labelAlarm(); if (alarmBox) alarmBox.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
