#!/usr/bin/env node
/* ============================================================
   Перевірка бази знаків (sings.json) на повтори та помилки.

   node tools/check-data.mjs          — звіт
   node tools/check-data.mjs --fix    — прибрати точні повтори
                                         всередині одного знака

   Помилки (код виходу 1):
     • повтор властивості в одному знаку (після нормалізації)
     • ключі, що відрізняються лише регістром
     • неправильні типи полів
   Попередження (лише звіт):
     • однакова властивість у кількох знаків
     • властивість, що повністю міститься в іншій того ж знака
     • текст без українського перекладу в sings.uk.json
   Нормалізація збігається з normProp() у script.js.
   ============================================================ */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILE = join(root, 'sings.json');
const FIELDS = ['номер', 'число', 'произношение', 'транскрипция'];
const fix = process.argv.includes('--fix');

const normProp = p => String(p || '')
  .toLowerCase()
  .replace(/ё/g, 'е')
  .replace(/\s+/g, ' ')
  .replace(/[\s.,;:!]+$/, '')
  .trim();

let data;
try {
  data = JSON.parse(readFileSync(FILE, 'utf8'));
} catch (e) {
  console.error(`✖ sings.json не читається: ${e.message}`);
  process.exit(1);
}
try {
  JSON.parse(readFileSync(join(root, 'kolyadaDar.json'), 'utf8'));
} catch (e) {
  console.error(`✖ kolyadaDar.json не читається: ${e.message}`);
  process.exit(1);
}

const errors = [];
const warnings = [];
const where = new Map();
let fixed = 0;
let items = 0;
let props = 0;

for (const [cat, symbols] of Object.entries(data)) {
  const lower = new Map();
  for (const [sym, item] of Object.entries(symbols)) {
    items++;
    const id = `${cat}/${sym}`;
    const l = sym.toLowerCase();
    if (lower.has(l)) errors.push(`${id}: ключ збігається з «${lower.get(l)}» без урахування регістру`);
    lower.set(l, sym);

    FIELDS.forEach(f => {
      if (item[f] !== undefined && typeof item[f] !== 'string') errors.push(`${id}: поле «${f}» має бути рядком`);
    });
    if (!Array.isArray(item.свойства)) {
      errors.push(`${id}: «свойства» має бути масивом`);
      continue;
    }

    const seen = new Map();
    const kept = [];
    item.свойства.forEach(p => {
      const key = normProp(p);
      if (!key) {
        if (fix) { fixed++; return; }
        errors.push(`${id}: порожня властивість`);
        return;
      }
      if (seen.has(key)) {
        if (fix) { fixed++; return; }
        errors.push(`${id}: повтор властивості «${String(p).slice(0, 70)}»`);
        return;
      }
      seen.set(key, p);
      kept.push(p);
      props++;
      if (!where.has(key)) where.set(key, []);
      where.get(key).push(id);
    });
    if (fix) item.свойства = kept;

    const keys = [...seen.keys()];
    keys.forEach(a => {
      if (a.length < 20) return;
      const outer = keys.find(b => b !== a && b.includes(a));
      if (outer) warnings.push(`${id}: «${a.slice(0, 60)}» вже міститься в іншій властивості`);
    });
  }
}

// Переклад: кожен російський текст бази має бути в sings.uk.json
// (крім давніх молитов «Слава …» і текстів, однакових обома мовами)
const normTr = s => String(s).replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
let ukMap = new Set();
try {
  ukMap = new Set(Object.keys(JSON.parse(readFileSync(join(root, 'sings.uk.json'), 'utf8'))).map(normTr));
  const ruMap = new Set(Object.keys(JSON.parse(readFileSync(join(root, 'kolyadaDar.ru.json'), 'utf8'))).map(normTr));
  // Описи чертогів: кожен український текст має бути в kolyadaDar.ru.json
  const kolyada = JSON.parse(readFileSync(join(root, 'kolyadaDar.json'), 'utf8'));
  for (const c of kolyada.chertogi) {
    for (const text of [c.description, ...Object.values(c.sections || {})]) {
      if (!ruMap.has(normTr(text))) warnings.push(`чертог ${c.name}: немає російського перекладу «${text.slice(0, 50)}»`);
    }
  }
} catch (e) {
  errors.push(`файли перекладу не читаються: ${e.message}`);
}
const RU_ONLY = /[ыэё]|\b(и|не|что|это|его|она|они)\b/i;
let untranslated = 0;
for (const [cat, symbols] of Object.entries(data)) {
  for (const [sym, item] of Object.entries(symbols)) {
    // назви букв (произношение) — старослов'янські, їх не перекладаємо
    const fields = cat === 'letters' ? FIELDS.filter(f => f !== 'произношение') : FIELDS;
    const texts = [...(item.свойства || []), ...fields.map(f => item[f]).filter(v => typeof v === 'string')];
    if (cat === 'energies') texts.push(sym);
    texts.forEach(text => {
      if (!text || ukMap.has(normTr(text)) || /^Слава /.test(text) || !RU_ONLY.test(text.replace(/\[[^\]]*\]/g, ''))) return;
      untranslated++;
      if (untranslated <= 10) warnings.push(`${cat}/${sym}: немає перекладу «${text.slice(0, 50)}»`);
    });
  }
}
if (untranslated > 10) warnings.push(`… ще без перекладу: ${untranslated - 10}`);

for (const [key, ids] of where) {
  if (ids.length > 1) warnings.push(`однакова властивість у ${ids.length} знаків (${ids.slice(0, 5).join(', ')}${ids.length > 5 ? '…' : ''}): «${key.slice(0, 60)}»`);
}

if (fix && fixed) {
  writeFileSync(FILE, JSON.stringify(data, null, 2) + '\n');
  console.log(`✔ Прибрано повторів: ${fixed}`);
}

console.log(`Знаків: ${items}, властивостей: ${props}`);
warnings.forEach(w => console.log(`⚠ ${w}`));
errors.forEach(e => console.error(`✖ ${e}`));
console.log(`Помилок: ${errors.length}, попереджень: ${warnings.length}`);
process.exit(errors.length ? 1 : 0);
