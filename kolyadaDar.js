// kolyadaDar.js
// Слов'янський календар "Коляди Даръ" - Круголет Числобога

// Тексти календаря (українською) — мовою інтерфейсу, див. datatr.js
const T = text => (window.dataTr ? dataTr.tr(text) : text);

// Глобальні змінні
let KOLYADA_DATA = null;
let cycleStart = null;
let startSlavicYear = 7521;
let currentVersion = "daariy";
// Час рахується за фіксованим поясом UTC (як у Круголѣті), без переходу на літній час
let utcOffset = 2;

// Змінні для синхронізації часу
let exactLocalMs = null;
let syncDeviceMs = null;
let syncError = false;

// ========== ЄДИНЕ МІСЦЕ ДЛЯ НАЛАШТУВАНЬ ЗА ЗАМОВЧУВАННЯМ ==========
const DEFAULT_SETTINGS = {
    year: 2012,
    month: 9,      // вересень (1-12 для зберігання)
    day: 22,
    hour: 19,      // 1-а година (Паобѣдъ) починається о 19:30 за UTC+2
    minute: 30,
    utcOffset: 2,
    version: "daariy",
    startSlavicYear: 7521
};

// ========== ФУНКЦІЯ ОНОВЛЕННЯ ПОЛІВ ВВЕДЕННЯ ==========
function updateSettingsInputs() {
    const startYearEl = document.getElementById('kolyadaStartYear');
    const startMonthEl = document.getElementById('kolyadaStartMonth');
    const startDayEl = document.getElementById('kolyadaStartDay');
    const startHourEl = document.getElementById('kolyadaStartHour');
    const startMinuteEl = document.getElementById('kolyadaStartMinute');
    const versionSelect = document.getElementById('kolyadaVersionSelect');
    
    if (!cycleStart) return;
    
    if (startYearEl) startYearEl.value = cycleStart.getFullYear();
    if (startMonthEl) startMonthEl.value = cycleStart.getMonth() + 1;
    if (startDayEl) startDayEl.value = cycleStart.getDate();
    if (startHourEl) startHourEl.value = cycleStart.getHours();
    if (startMinuteEl) startMinuteEl.value = cycleStart.getMinutes();
    if (versionSelect) versionSelect.value = currentVersion;
    const offsetEl = document.getElementById('kolyadaUtcOffset');
    if (offsetEl) offsetEl.value = String(utcOffset);
}

// ========== ЗАВАНТАЖЕННЯ НАЛАШТУВАНЬ ==========
function loadSettings() {
    const saved = localStorage.getItem('koleda_settings');
    
    if (saved) {
        try {
            const s = JSON.parse(saved);
            // Старі налаштування (без поясу) рахували від 19:00 місцевого часу — переходимо на нові
            if (s.utcOffset === undefined) throw new Error('old settings');
            utcOffset = s.utcOffset;
            cycleStart = new Date(s.year, s.month - 1, s.day, s.hour, s.minute, 0);
            startSlavicYear = s.startSlavicYear || DEFAULT_SETTINGS.startSlavicYear;
            currentVersion = s.version || DEFAULT_SETTINGS.version;
        } catch (e) {
            applyDefaultSettings();
        }
    } else {
        applyDefaultSettings();
    }
    
    updateSettingsInputs();
}

// ========== ЗАСТОСУВАННЯ НАЛАШТУВАНЬ ЗА ЗАМОВЧУВАННЯМ ==========
function applyDefaultSettings() {
    cycleStart = new Date(
        DEFAULT_SETTINGS.year, 
        DEFAULT_SETTINGS.month - 1, 
        DEFAULT_SETTINGS.day, 
        DEFAULT_SETTINGS.hour, 
        DEFAULT_SETTINGS.minute, 
        0
    );
    startSlavicYear = DEFAULT_SETTINGS.startSlavicYear;
    currentVersion = DEFAULT_SETTINGS.version;
    utcOffset = DEFAULT_SETTINGS.utcOffset;
}

