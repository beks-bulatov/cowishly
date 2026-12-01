# Cowishly

PWA для iPhone на двоих: вишлисты (со скрытой бронью подарков), поездки и места, общий список «Вместе».
Ставится через Safari → «Поделиться» → «На экран „Домой“».

Стек: Vite + React + TypeScript + Tailwind CSS, `vite-plugin-pwa`, `HashRouter`; бэкенд — Supabase (Postgres, Auth, Storage, Realtime).

## Запуск локально

Нужен Node.js 22+.

```sh
npm install
cp .env.example .env.local   # вписать VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY (только publishable/anon key)
npm run dev                  # http://localhost:5173/cowishly/
```

Команды:

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер |
| `npm run build` | проверка типов + сборка в `dist/` |
| `npm run preview` | раздать `dist/` на http://localhost:4173/cowishly/ |
| `npm run lint` | ESLint |
| `npm run typecheck` | только проверка типов |
| `npm run icons` | пересобрать PNG-иконки из `design/icon.svg` в `public/` |

## Деплой

GitHub Pages: **https://beks-bulatov.github.io/cowishly/**

Workflow `.github/workflows/deploy.yml` собирает и публикует сайт на каждый push в `main` (и вручную через Actions → Run workflow).
Ключи берутся из репозитория: Settings → Secrets and variables → Actions → **Variables**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
Сервисный (secret) ключ Supabase не используется нигде — ни в коде, ни в CI.

## Структура

- `src/` — приложение (`components/ui` — компоненты дизайн-системы, `screens` — экраны, `lib/supabase.ts` — единственный клиент Supabase)
- `design/` — дизайн-система и макеты (источник правды для UI)
- `supabase/migrations/` — схема БД, RLS, Storage
- `docs/` — прогресс и технические решения
