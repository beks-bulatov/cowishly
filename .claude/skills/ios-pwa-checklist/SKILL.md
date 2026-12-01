---
name: ios-pwa-checklist
description: Чеклист iOS Safari PWA для Cowishly (установка на экран «Домой», safe-area, зум инпутов, тап-зоны, сессия) и как проверить каждый пункт. Use when designing screens, building the app shell/manifest, or testing on iPhone emulation.
---

# iOS PWA чеклист

Целевые экраны: iPhone 375–430 px (эталон для макетов и тестов — **390×844**, iPhone 12–15). Только светлая тема, только русский.

| # | Требование | Как сделать | Как проверить |
|---|---|---|---|
| 1 | Иконка на экране «Домой» | `<link rel="apple-touch-icon" href="apple-touch-icon.png">` 180×180 PNG, **без прозрачности** (iOS зальёт чёрным) | файл есть в `dist/`, размер 180×180 (`sips -g pixelWidth -g pixelHeight`) |
| 2 | Standalone-режим | manifest: `display: "standalone"`, `name/short_name: "Cowishly"`, `start_url` и `scope` = `/cowishly/`, `lang: "ru"`, `theme_color`, `background_color`; плюс `<meta name="apple-mobile-web-app-capable" content="yes">` и `apple-mobile-web-app-title` | `dist/manifest.webmanifest` валиден; Lighthouse/DevTools → Application → Manifest без ошибок |
| 3 | Safe-area | `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`; таб-бар: `padding-bottom: env(safe-area-inset-bottom)`; шапка: `padding-top: env(safe-area-inset-top)` | скриншот WebKit iPhone: таб-бар не перекрыт home indicator, шапка не под чёлкой |
| 4 | Статус-бар | `<meta name="apple-mobile-web-app-status-bar-style" content="default">` (светлая тема) | визуально на устройстве |
| 5 | Нет авто-зума | все `input/textarea/select` с `font-size ≥ 16px` | Playwright: `getComputedStyle(el).fontSize` ≥ 16 для всех полей |
| 6 | Тап-зоны | кликабельные элементы ≥ 44×44 px | Playwright: `boundingBox()` всех `button, a, [role=button]` ≥ 44 по обеим сторонам (иконки — через padding) |
| 7 | Сессия живёт | supabase-js `persistSession: true` (localStorage), `autoRefreshToken: true` | QA: логин → закрыть контекст со storageState → открыть → пользователь залогинен |
| 8 | Не «скачет» скролл | `overscroll-behavior: none` на body, контент скроллится внутри main; `height: 100dvh` | визуально, скриншоты |
| 9 | Без двойного тапа-зума и подсветки | `touch-action: manipulation`; `-webkit-tap-highlight-color: transparent` | визуально |
| 10 | Клавиатура не ломает layout | Главное действие формы — **в шапке шторки** («Отмена · Заголовок · Добавить»), не в закреплённом футере: в iOS PWA футер обрезается под/после клавиатуры. Шторка привязана к .app (как таб-бар), без расчётов по visualViewport; тело скроллится | `tests/sheet-layout.mjs` + ручная проверка на iPhone |
| 11 | Ссылки наружу | `target="_blank" rel="noopener"` — в standalone откроются в Safari-оверлее | ручная проверка |
| 12 | Обновление приложения | `vite-plugin-pwa` `registerType: 'autoUpdate'`; кэш не держит старый index.html | после деплоя приложение подтягивает новую версию после перезапуска |

## Playwright: эмуляция iPhone
```ts
import { devices } from '@playwright/test';
// projects: [{ name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'webkit' } }]
```
Ограничение: WebKit в Playwright ≠ настоящий iOS Safari. Safe-area insets и установку на «Домой» эмуляция не покрывает — такие пункты помечать «требует проверки на устройстве».
