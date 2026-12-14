// Генерирует ресурсы плавной красной стрелки виджета (запускается из build-www.mjs).
// Стрелку вращает сам рабочий стол: ProgressBar с indeterminateDuration = 37 500 мс (одна часть часа)
// крутит RotateDrawable без участия приложения — плавно и без рывков.
// Начальный угол задать нельзя, поэтому есть PHASES вариантов (каждый повёрнут на 360/PHASES°):
// приложение вставляет тот, что ближе к текущему положению стрелки (ClockWidget.secPhaseLayout).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PHASES = 120;
const RES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../android/app/src/main/res');
const pad = n => String(n).padStart(2, '0');

for (const f of fs.readdirSync(path.join(RES, 'layout'))) if (/^widget_sec_\d+\.xml$/.test(f)) fs.rmSync(path.join(RES, 'layout', f));
for (const f of fs.readdirSync(path.join(RES, 'drawable'))) if (/^sec_rot_\d+\.xml$/.test(f)) fs.rmSync(path.join(RES, 'drawable', f));

for (let k = 0; k < PHASES; k++) {
  const from = (k * 360 / PHASES).toFixed(1);
  const to = (k * 360 / PHASES + 360).toFixed(1);
  fs.writeFileSync(path.join(RES, 'drawable', `sec_rot_${pad(k)}.xml`),
`<?xml version="1.0" encoding="utf-8"?>
<!-- Создано app/scripts/gen-widget-hands.mjs -->
<rotate xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="@drawable/sec_hand"
    android:pivotX="50%" android:pivotY="50%"
    android:fromDegrees="${from}" android:toDegrees="${to}" />
`);
  fs.writeFileSync(path.join(RES, 'layout', `widget_sec_${pad(k)}.xml`),
`<?xml version="1.0" encoding="utf-8"?>
<!-- Создано app/scripts/gen-widget-hands.mjs: красная стрелка, оборот за 37,5 с, начальный угол ${from}° -->
<ProgressBar xmlns:android="http://schemas.android.com/apk/res/android"
    style="@android:style/Widget.ProgressBar"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:minWidth="0dp"
    android:minHeight="0dp"
    android:maxWidth="4000dp"
    android:maxHeight="4000dp"
    android:indeterminateTint="#E4572E"
    android:indeterminate="true"
    android:indeterminateOnly="true"
    android:indeterminateDrawable="@drawable/sec_rot_${pad(k)}"
    android:indeterminateDuration="37500"
    android:indeterminateBehavior="repeat"
    android:interpolator="@android:anim/linear_interpolator"
    android:importantForAccessibility="no" />
`);
}
// Класс с идентификаторами вариантов для Java
const J = path.resolve(RES, '../java/io/github/meweryk/znaki/clock/SecPhases.java');
fs.writeFileSync(J, `package io.github.meweryk.znaki.clock;

import io.github.meweryk.znaki.R;

/** Создано app/scripts/gen-widget-hands.mjs: варианты красной стрелки с начальным углом k·${360 / PHASES}° */
final class SecPhases {
    private SecPhases() {}
    static final int[] LAYOUTS = {
${Array.from({ length: PHASES }, (_, k) => `        R.layout.widget_sec_${pad(k)},`).join('\n')}
    };
}
`);
console.log(`Стрелка виджета: ${PHASES} вариантов`);
