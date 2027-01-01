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
      'nav.apk': 'APK приложение',
      'nav.apkLink': 'Скачать для Android (znaki.apk)',
      'nav.app': 'Приложение',
      'nav.widget': 'Виджет часов на экран',
      'nav.update': 'Проверить обновления',
      'nav.web': 'Веб-версия',
      'nav.webLink': 'Открыть сайт в браузере',
      'app.widgetHow': 'Чтобы поставить часы на экран: нажмите и подержите пустое место на главном экране → «Виджеты» → «Книга знаков» → «Часы Круголѣта».',
      'app.widgetAsked': 'Подтвердите в окне Android — часы появятся на главном экране.',
      'app.saved': 'Сохранено: {where}',
      'app.saveFailed': 'Не удалось сохранить файл: {e}',
      'upd.checking': 'Проверяю…',
      'upd.latest': 'У вас последняя версия: {name} (сборка {code}).',
      'upd.available': 'Доступна новая версия {name} (сборка {code}){mb}.\nУ вас {cur} (сборка {curCode}).\n\nСкачать новую версию? Ссылка откроется в браузере, ваши данные сохранятся.',
      'upd.install': 'Скачать',
      'upd.browser': 'Когда файл znaki.apk скачается, откройте его из уведомления или «Загрузок» и нажмите «Обновить».',
      'upd.fail': 'Не удалось проверить обновления. Нужен интернет.',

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
      'nav.about': 'О приложении',
      'about.version': 'Версия',
      'about.html': "<h4>О приложении</h4><p><b>«Книга знаков»</b> — справочник знаков: старославянские буквы (буквицы), изводы, санскрит, числа, руны и энергии (боги). Можно разобрать слово по буквам и по числам, найти знак по свойству и открыть календарь «Круголѣтъ Числобога» с часами, конвертером дат и описаниями лет Круга Жизни. Приложение работает без интернета и устанавливается на телефон; интерфейс на русском и украинском.</p><h5>Как устроено время</h5><ul><li><b>Лѣто</b> — 9 месяцев, 365 дней; каждое 16-е лѣто священное — 369 дней. 16 лѣт составляют круг, 9 кругов (144 лѣта) — Круг Жизни.</li><li><b>Месяц</b> — 41 день (нечётные) или 40 (чётные); в священное лѣто все по 41.</li><li><b>Седмица</b> — 9 дней, от Понедельника до Недели.</li><li><b>Сутки</b> — 16 часов, начинаются вечером (около 19:00). <b>Час</b> — 144 части (полтора наших часа), <b>часть</b> ≈ 37,5 секунды.</li><li>Дальше по преданию: часть — 1296 долей, доля — 72 мгновения, мгновение — 760 мигов, миг — 160 сигов, сиг — 14 000 сантигов.</li></ul><h5>Что на часах</h5><p>От края к центру: числа месяца, 9 месяцев, 9 дней седмицы, циферблат 144 частей и 16 часов. Золотая стрелка — часть часа, красная — ход внутри части. В центре — название часа, «час.части» и наше время.</p><p>Числа месяца: красное — Неделя (день отдыха), светлые — Третейникъ и Седмица (малый отдых), зелёные — прошедшие дни, голубое — сегодня. Нажмите на красное или светлое число, чтобы увидеть день и дату.</p><h5>Книги и источники</h5><ul><li>Славомир и Миролада Гулеватые. «Молварь. Славянские молитвы, славы и заговоры». Школа Жрецов «Яровей» — славы богам и описания энергий.</li><li>Ефимцева Л. В., Ошуркова Т. Ф. «Родовой Букварь Древнесловенской Буквицы»: Раритеты, 268 с. — образы буквиц; значения сверены с таблицами youryoga.org.</li><li>«Даарийский Круголет Числобога. Сущность годов» — названия 144 лет Круга Жизни, описания пересказаны кратко.</li><li>Чертоги, залы и часы календаря «Коляды Даръ» — по открытым источникам.</li></ul><p class=\"about-note\">Выдержки из книг принадлежат их авторам и приведены в справочных целях.</p><h5>Лицензия</h5><p>© 2026 Павел (meweryk). Все права защищены. Код, оформление, изображения и переводы принадлежат автору; просматривать код и пользоваться приложением можно, копирование и использование частей — только с письменного разрешения автора.</p><p>Сторонние компоненты: Bootstrap 5.3.2 и Bootstrap Icons 1.11.3 — MIT; шрифты Ponomar, PT Serif, Noto Sans Runic, Noto Serif Devanagari — SIL Open Font License 1.1.</p><p><a href=\"https://github.com/meweryk/az-book-ved\" target=\"_blank\" rel=\"noopener\">github.com/meweryk/az-book-ved</a></p>",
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
      'clock.today': 'сегодня',
      'alarm.title': 'Будильник по часам Круголѣта',
      'alarm.slavic': 'Славянское время: час . части (как в центре часов)',
      'alarm.ours': 'Наше время',
      'alarm.hour': 'Час',
      'alarm.hourShort': 'час',
      'alarm.part': 'Пройдено частей часа (0–143)',
      'alarm.partHint': '1 час = 144 части ≈ 1,5 нашего часа; 1 часть = 37,5 секунды. 4.030 — 4-й час, прошло 30 частей.',
      'alarm.left': 'Через {left}',
      'alarm.how': 'Меняйте любую строку — другая пересчитается. Сутки начинаются вечером (по умолчанию 19:30 по UTC+2), поэтому 4-й час «Полничь» начинается в полночь.',
      'alarm.hm': '{h} ч {m} мин',
      'alarm.m': '{m} мин',
      'alarm.set': 'Поставить будильник',
      'alarm.label': '{h} час {name} · часть {p}',
      'alarm.done': 'Будильник поставлен на {time}',
      'alarm.fail': 'Не удалось поставить будильник: {e}',
      'clock.rest': 'день малого отдыха',
      'clock.restBig': 'день отдыха, без дел',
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
      'chertog.patron': 'Покровитель',
      'chertog.tree': 'Священное дерево',
      'chertog.nature': 'Нрав и дар',
      'chertog.men': 'Мужам',
      'chertog.women': 'Жёнам',
      'chertog.advice': 'Напутствие',
      'chertog.more': 'Раскрыть или свернуть описание',
      'chertog.place': 'Чертог {n} из 16',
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
      'nav.apk': 'APK застосунок',
      'nav.apkLink': 'Завантажити для Android (znaki.apk)',
      'nav.app': 'Застосунок',
      'nav.widget': 'Віджет годинника на екран',
      'nav.update': 'Перевірити оновлення',
      'nav.web': 'Веб-версія',
      'nav.webLink': 'Відкрити сайт у браузері',
      'app.widgetHow': 'Щоб поставити годинник на екран: натисніть і потримайте порожнє місце на головному екрані → «Віджети» → «Книга знаків» → «Годинник Круголѣта».',
      'app.widgetAsked': 'Підтвердьте у вікні Android — годинник з\'явиться на головному екрані.',
      'app.saved': 'Збережено: {where}',
      'app.saveFailed': 'Не вдалося зберегти файл: {e}',
      'upd.checking': 'Перевіряю…',
      'upd.latest': 'У вас остання версія: {name} (збірка {code}).',
      'upd.available': 'Доступна нова версія {name} (збірка {code}){mb}.\nУ вас {cur} (збірка {curCode}).\n\nЗавантажити нову версію? Посилання відкриється в браузері, ваші дані збережуться.',
      'upd.install': 'Завантажити',
      'upd.browser': 'Коли файл znaki.apk завантажиться, відкрийте його зі сповіщення або «Завантажень» і натисніть «Оновити».',
      'upd.fail': 'Не вдалося перевірити оновлення. Потрібен інтернет.',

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
      'nav.about': 'Про застосунок',
      'about.version': 'Версія',
      'about.html': "<h4>Про застосунок</h4><p><b>«Книга знаків»</b> — довідник знаків: старослов\'янські літери (буквиці), изводи, санскрит, числа, руни та енергії (боги). Можна розібрати слово за літерами й числами, знайти знак за властивістю та відкрити календар «Круголѣтъ Числобога» з годинником, конвертером дат і описами років Кола Життя. Застосунок працює без інтернету і встановлюється на телефон; інтерфейс російською та українською.</p><h5>Як влаштований час</h5><ul><li><b>Лѣто</b> — 9 місяців, 365 днів; кожне 16-те лѣто священне — 369 днів. 16 лѣт складають коло, 9 кіл (144 лѣта) — Коло Життя.</li><li><b>Місяць</b> — 41 день (непарні) або 40 (парні); у священне лѣто всі по 41.</li><li><b>Седмиця</b> — 9 днів, від Понедельника до Недели.</li><li><b>Доба</b> — 16 годин, починається ввечері (близько 19:00). <b>Година</b> — 144 частини (півтори наші години), <b>частина</b> ≈ 37,5 секунди.</li><li>Далі за переказом: частина — 1296 доль, доля — 72 миттєвості, миттєвість — 760 мигів, миг — 160 сигів, сиг — 14 000 сантигів.</li></ul><h5>Що на годиннику</h5><p>Від краю до центру: числа місяця, 9 місяців, 9 днів седмиці, циферблат 144 частин і 16 годин. Золота стрілка — частина години, червона — хід усередині частини. У центрі — назва години, «година.частини» і наш час.</p><p>Числа місяця: червоне — Неделя (день відпочинку), світлі — Третейникъ і Седмица (малий відпочинок), зелені — минулі дні, блакитне — сьогодні. Натисніть на червоне або світле число, щоб побачити день і дату.</p><h5>Книги та джерела</h5><ul><li>Славомир і Миролада Гулеваті. «Молварь. Славянские молитвы, славы и заговоры». Школа Жреців «Яровей» — слави богам і описи енергій.</li><li>Ефімцева Л. В., Ошуркова Т. Ф. «Родовой Букварь Древнесловенской Буквицы»: Раритеты, 268 с. — образи буквиць; значення звірені з таблицями youryoga.org.</li><li>«Даарийский Круголет Числобога. Сущность годов» — назви 144 років Кола Життя, описи переказані стисло.</li><li>Чертоги, зали й години календаря «Коляди Даръ» — за відкритими джерелами.</li></ul><p class=\"about-note\">Уривки з книг належать їхнім авторам і наведені з довідковою метою.</p><h5>Ліцензія</h5><p>© 2026 Павло (meweryk). Усі права захищені. Код, оформлення, зображення та переклади належать автору; переглядати код і користуватися застосунком можна, копіювання й використання частин — лише з письмового дозволу автора.</p><p>Сторонні компоненти: Bootstrap 5.3.2 і Bootstrap Icons 1.11.3 — MIT; шрифти Ponomar, PT Serif, Noto Sans Runic, Noto Serif Devanagari — SIL Open Font License 1.1.</p><p><a href=\"https://github.com/meweryk/az-book-ved\" target=\"_blank\" rel=\"noopener\">github.com/meweryk/az-book-ved</a></p>",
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
      'clock.today': 'сьогодні',
      'alarm.title': 'Будильник за годинником Круголѣта',
      'alarm.slavic': 'Слов\'янський час: година . частини (як у центрі годинника)',
      'alarm.ours': 'Наш час',
      'alarm.hour': 'Година',
      'alarm.hourShort': 'год.',
      'alarm.part': 'Минуло частин години (0–143)',
      'alarm.partHint': '1 година = 144 частини ≈ 1,5 нашої години; 1 частина = 37,5 секунди. 4.030 — 4-та година, минуло 30 частин.',
      'alarm.left': 'Через {left}',
      'alarm.how': 'Змінюйте будь-який рядок — інший перерахується. Доба починається ввечері (за замовчуванням 19:30 за UTC+2), тому 4-та година «Полничь» починається опівночі.',
      'alarm.hm': '{h} год {m} хв',
      'alarm.m': '{m} хв',
      'alarm.set': 'Поставити будильник',
      'alarm.label': '{h} година {name} · частина {p}',
      'alarm.done': 'Будильник поставлено на {time}',
      'alarm.fail': 'Не вдалося поставити будильник: {e}',
      'clock.rest': 'день малого відпочинку',
      'clock.restBig': 'день відпочинку, без справ',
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
      'chertog.patron': 'Покровитель',
      'chertog.tree': 'Священне дерево',
      'chertog.nature': 'Вдача і дар',
      'chertog.men': 'Чоловікам',
      'chertog.women': 'Жінкам',
      'chertog.advice': 'Настанова',
      'chertog.more': 'Розкрити або згорнути опис',
      'chertog.place': 'Чертог {n} з 16',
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
