/* ============================================================
   i18n.js — мови інтерфейсу: русский (за замовчуванням) і українська.
   • t('ключ', {змінні}) — текст поточною мовою
   • data-i18n="ключ"             → textContent
   • data-i18n-html="ключ"        → innerHTML
   • data-i18n-placeholder="ключ" → placeholder
   • data-i18n-title="ключ"       → title і aria-label
   • setLang('ru' | 'uk') — перемикає мову, зберігає вибір
     і надсилає подію 'langchange' для перемальовування.
   ============================================================ */
(function () {
  'use strict';

  const DICT = {
    ru: {
      'app.title': 'Каталог знаков',
      'app.name': 'Книга знаков',
      'lang.switch': 'Язык интерфейса',
      'menu': 'Меню',
      'nav.home': 'Главная',
      'nav.analyze': 'Разбор слова',
      'nav.search': 'Поиск по символу',
      'nav.kolyada': 'Круголѣтъ Числобога',
      'nav.other': 'Другие работы',
      'nav.planets': 'Частоты планет',
      'nav.torsion': 'Торсионный контраст текста',
      'nav.triads': 'Частоты трезвучий',
      'nav.generator': 'Двухканальный генератор частот',
      'nav.atlas': 'Атлас акупунктуры',

      'cat.energies': 'Энергии',
      'cat.letters': 'Буквы',
      'cat.izvody': 'Изводы',
      'cat.sanskrit': 'Санскрит',
      'cat.numbers': 'Числа',
      'cat.runes': 'Руны',

      'home.exportCsv': 'Экспорт в CSV',
      'home.importCsv': 'Импорт CSV',
      'home.symbols': 'Символы:',
      'home.noSymbols': 'В категории нет символов.',
      'field.symbol': 'Символ',
      'field.number': 'Порядковый номер',
      'field.value': 'Число',
      'field.pron': 'Произношение',
      'field.trans': 'Транскрипция',
      'field.addProp': 'Добавить свойство',
      'field.props': 'Свойства:',
      'field.numberTitle': 'Номер: {n}',
      'btn.save': 'Сохранить',
      'btn.delete': 'Удалить',
      'csv.header': ['Категория', 'Символ', 'Номер', 'Число', 'Произношение', 'Транскрипция', 'Свойства'],
      'csv.exported': 'Экспорт завершён',
      'csv.imported': 'CSV успешно импортирован',
      'db.updated': 'База данных обновлена',

      'analyze.title': 'Разбор слова',
      'analyze.keyboard': 'Клавиатура',
      'analyze.placeholder': 'Введите слово',
      'analyze.go': 'Ведать',
      'analyze.byLetters': 'По буквам',
      'analyze.byNumbers': 'По числам',
      'analyze.noNumbers': 'Нет данных о числах для букв в этом слове',
      'analyze.word': 'Разбор слова: {w}',
      'analyze.composition': 'Состав: {c}',
      'analyze.calc': 'Вычисление:',
      'analyze.reduce': 'Сведение к простому числу:',
      'analyze.final': 'Итоговое число:',
      'analyze.noData': 'нет данных',
      'analyze.notFound': 'не найдено',
      'kb.empty': 'В базе нет символов',
      'kb.space': 'Пробел',
      'kb.clear': 'Очистить',

      'search.title': 'Поиск по символу',
      'search.placeholder': 'Введите символ или свойство',
      'search.find': 'Найти',
      'search.clear': 'Очистить',
      'search.noProps': 'нет свойств',
      'search.none': 'В базе нет совпадений',

      'kolyada.loadError': 'Ошибка загрузки календаря «Круголѣтъ Числобога»',
      'kolyada.subtitle': 'Составлено по мифам, легендам и сведениям из сети интернет',
      'kolyada.settings': '⚙️ НАСТРОЙКИ',
      'kolyada.cycleStart': '🕖 НАЧАЛО СУТОК (вечер накануне)',
      'kolyada.utc': '🌍 ЧАСОВОЙ ПОЯС (без летнего времени)',
      'kolyada.krug': 'ЛѢТО В КРУГЕ ЖИЗНИ',
      'kolyada.krugText': '{n} из 144 · {c}-й круг лет из 9, лѣто {l} из 16',
      'kolyada.zone': 'Пояс',
      'footer.author': '© 2026 Павел',
      'kolyada.yearNames': '🏷️ НАЗВАНИЯ ЛЕТ (16-летний цикл)',
      'kolyada.v.hinevych': 'Версия Хиневича',
      'kolyada.v.alternative': 'Альтернативная',
      'kolyada.v.vedic': 'Ведическая (Чертоги)',
      'kolyada.v.daariy': 'Даарийская',
      'kolyada.save': '💾 СОХРАНИТЬ',
      'kolyada.close': '❌ ЗАКРЫТЬ',
      'kolyada.ph.year': 'Год',
      'kolyada.ph.month': 'Мес',
      'kolyada.ph.day': 'День',
      'kolyada.ph.hour': 'Час',
      'kolyada.ph.minute': 'Мин',
      'kolyada.hour': 'ЧАС',
      'kolyada.part': 'ЧАСТЬ',
      'kolyada.sig': 'СИГ',
      'kolyada.year': 'ЛѢТО',
      'kolyada.month': 'МѢСЯЦЪ',
      'kolyada.day': 'ДЕНЬ',
      'kolyada.weekday': 'ДЕНЬ НЕДЕЛИ',
      'kolyada.dayStart': '✦ НАЧАЛО СУТОК В {t} ✦',
      'kolyada.element': 'СТИХИЯ',
      'kolyada.gregorian': 'ГРИГОРИАНСКОЕ ВРЕМЯ (МЕСТНОЕ)',
      'kolyada.deviceTime': '✓ Время устройства',
      'kolyada.converter': '📅 ПЕРЕВОД ДАТЫ В СЛАВЯНСКУЮ',
      'kolyada.convert': '🔄 ПЕРЕСЧИТАТЬ',
      'kolyada.current': '📅 ТЕКУЩАЯ',
      'kolyada.badDate': '❌ Неверная дата!',
      'kolyada.style.greg': 'Новый стиль (григорианский)',
      'kolyada.style.jul': 'Старый стиль (юлианский)',
      'kolyada.style.gregShort': 'н. ст.',
      'kolyada.style.julShort': 'ст. ст.',
      'kolyada.chertog': 'ЧЕРТОГ',
      'kolyada.patron': 'покровитель',
      'kolyada.tree': 'Священное дерево',
      'kolyada.period': 'Период',
      'kolyada.hall': 'ЗАЛ',
      'kolyada.months': ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],

      'ui.ok': 'OK',
      'ui.cancel': 'Отмена',
      'data.title': 'Данные: CSV и резервная копия',
      'off.updateBtn': 'Обновить',
      'backup.save': 'Резервная копия',
      'backup.restore': 'Восстановить',
      'backup.saved': 'Резервная копия сохранена',
      'backup.bad': 'Это не файл резервной копии «Книги знаков».',
      'backup.ask': 'Восстановить данные из копии от {when}?\n\nТекущая база знаков и настройки в этом браузере будут заменены данными из файла.',
      'backup.full': 'Не удалось восстановить: хранилище браузера переполнено. Данные оставлены как были.',
      'symbol.deleteAsk': 'Удалить знак «{s}» из базы?',
      'symbol.deleteBtn': 'Удалить',
      'off.chip': 'Готовность к работе без интернета',
      'off.ready': 'Офлайн',
      'off.readyTitle': 'Всё сохранено на устройстве: приложение работает без интернета',
      'off.checking': 'Офлайн…',
      'off.checkingTitle': 'Проверяю, что сохранено на устройстве',
      'off.noNet': 'Нет сети',
      'off.noNetPartial': 'Нет подключения. На устройстве {c} из {t} файлов, часть разделов может не открыться.',
      'off.noNetAll': 'Нет подключения. Всё сохранено на устройстве, приложение работает.',
      'off.partialTitle': 'Не всё сохранено для работы без интернета. Нажмите, чтобы скачать',
      'off.downloading': 'Скачиваю для офлайна…',
      'off.downloadFailed': 'Скачано {d} из {m} файлов. {f} не удалось загрузить.',
      'off.askDownload': 'Для работы без интернета не хватает {n} файлов.\n\nСкачать сейчас?',
      'off.allSaved': 'Всё сохранено на устройстве ({n} файлов).\nПриложение работает без интернета.\n\nВаши изменения в базе знаков хранятся только в этом браузере.',
      'off.updateTo': 'Доступна новая версия: {next} (у вас {cur}). Обновить сейчас?',
      'off.update': 'Доступна новая версия приложения. Обновить сейчас?',
      'off.install': 'Установить приложение',
      'off.iosInstall': 'Чтобы установить «Книгу знаков» на iPhone или iPad:\n1. Нажмите «Поделиться» внизу Safari.\n2. Выберите «На экран Домой».'
    },

    uk: {
      'app.title': 'Каталог знаків',
      'app.name': 'Книга знаків',
      'lang.switch': 'Мова інтерфейсу',
      'menu': 'Меню',
      'nav.home': 'Головна',
      'nav.analyze': 'Розбір слова',
      'nav.search': 'Пошук за символом',
      'nav.kolyada': 'Круголѣтъ Числобога',
      'nav.other': 'Інші роботи',
      'nav.planets': 'Частоти планет',
      'nav.torsion': 'Торсійний контраст тексту',
      'nav.triads': 'Частоти тризвуків',
      'nav.generator': 'Двоканальний генератор частот',
      'nav.atlas': 'Атлас акупунктури',

      'cat.energies': 'Енергії',
      'cat.letters': 'Літери',
      'cat.izvody': 'Ізводи',
      'cat.sanskrit': 'Санскрит',
      'cat.numbers': 'Числа',
      'cat.runes': 'Руни',

      'home.exportCsv': 'Експорт у CSV',
      'home.importCsv': 'Імпорт CSV',
      'home.symbols': 'Символи:',
      'home.noSymbols': 'Немає символів у категорії.',
      'field.symbol': 'Символ',
      'field.number': 'Порядковий номер',
      'field.value': 'Число',
      'field.pron': 'Вимова',
      'field.trans': 'Транскрипція',
      'field.addProp': 'Додати властивість',
      'field.props': 'Властивості:',
      'field.numberTitle': 'Номер: {n}',
      'btn.save': 'Зберегти',
      'btn.delete': 'Видалити',
      'csv.header': ['Категорія', 'Символ', 'Номер', 'Число', 'Вимова', 'Транскрипція', 'Властивості'],
      'csv.exported': 'Експорт завершено',
      'csv.imported': 'CSV імпортовано успішно',
      'db.updated': 'Базу даних оновлено',

      'analyze.title': 'Розбір слова',
      'analyze.keyboard': 'Клавіатура',
      'analyze.placeholder': 'Введіть слово',
      'analyze.go': 'Відати',
      'analyze.byLetters': 'За літерами',
      'analyze.byNumbers': 'За числами',
      'analyze.noNumbers': 'Немає даних про числа для літер у цьому слові',
      'analyze.word': 'Розбір слова: {w}',
      'analyze.composition': 'Склад: {c}',
      'analyze.calc': 'Обчислення:',
      'analyze.reduce': 'Зведення до простого числа:',
      'analyze.final': 'Підсумкове число:',
      'analyze.noData': 'немає даних',
      'analyze.notFound': 'не знайдено',
      'kb.empty': 'Немає символів у базі',
      'kb.space': 'Пробіл',
      'kb.clear': 'Очистити',

      'search.title': 'Пошук за символом',
      'search.placeholder': 'Введіть символ або властивість',
      'search.find': 'Знайти',
      'search.clear': 'Очистити',
      'search.noProps': 'немає властивостей',
      'search.none': 'У базі немає відповідностей',

      'kolyada.loadError': 'Помилка завантаження календаря «Круголѣтъ Числобога»',
      'kolyada.subtitle': 'Складено за міфами, легендами та відомостями з мережі інтернет',
      'kolyada.settings': '⚙️ НАЛАШТУВАННЯ',
      'kolyada.cycleStart': '🕖 ПОЧАТОК ДОБИ (напередодні ввечері)',
      'kolyada.utc': '🌍 ЧАСОВИЙ ПОЯС (без літнього часу)',
      'kolyada.krug': 'ЛѢТО В КОЛІ ЖИТТЯ',
      'kolyada.krugText': '{n} із 144 · {c}-е коло літ із 9, лѣто {l} із 16',
      'footer.author': '© 2026 Павло',
      'kolyada.zone': 'Пояс',
      'kolyada.yearNames': '🏷️ НАЗВИ РОКІВ (16-річний цикл)',
      'kolyada.v.hinevych': 'Версія Хіневича',
      'kolyada.v.alternative': 'Альтернативна',
      'kolyada.v.vedic': 'Ведична (Чертоги)',
      'kolyada.v.daariy': 'Даарійська',
      'kolyada.save': '💾 ЗБЕРЕГТИ',
      'kolyada.close': '❌ ЗАКРИТИ',
      'kolyada.ph.year': 'Рік',
      'kolyada.ph.month': 'Міс',
      'kolyada.ph.day': 'День',
      'kolyada.ph.hour': 'Год',
      'kolyada.ph.minute': 'Хв',
      'kolyada.hour': 'ГОДИНА',
      'kolyada.part': 'ЧАСТИНА',
      'kolyada.sig': 'СИГ',
      'kolyada.year': 'ЛѢТО',
      'kolyada.month': 'МѢСЯЦЬ',
      'kolyada.day': 'ДЕНЬ',
      'kolyada.weekday': 'ДЕНЬ НЕДІЛІ',
      'kolyada.dayStart': '✦ ПОЧАТОК ДОБИ О {t} ✦',
      'kolyada.element': 'СТИХІЯ',
      'kolyada.gregorian': 'ГРИГОРІАНСЬКИЙ ЧАС (МІСЦЕВИЙ)',
      'kolyada.deviceTime': '✓ Час пристрою',
      'kolyada.converter': '📅 ПЕРЕКЛАД ДАТИ В СЛОВ\'ЯНСЬКУ',
      'kolyada.convert': '🔄 ПЕРЕРАХ.',
      'kolyada.current': '📅 ПОТОЧНИЙ',
      'kolyada.badDate': '❌ Невірна дата!',
      'kolyada.style.greg': 'Новий стиль (григоріанський)',
      'kolyada.style.jul': 'Старий стиль (юліанський)',
      'kolyada.style.gregShort': 'н. ст.',
      'kolyada.style.julShort': 'ст. ст.',
      'kolyada.chertog': 'ЧЕРТОГ',
      'kolyada.patron': 'покровитель',
      'kolyada.tree': 'Священне дерево',
      'kolyada.period': 'Період',
      'kolyada.hall': 'ЗАЛ',
      'kolyada.months': ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'],

      'ui.ok': 'OK',
      'ui.cancel': 'Скасувати',
      'data.title': 'Дані: CSV і резервна копія',
      'off.updateBtn': 'Оновити',
      'backup.save': 'Резервна копія',
      'backup.restore': 'Відновити',
      'backup.saved': 'Резервну копію збережено',
      'backup.bad': 'Це не файл резервної копії «Книги знаків».',
      'backup.ask': 'Відновити дані з копії від {when}?\n\nПоточна база знаків і налаштування в цьому браузері будуть замінені даними з файлу.',
      'backup.full': 'Не вдалося відновити: сховище браузера переповнене. Дані залишено як були.',
      'symbol.deleteAsk': 'Видалити знак «{s}» з бази?',
      'symbol.deleteBtn': 'Видалити',
      'off.chip': 'Готовність до роботи без інтернету',
      'off.ready': 'Офлайн',
      'off.readyTitle': 'Усе збережено на пристрої: застосунок працює без інтернету',
      'off.checking': 'Офлайн…',
      'off.checkingTitle': 'Перевіряю, що збережено на пристрої',
      'off.noNet': 'Немає мережі',
      'off.noNetPartial': 'Немає підключення. На пристрої {c} з {t} файлів, частина розділів може не відкритися.',
      'off.noNetAll': 'Немає підключення. Усе збережено на пристрої, застосунок працює.',
      'off.partialTitle': 'Не все збережено для роботи без інтернету. Натисніть, щоб завантажити',
      'off.downloading': 'Завантажую для офлайну…',
      'off.downloadFailed': 'Завантажено {d} з {m} файлів. {f} не вдалося завантажити.',
      'off.askDownload': 'Для роботи без інтернету бракує {n} файлів.\n\nЗавантажити зараз?',
      'off.allSaved': 'Усе збережено на пристрої ({n} файлів).\nЗастосунок працює без інтернету.\n\nВаші зміни в базі знаків зберігаються лише в цьому браузері.',
      'off.updateTo': 'Доступна нова версія: {next} (у вас {cur}). Оновити зараз?',
      'off.update': 'Доступна нова версія застосунку. Оновити зараз?',
      'off.install': 'Встановити застосунок',
      'off.iosInstall': 'Щоб встановити «Книгу знаків» на iPhone або iPad:\n1. Натисніть «Поділитися» внизу Safari.\n2. Оберіть «На екран Додому».'
    }
  };

  const LANGS = ['ru', 'uk'];
  const DEFAULT_LANG = 'ru';
  const LOCALES = { ru: 'ru-RU', uk: 'uk-UA' };
  const STORAGE_KEY = 'az-book-ved_lang';

  function readLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* приватний режим */ }
    return DEFAULT_LANG;
  }

  let lang = readLang();

  function t(key, vars) {
    let s = (DICT[lang] && DICT[lang][key]);
    if (s === undefined) s = DICT[DEFAULT_LANG][key];
    if (s === undefined) return key;
    if (typeof s === 'string' && vars) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
    }
    return s;
  }

  function apply(root) {
    root = root || document;
    root.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
    root.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
    root.querySelectorAll('[data-i18n-month]').forEach(el => { el.textContent = t('kolyada.months')[+el.dataset.i18nMonth]; });
    root.querySelectorAll('[data-i18n-title]').forEach(el => {
      el.title = t(el.dataset.i18nTitle);
      el.setAttribute('aria-label', el.title);
    });
    if (root === document) {
      document.documentElement.lang = lang;
      document.title = t('app.title');
      document.querySelectorAll('[data-lang]').forEach(btn => {
        const on = btn.dataset.lang === lang;
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
  }

  function setLang(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* ignore */ }
    apply(document);
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  window.i18n = {
    t,
    apply,
    setLang,
    get lang() { return lang; },
    get locale() { return LOCALES[lang]; },
    langs: LANGS
  };
  window.t = t;

  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-lang]');
    if (btn) setLang(btn.dataset.lang);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => apply(document));
  } else {
    apply(document);
  }
})();
