// Сверяет расчёт времени виджета (Java, KrugoletTime) с часами сайта (toSlavic в kolyadaDar.js).
// Запуск: node app/tools/check-widget-time.mjs (нужны node и JDK).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SRC = path.join(ROOT, 'app/android/app/src/main/java/io/github/meweryk/znaki/clock/KrugoletTime.java');

// Сайт: kolyadaDar.js в песочнице с минимальным window
const store = {};
const ctx = {
  console: { log() {}, warn() {}, error: console.error },
  localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  document: { getElementById: () => null, addEventListener() {} },
  t: k => k, Date, Math, JSON, String, Number, parseInt, parseFloat, isNaN, Promise, setInterval() {}, clearInterval() {},
};
ctx.window = ctx;
ctx.window.kolyadaData = JSON.parse(fs.readFileSync(path.join(ROOT, 'kolyadaDar.json'), 'utf8'));
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'kolyadaDar.js'), 'utf8'), ctx);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kt-'));
execFileSync('javac', ['-d', tmp, SRC, path.join(HERE, 'KrugoletCheck.java')], { stdio: 'inherit' });

const cases = [[2, 19 * 60 + 30], [2, 19 * 60], [3, 18 * 60], [-5, 0], [5.5, 20 * 60 + 15]];
let rnd = 12345;
const rand = () => (rnd = (rnd * 1103515245 + 12345) % 2147483648) / 2147483648;
const moments = [Date.UTC(2012, 8, 22, 17, 30), Date.UTC(2012, 8, 22, 17, 29, 59), Date.UTC(2026, 11, 14, 20, 0)];
const from = Date.UTC(1950, 0, 1), to = Date.UTC(2150, 0, 1);
for (let i = 0; i < 600; i++) moments.push(Math.floor(from + rand() * (to - from)));
// Границы суток и частей около начала дня
for (let i = 0; i < 100; i++) moments.push(Date.UTC(2026, 0, 1) + i * 86400000 * 3.7 + Math.floor(rand() * 4) * 37500);

await ctx.window.kolyadaCore.ready();
let bad = 0, total = 0;
for (const [off, start] of cases) {
  ctx.localStorage.setItem('koleda_settings', JSON.stringify({ year: 2012, month: 9, day: 22, hour: Math.floor(start / 60), minute: start % 60, utcOffset: off, version: 'daariy', startSlavicYear: 7521 }));
  vm.runInContext('cycleStart = null; loadSettings();', ctx);
  const out = execFileSync('java', ['-cp', tmp, 'KrugoletCheck', String(off), String(start), ...moments.map(String)], { encoding: 'utf8' }).trim().split('\n');
  moments.forEach((ms, i) => {
    const s = ctx.window.kolyadaCore.toSlavic(new Date(ms));
    const js = [s.year, s.monthIdx, s.day, s.weekdayIdx, s.hour, s.part, s.monthDays, s.krugLeto].join(' ');
    total++;
    if (js !== out[i]) { bad++; if (bad < 10) console.error(`UTC${off} ${new Date(ms).toISOString()}: сайт ${js} ≠ виджет ${out[i]}`); }
  });
}
fs.rmSync(tmp, { recursive: true, force: true });
if (bad) { console.error(`Расхождений: ${bad} из ${total}`); process.exit(1); }
console.log(`Время виджета совпадает с часами сайта: ${total} проверок`);