// ========== ЗБЕРЕЖЕННЯ НАЛАШТУВАНЬ ==========
function saveSettings() {
    // Дата відліку фіксована (1 Рамхатъ 7521), налаштовується лише час початку доби
    const year = DEFAULT_SETTINGS.year, month = DEFAULT_SETTINGS.month, day = DEFAULT_SETTINGS.day;
    const hour = Math.min(23, Math.max(0, parseInt(document.getElementById('kolyadaStartHour').value) || 0));
    const minute = Math.min(59, Math.max(0, parseInt(document.getElementById('kolyadaStartMinute').value) || 0));
    const version = document.getElementById('kolyadaVersionSelect').value;
    const offsetEl = document.getElementById('kolyadaUtcOffset');
    if (offsetEl) utcOffset = parseFloat(offsetEl.value) || 0;
    
    cycleStart = new Date(year, month - 1, day, hour, minute, 0);
    currentVersion = version;
    
    localStorage.setItem('koleda_settings', JSON.stringify({
        year, month, day, hour, minute, utcOffset,
        startSlavicYear: startSlavicYear,
        version
    }));
    
    const settingsPanel = document.getElementById('kolyadaSettingsPanel');
    if (settingsPanel) settingsPanel.classList.remove('show');
    updateUI();
    if (window.homeClock) window.homeClock.refresh();
}

// Дата, у якої UTC-поля показують час за обраним поясом (UTC+utcOffset)
function zoneDate(date) {
    return new Date(date.getTime() + utcOffset * 3600000);
}
// «15 из 144 · 1-й круг лет, лѣто 15 из 16»
function krugLetoText(s) {
    return t('kolyada.krugText', { n: s.krugLeto, c: s.krugCircle, l: s.letoInCircle });
}
// Назва і короткий опис лѣта Кола Життя (HTML)
function krugLetoHtml(s) {
    const name = s.krugYearName ? `<strong>«${s.krugYearName}»</strong> · ` : '';
    const desc = s.krugYearDesc ? `<span class="kolyada-krug-desc"><em>${s.krugYearDesc}</em></span>` : '';
    return `${name}${krugLetoText(s)}${desc}`;
}

// Зміна поясу прямо з годинника на головній: зберігаємо разом з рештою налаштувань
function setUtcOffset(value) {
    utcOffset = parseFloat(value) || 0;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem('koleda_settings') || '{}'); } catch (e) { saved = {}; }
    localStorage.setItem('koleda_settings', JSON.stringify({
        year: DEFAULT_SETTINGS.year, month: DEFAULT_SETTINGS.month, day: DEFAULT_SETTINGS.day,
        hour: cycleStart.getHours(), minute: cycleStart.getMinutes(),
        startSlavicYear: startSlavicYear, version: currentVersion,
        ...saved, utcOffset
    }));
    updateSettingsInputs();
    if (document.getElementById('kolyadaCard')) updateUI();
    if (window.homeClock) window.homeClock.refresh();
}

function utcLabel() {
    const h = Math.trunc(utcOffset), m = Math.round(Math.abs(utcOffset - h) * 60);
    return `UTC${utcOffset < 0 ? '−' : '+'}${Math.abs(h)}${m ? ':' + String(m).padStart(2, '0') : ''}`;
}
// Мить для «настінного» часу y-m-d h:min за обраним поясом
function makeZoneDate(y, m, d, h, min) {
    const dt = new Date(0);
    dt.setUTCFullYear(y, m, d);
    dt.setUTCHours(h, min, 0, 0);
    return new Date(dt.getTime() - utcOffset * 3600000);
}

// Функція для визначення літнього часу (з 22 березня по 22 вересня)
function isSummerTime(date) {
    const month = date.getMonth();
    const day = date.getDate();
    if (month > 2 && month < 8) return true;
    if (month === 2 && day >= 22) return true;
    if (month === 8 && day < 22) return true;
    return false;
}

