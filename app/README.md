# «Книга знаков» для Android (APK)

Приложение собирается из тех же страниц, что и сайт: папка `app/` — обёртка [Capacitor](https://capacitorjs.com)
плюс нативный виджет часов. Менять страницы нужно как обычно, в корне репозитория; APK соберётся сам.

## Скачать

https://github.com/meweryk/az-book-ved/releases/latest/download/znaki.apk — устанавливайте поверх прежней версии.

## Что нативное

| Что | Где |
|---|---|
| Виджет «Часы Круголѣта» | `android/app/src/main/java/io/github/meweryk/znaki/clock/` |
| Расчёт времени виджета (тот же, что `toSlavic` в `kolyadaDar.js`) | `clock/KrugoletTime.java`, проверка: `node app/tools/check-widget-time.mjs` |
| Рисунок часов (кольца и цвета как в `clock.js` / `vedic.css`) | `clock/ClockRenderer.java` |
| Сохранение экспорта в «Загрузки/Книга знаков» + «Поделиться», закрепление виджета, настройки часов | `bridge/ZnakiPlugin.java` (JS: `app-native.js` в корне) |
| Будильник: колокольчик виджета открывает панель под часами (`clock.js`), `setAlarm` передаёт время в системные «Часы» (`AlarmClock.ACTION_SET_ALARM`) | `bridge/ZnakiPlugin.java`, `MainActivity.java` |
| Обновление внутри приложения (только хосты GitHub, сверка подписи перед установкой) | `update/ZnUpdatePlugin.java` |

Виджет перерисовывается в начале каждой части часа (37,5 с) будильником без пробуждения телефона:
при выключенном экране батарея не тратится. Названия месяцев, дней и часов берутся из `kolyadaDar.json`
внутри APK; пояс и начало суток приложение передаёт виджету из настроек календаря.

## Обновления и подпись

* Каждое слияние в `main` → GitHub Actions (`.github/workflows/android.yml`) собирает APK и создаёт релиз.
* Номер версии — `APP_VERSION` из `version.js`, номер сборки — номер запуска Actions (всегда растёт).
* Подпись — секреты репозитория `ZN_KEYSTORE_BASE64` (файл ключа в base64) и `ZN_KEYSTORE_PASSWORD`;
  псевдоним ключа `znaki`. Без них APK подписывается временным ключом и не встанет поверх версии из релиза.
  **Ключ не терять**: с другим ключом придётся удалить приложение (сначала сделайте резервную копию данных).

## Сборка вручную

Нужны Node 22, JDK 21 и Android SDK:

```
cd app
npm ci
npm run apk      # отладочный APK: android/app/build/outputs/apk/debug/
```
