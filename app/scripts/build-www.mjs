// Собирает папку app/www для Android-приложения из файлов сайта (корень репозитория).
// Все библиотеки и шрифты сайта уже лежат локально в vendor/, поэтому APK работает полностью офлайн.
// Офлайн-кеш браузера (service-worker.js) в приложении не нужен: файлы и так внутри APK.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import './gen-widget-hands.mjs';  // ресурсы плавной стрелки виджета

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = path.resolve(APP, '..');
const WWW = path.join(APP, 'www');

const ROOT_FILES = fs.readdirSync(ROOT).filter(f =>
  /\.(html|js|css|png|webp|json)$/.test(f) && f !== 'service-worker.js' || f === 'LICENSE');
const ROOT_DIRS = ['vendor'];

function copy(src, dst) {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
function copyDir(src, dst) {
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else copy(s, d);
  }
}

fs.rmSync(WWW, { recursive: true, force: true });
fs.mkdirSync(WWW, { recursive: true });
for (const f of ROOT_FILES) copy(path.join(ROOT, f), path.join(WWW, f));
for (const d of ROOT_DIRS) copyDir(path.join(ROOT, d), path.join(WWW, d));

// Проверка: страницы не должны тянуть что-то из интернета
const leftovers = [];
for (const f of fs.readdirSync(WWW).filter(n => n.endsWith('.html'))) {
  const s = fs.readFileSync(path.join(WWW, f), 'utf8');
  const ext = s.match(/<(?:script|link)[^>]+(?:src|href)=["']https?:\/\/[^"']*/g);
  if (ext) leftovers.push(f + ': ' + ext.join(', '));
}
if (leftovers.length) {
  console.error('Страницы подключают файлы из интернета (APK не будет работать офлайн):\n' + leftovers.join('\n'));
  process.exit(1);
}
console.log(`www готов: ${ROOT_FILES.length} файлов + ${ROOT_DIRS.join(', ')} (${path.relative(ROOT, WWW)})`);