// Завантаження даних з JSON
async function loadKolyadaData() {
    // Спочатку перевіряємо глобальну змінну (з основного додатку)
    if (window.kolyadaData) {
        KOLYADA_DATA = window.kolyadaData;
        console.log('Дані календаря отримано з window.kolyadaData');
        return true;
    }
    
    // Запасний варіант – напряму з localStorage
    const cached = localStorage.getItem('az-book-ved_kolyadaData');
    if (cached) {
        try {
            KOLYADA_DATA = JSON.parse(cached);
            console.log('Дані календаря отримано з localStorage');
            return true;
        } catch (e) {}
    }
    
    // Останній варіант – fetch (для самостійної роботи)
    try {
        const response = await fetch('./kolyadaDar.json');
        if (!response.ok) throw new Error('Не вдалося завантажити дані');
        KOLYADA_DATA = await response.json();
        console.log('Дані календаря завантажено з мережі');
        return true;
    } catch (error) {
        console.error('Помилка завантаження даних:', error);
        return false;
    }
}

// Функція для визначення чертога за слов'янською датою
function getChertog(monthIdx, day) {
    if (!KOLYADA_DATA) return null;
    
    const monthName = KOLYADA_DATA.months[monthIdx].name;
    
    for (const chertog of KOLYADA_DATA.chertogi) {
        const startMonth = chertog.period_start.month;
        const startDay = chertog.period_start.day;
        const endMonth = chertog.period_end.month;
        const endDay = chertog.period_end.day;
        
        const startMonthIdx = KOLYADA_DATA.months.findIndex(m => m.name === startMonth);
        const endMonthIdx = KOLYADA_DATA.months.findIndex(m => m.name === endMonth);
        
        if (startMonthIdx === endMonthIdx && monthIdx === startMonthIdx) {
            if (day >= startDay && day <= endDay) {
                return chertog;
            }
        }
        else if (startMonthIdx !== endMonthIdx) {
            if (monthIdx === startMonthIdx && day >= startDay) {
                return chertog;
            }
            if (monthIdx === endMonthIdx && day <= endDay) {
                return chertog;
            }
            if (monthIdx > startMonthIdx && monthIdx < endMonthIdx) {
                return chertog;
            }
            if (startMonthIdx > endMonthIdx) {
                if (monthIdx >= startMonthIdx || monthIdx <= endMonthIdx) {
                    return chertog;
                }
            }
        }
    }
    return null;
}

// Функція для визначення Залу за днем у чертозі
function getHall(day) {
    if (!KOLYADA_DATA) return null;
    
    let hallIndex = Math.floor((day - 1) / 9);
    if (hallIndex >= 9) hallIndex = 8;
    
    return KOLYADA_DATA.halls[hallIndex];
}

// Отримання довжини місяця
function getMonthDays(monthIdx, isSacred) {
    if (!KOLYADA_DATA) return 41;
    const month = KOLYADA_DATA.months[monthIdx];
    return isSacred ? month.days_sacred : month.days_simple;
}

// Визначення місяця за зміщенням днів
function getMonthByDayOffset(dayOffset, isSacred) {
    if (!KOLYADA_DATA) return { monthIdx: 0, dayInMonth: dayOffset };
    
    let daysLeft = dayOffset;
    for (let i = 0; i < KOLYADA_DATA.months.length; i++) {
        const monthDays = getMonthDays(i, isSacred);
        if (daysLeft < monthDays) {
            return { monthIdx: i, dayInMonth: daysLeft };
        }
        daysLeft -= monthDays;
    }
    return { monthIdx: 0, dayInMonth: dayOffset };
}

// ========== КАЛЕНДАРНА МАТЕМАТИКА ==========
// Номер доби від 1970-01-01 без урахування годинника і переходів на літній час
function dayNumber(y, m, d) {
    const dt = new Date(0);
    dt.setUTCFullYear(y, m, d);   // Date.UTC трактує роки 0–99 як 1900–1999
    return Math.floor(dt.getTime() / 86400000);
}

// Юліанський календар (старий стиль): номер доби від 1970-01-01, як dayNumber.
// 16 юліанських років = 5844 доби = 16 слов'янських лѣт, тож новоліття
// за старим стилем завжди припадає на 10, 9, 8 або 7 вересня.
function julianDayNumber(y, m, d) {
    const a = Math.floor((13 - m) / 12);           // m — 0..11
    const yy = y + 4800 - a, mm = m + 1 + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083 - 2440588;
}
function gregorianFromDayNumber(dn) {
    const dt = new Date(dn * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
}
function daysInMonth(y, m, julian) {
    if (m !== 1) return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
    const leap = julian ? y % 4 === 0 : (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return leap ? 29 : 28;
}
function fmtYMD(y, m, d) {
    return `${String(d).padStart(2, '0')}.${String(m + 1).padStart(2, '0')}.${y}`;
}

// Лѣто в 16-літньому крузі (1..16). 7521 — 1-е лѣто (Путь), 7536 — 16-е, священне (369 днів)
function letoOf(slavicYear) {
    return ((slavicYear % 16) + 16) % 16 || 16;
}

// Номер доби 1 Рамхатъ (новоліття) для слов'янського року.
// Відлік безперервний від 1 Рамхатъ 7521 = 23.09.2012 (доба почалася ввечері 22.09):
// звичайне лѣто — 365 днів, 16-е (священне) — 369, тож 16 літ = 5844 доби,
// рівно стільки ж, скільки 16 григоріанських років з 4 високосними.
// Тому в 1901–2099 роках новоліття припадає на 23 вересня (лѣта 1–4),
// 22 (5–8), 21 (9–12) і 20 (13–16), як у Круголѣті. Поза цими роками
// (1900 і 2100 не високосні) дата зсувається на добу, а дні тижня
// лишаються безперервними.
const YEAR_REF = 7521;
const YEAR_REF_DAY = dayNumber(2012, 8, 23);
function yearStartDayNumber(slavicYear) {
    const n = slavicYear - YEAR_REF;
    const blocks = Math.floor(n / 16);
    return YEAR_REF_DAY + blocks * 5844 + (n - blocks * 16) * 365;
}

const WEEK_REF_DAY = YEAR_REF_DAY; // 1 Рамхатъ 7521 — Понедельникъ

// ОСНОВНА ФУНКЦІЯ ПЕРЕКЛАДУ ГРИГОРІАНСЬКОЇ ДАТИ В СЛОВ'ЯНСЬКУ

function toSlavic(date) {
    if (!KOLYADA_DATA) return null;
    if (!(date instanceof Date) || isNaN(date.getTime())) return null;
    
    // Початок слов'янської доби (за замовчуванням 19:30 попереднього вечора за UTC+2)
    const z = zoneDate(date);
    const startSec = cycleStart.getHours() * 3600 + cycleStart.getMinutes() * 60;
    const localSec = z.getUTCHours() * 3600 + z.getUTCMinutes() * 60 + z.getUTCSeconds() + z.getUTCMilliseconds() / 1000;
    let dn = dayNumber(z.getUTCFullYear(), z.getUTCMonth(), z.getUTCDate());
    let secInDay = localSec - startSec;
    if (secInDay >= 0) dn += 1;          // після початку доби — вже наступний день
    else secInDay += 86400;

    // Лѣто: новоліття за правилом Круголѣта (див. yearStartDayNumber)
    let slavicYear = z.getUTCFullYear() + 5509;
    while (dn < yearStartDayNumber(slavicYear)) slavicYear -= 1;
    while (dn >= yearStartDayNumber(slavicYear + 1)) slavicYear += 1;
    const daysLeft = dn - yearStartDayNumber(slavicYear);

    // Визначення місяця
    const isCurrentSacred = letoOf(slavicYear) === 16;
    const { monthIdx, dayInMonth } = getMonthByDayOffset(daysLeft, isCurrentSacred);
    const slavicDay = dayInMonth + 1;
    const monthData = KOLYADA_DATA.months[monthIdx];
    const monthName = T(monthData.name);
    const monthDescription = T(monthData.description);
    
    // Визначення чертога
    const chertogRaw = getChertog(monthIdx, slavicDay);
    const chertog = chertogRaw && { ...chertogRaw, name: T(chertogRaw.name), god: T(chertogRaw.god), tree: T(chertogRaw.tree), description: T(chertogRaw.description) };
    let chertogDescription = "";
    if (chertog) {
        chertogDescription = `✦ ${t('kolyada.chertog')} ${chertog.name.toUpperCase()} (${t('kolyada.patron')} ${chertog.god}) ✦\n🌳 ${t('kolyada.tree')}: ${chertog.tree}\n📅 ${t('kolyada.period')}: ${chertog.period_start.month} ${chertog.period_start.day} - ${chertog.period_end.month} ${chertog.period_end.day}\n${chertog.description}`;
    }
    
    // Визначення Залу
    let hall = null;
    let hallDescription = "";
    if (chertog) {
        const hallRaw = getHall(slavicDay);
        hall = hallRaw && { ...hallRaw, name: T(hallRaw.name), description: T(hallRaw.description) };
        if (hall) {
            hallDescription = `✦ ${t('kolyada.hall')} ${hall.index}: ${hall.name} ✦\n${hall.description}`;
        }
    }
    
    // Час (слов'янський)
    if (secInDay >= 86400) secInDay = 86399.999; // безпечне обмеження
    
    const hourZeroBased = Math.floor(secInDay / KOLYADA_DATA.meta.hour_seconds);
    // Переконуємось, що індекс у межах 0-15
    const safeHourIndex = Math.min(Math.max(hourZeroBased, 0), KOLYADA_DATA.hours_16.length - 1);
    
    const isSummer = isSummerTime(z);
    const hourData = KOLYADA_DATA.hours_16[safeHourIndex];
    // Запобігаємо помилці, якщо hourData все ще undefined
    if (!hourData) {
        console.error('Помилка: відсутні дані для години', safeHourIndex);
        return null;
    }
    const hourName = T(hourData.name);
    const displayHour = hourData.index || safeHourIndex + 1; // номер збігається з назвою години
    const hourDescription = isSummer ?
        `${T(hourData.description)}, ${hourData.time_start_summer}-${hourData.time_end_summer}, ${T(hourData.part_of_day)}` :
        `${T(hourData.description)}, ${hourData.time_start_winter}-${hourData.time_end_winter}, ${T(hourData.part_of_day)}`;
    
    const rem = secInDay % KOLYADA_DATA.meta.hour_seconds;
    const part = Math.floor(rem / KOLYADA_DATA.meta.part_seconds) + 1;
    const sig = Math.floor((rem % KOLYADA_DATA.meta.part_seconds) / (KOLYADA_DATA.meta.part_seconds / KOLYADA_DATA.meta.sig_per_part)) + 1;
    
    // День тижня (9-денний)
    // 1 Рамхатъ 7521 (23.09.2012) — Понедельникъ; тиждень безперервний, 9 днів
    const nWeek = KOLYADA_DATA.weekdays.length;
    const weekdayIdx = (((dn - WEEK_REF_DAY) % nWeek) + nWeek) % nWeek;
    const weekdayData = KOLYADA_DATA.weekdays[weekdayIdx];
    const weekday = T(weekdayData.name);
    const weekdayDescription = T(weekdayData.description);
    
    // Назва року
    const offset16 = (slavicYear - startSlavicYear) % KOLYADA_DATA.meta.subcycle_length_years;
    let yearName = KOLYADA_DATA.year_names_versions[currentVersion].years_16[offset16 < 0 ? offset16 + 16 : offset16];
    
    // Стихія (18-річний цикл, кожна стихія на 2 роки)
    const elementOffset = Math.floor(((slavicYear - startSlavicYear) / 2)) % KOLYADA_DATA.elements.length;
    let safeOffset = elementOffset % KOLYADA_DATA.elements.length;
    if (safeOffset < 0) safeOffset += KOLYADA_DATA.elements.length;
    const element = KOLYADA_DATA.elements[safeOffset];
    
    // Лѣто в Круге Жизни (144 лѣта = 9 кругов по 16): 7521 — 1-е лѣто нынешнего Круга
    const krugLeto = (((slavicYear - YEAR_REF) % 144) + 144) % 144 + 1;
    const krugYear = (KOLYADA_DATA.krug_years && KOLYADA_DATA.krug_years.years[krugLeto - 1]) || null;

    return {
        year: slavicYear,
        krugLeto: krugLeto,
        krugCircle: Math.ceil(krugLeto / 16),
        krugYearName: krugYear ? T(krugYear.name) : '',
        krugYearDesc: krugYear ? T(krugYear.description) : '',
        letoInCircle: letoOf(slavicYear),
        month: monthName,
        monthDescription: monthDescription,
        monthIdx: monthIdx + 1,
        day: slavicDay,
        weekday: weekday,
        weekdayDescription: weekdayDescription,
        hour: displayHour,
        hourName: hourName,
        hourDescription: hourDescription,
        part: part,
        sig: sig,
        yearName: T(yearName),
        elementName: T(element.name),
        elementColor: T(element.color),
        elementMeaning: T(element.meaning),
        elementHex: element.color_hex,
        isSummer: isSummer,
        chertog: chertog,
        chertogDescription: chertogDescription,
        hall: hall,
        hallDescription: hallDescription,
        dayNumber: dn,
        weekdayIdx: weekdayIdx,
        monthDays: getMonthDays(monthIdx, isCurrentSacred),
        secInDay: secInDay
    };
}

// Синхронізація часу – використовуємо тільки час пристрою
async function syncTime() {
    // Просто позначаємо, що синхронізація не потрібна
    syncError = false;
    exactLocalMs = null;
    const syncStatus = document.getElementById('kolyadaSyncStatus');
    if (syncStatus) {
        syncStatus.innerHTML = t('kolyada.deviceTime');
        syncStatus.style.color = '#6b8c5c';
    }
}

function getCurrentLocalMs() {
    if (!syncError && exactLocalMs !== null && syncDeviceMs !== null) {
        return exactLocalMs + (Date.now() - syncDeviceMs);
    }
    return Date.now();
}

// Оновлення UI
function updateUI() {
    if (!KOLYADA_DATA) return;
    
    const localMs = getCurrentLocalMs();
    const now = new Date(localMs);
    
    const modernTimeEl = document.getElementById('kolyadaModernTime');
    const modernDateEl = document.getElementById('kolyadaModernDate');
    if (modernTimeEl) {
        modernTimeEl.innerText = now.toLocaleTimeString(i18n.locale, { hour12: false });
    }
    if (modernDateEl) {
        modernDateEl.innerHTML = now.toLocaleDateString(i18n.locale, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    }
    
    const s = toSlavic(now);
    if (!s) return;
    
    const elements = {
        sYear: s.year,
        sMonth: s.month,
        monthNum: s.monthIdx,
        sDay: s.day,
        sWeekday: s.weekday,
        weekdayDesc: s.weekdayDescription,
        monthDesc: s.monthDescription,
        chertogDesc: s.chertogDescription,
        hallDesc: s.hallDescription,
        sHour: s.hour,
        sPart: s.part.toString().padStart(3, ' '),
        sSig: s.sig.toString().padStart(3, ' '),
        sHourName: s.hourName,
        hourDesc: s.hourDescription,
        yearName: `✧ ${s.yearName} ✧`,
        krugLeto: krugLetoHtml(s),
        elementInfo: `${t('kolyada.element')}: <span class="kolyada-swatch" style="background:${s.elementHex}"></span>${s.elementName} (${s.elementColor}) — ${s.elementMeaning}`
    };
    
    for (const [id, value] of Object.entries(elements)) {
        const el = document.getElementById(`kolyada${id.charAt(0).toUpperCase() + id.slice(1)}`);
        if (el) el.innerHTML = value;
        const elementInfoEl = document.getElementById('kolyadaElementInfo');
        if (elementInfoEl) {
            elementInfoEl.style.textShadow = '1px 1px 0 rgba(0,0,0,0.2)';
        }
    }
    
    const slavicCard = document.getElementById('kolyadaSlavicCard');
    if (slavicCard && s.elementHex) {
        slavicCard.style.borderLeft = `4px solid ${s.elementHex}`;
    }
    
    const startHour = cycleStart.getHours();
    const startMinute = cycleStart.getMinutes();
    const startTimeStr = `${startHour.toString().padStart(2, '0')}:${startMinute.toString().padStart(2, '0')}`;
    const dayStartLabel = document.getElementById('kolyadaDayStartLabel');
    if (dayStartLabel) {
        dayStartLabel.innerHTML = t('kolyada.dayStart', { t: `${startTimeStr} ${utcLabel()}` });
    }
}

// Показати результат конвертера
function showConverterResult() {
    if (!KOLYADA_DATA) return;
    
    const year = parseInt(document.getElementById('kolyadaConvYear').value);
    const month = parseInt(document.getElementById('kolyadaConvMonth').value) - 1;
    const day = parseInt(document.getElementById('kolyadaConvDay').value);
    const hour = parseInt(document.getElementById('kolyadaConvHour').value);
    const minute = parseInt(document.getElementById('kolyadaConvMinute').value);
    
    const styleEl = document.getElementById('kolyadaConvStyle');
    const julian = styleEl && styleEl.value === 'jul';
    const valid = [year, month, day, hour, minute].every(Number.isFinite) &&
        day >= 1 && day <= daysInMonth(year, month, julian) &&
        hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
    // Дата старого стилю переводиться в григоріанську через номер доби
    const g = valid ? (julian ? gregorianFromDayNumber(julianDayNumber(year, month, day)) : { y: year, m: month, d: day }) : null;
    const inputDate = g ? makeZoneDate(g.y, g.m, g.d, hour, minute) : new Date(NaN);
    if (isNaN(inputDate.getTime())) {
        const resultText = document.getElementById('kolyadaConvResultText');
        if (resultText) resultText.innerHTML = t('kolyada.badDate');
        const converterResult = document.getElementById('kolyadaConverterResult');
        if (converterResult) converterResult.classList.add('show');
        return;
    }
    
    const s = toSlavic(inputDate);
    if (!s) return;
    
    let chertogHtml = "";
    if (s.chertog) {
        chertogHtml = `
            <div style="border-top:1px solid #c4a35a; margin:0.4rem 0;"></div>
            <div><strong>${t('kolyada.chertog')}:</strong> ${s.chertog.name} (${t('kolyada.patron')} ${s.chertog.god})</div>
            <div><strong>🌳 ${t('kolyada.tree')}:</strong> ${s.chertog.tree}</div>
            <div><strong>📅 ${t('kolyada.period')}:</strong> ${s.chertog.period_start.month} ${s.chertog.period_start.day} - ${s.chertog.period_end.month} ${s.chertog.period_end.day}</div>
            <div><em>${s.chertog.description}</em></div>
        `;
    }
    
    let hallHtml = "";
    if (s.hall) {
        hallHtml = `
            <div style="border-top:1px solid #c4a35a; margin:0.4rem 0;"></div>
            <div><strong>${t('kolyada.hall')}:</strong> ${s.hall.index}. ${s.hall.name}</div>
            <div><em>${s.hall.description}</em></div>
        `;
    }
    
    const resultHtml = `
        <div style="font-size:0.9rem; margin-bottom:0.4rem;">📅 ${julian ? `${fmtYMD(year, month, day)} ${t('kolyada.style.julShort')} = ` : ''}${fmtYMD(g.y, g.m, g.d)} ${t('kolyada.style.gregShort')}, ${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')} (${utcLabel()})</div>
        <div style="border-top:1px solid #c4a35a; margin:0.4rem 0;"></div>
        <div><strong>${t('kolyada.year')}:</strong> ${s.year} (${s.yearName})</div>
        <div class="kolyada-conv-krug"><strong>${t('kolyada.krug')}:</strong> ${krugLetoHtml(s)}</div>
        <div><strong>${t('kolyada.month')}:</strong> ${s.month} — ${s.monthDescription}</div>
        <div><strong>${t('kolyada.day')}:</strong> ${s.day}</div>
        <div><strong>${t('kolyada.weekday')}:</strong> ${s.weekday} — ${s.weekdayDescription}</div>
        <div><strong>${t('kolyada.hour')}:</strong> ${s.hour} (${s.hourName}) — ${s.hourDescription}</div>
        <div><strong>${t('kolyada.part')}:</strong> ${s.part} / 144 · <strong>${t('kolyada.sig')}:</strong> ${s.sig} / 144</div>
        ${chertogHtml}
        ${hallHtml}
        <div style="border-top:1px solid #c4a35a; margin:0.4rem 0;"></div>
        <div><strong>${t('kolyada.element')}:</strong> <span class="kolyada-swatch" style="background:${s.elementHex}"></span>${s.elementName} (${s.elementColor}) — ${s.elementMeaning}</div>
        <div style="width:100%; height:16px; background:${s.elementHex}; border-radius:8px; margin-top:0.4rem;"></div>
    `;
    
    const resultText = document.getElementById('kolyadaConvResultText');
    const converterResult = document.getElementById('kolyadaConverterResult');
    if (resultText) resultText.innerHTML = resultHtml;
    if (converterResult) converterResult.classList.add('show');
}

// Встановити поточний час у конвертер
function setCurrentToConverter() {
    const now = zoneDate(new Date(getCurrentLocalMs()));
    const yearEl = document.getElementById('kolyadaConvYear');
    const monthEl = document.getElementById('kolyadaConvMonth');
    const dayEl = document.getElementById('kolyadaConvDay');
    const hourEl = document.getElementById('kolyadaConvHour');
    const minuteEl = document.getElementById('kolyadaConvMinute');
    
    if (yearEl) yearEl.value = now.getUTCFullYear();
    if (monthEl) monthEl.value = now.getUTCMonth() + 1;
    if (dayEl) dayEl.value = now.getUTCDate();
    if (hourEl) hourEl.value = now.getUTCHours();
    if (minuteEl) minuteEl.value = now.getUTCMinutes();
    const styleEl = document.getElementById('kolyadaConvStyle');
    if (styleEl) styleEl.value = 'greg';
    showConverterResult();
}

// Ініціалізація (експортуємо в глобальний об'єкт)
// Спільний доступ до календаря для інших частин застосунку (годинник на головній)
window.kolyadaCore = {
    async ready() {
        if (!KOLYADA_DATA && !(await loadKolyadaData())) return false;
        if (!cycleStart) loadSettings();
        return true;
    },
    toSlavic: date => toSlavic(date),
    get data() { return KOLYADA_DATA; },
    get dayStart() { return cycleStart; },
    get utcOffset() { return utcOffset; },
    utcLabel: () => utcLabel(),
    setUtcOffset: v => setUtcOffset(v)
};

window.initKolyadaDar = async function() {
    const dataLoaded = await loadKolyadaData();
    if (!dataLoaded) {
        console.error('Помилка: не вдалося завантажити дані календаря');
        return;
    }
    
    loadSettings();
    
    await syncTime();
    
    updateUI();
    if (window.kolyadaInterval) clearInterval(window.kolyadaInterval);
    window.kolyadaInterval = setInterval(updateUI, 100);
    
    const convertBtn = document.getElementById('kolyadaConvertBtn');
    const setCurrentBtn = document.getElementById('kolyadaSetCurrentBtn');
    const saveSettingsBtn = document.getElementById('kolyadaSaveSettings');
    const closeSettingsBtn = document.getElementById('kolyadaCloseSettings');
    const settingsIcon = document.getElementById('kolyadaSettingsIcon');
    const settingsPanel = document.getElementById('kolyadaSettingsPanel');
    
    if (convertBtn) convertBtn.onclick = showConverterResult;
    if (setCurrentBtn) setCurrentBtn.onclick = setCurrentToConverter;
    if (saveSettingsBtn) saveSettingsBtn.onclick = saveSettings;
    if (closeSettingsBtn && settingsPanel) {
        closeSettingsBtn.onclick = () => settingsPanel.classList.remove('show');
    }
    if (settingsIcon && settingsPanel) {
        settingsIcon.onclick = () => settingsPanel.classList.toggle('show');
    }
};
// Перемикання мови: перераховуємо результат конвертера, якщо він показаний
document.addEventListener('langchange', () => {
    const resultText = document.getElementById('kolyadaConvResultText');
    if (resultText && resultText.innerHTML.trim()) showConverterResult();
    if (KOLYADA_DATA) {
        syncTime();
        updateUI();
    }
});
