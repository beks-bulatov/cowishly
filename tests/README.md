# Тесты Cowishly (QA)

Тесты гоняются против **отдельного QA-проекта Supabase** (не боевого). Скрипт сам откажется работать, если URL указывает на боевой проект.

## Этап 4 — Вишлисты: `tests/stage4.mjs`

Plain Playwright-скрипт (без `@playwright/test`): WebKit, `devices['iPhone 13']` (390×844), `serviceWorkers: 'block'`, два браузерных контекста одновременно (A и B).

Что проверяет: логин и сессия после «перезапуска», добавление/редактирование/удаление желания с фото (сжатие, Storage-путь и размер), Realtime A→B, скрытая бронь (DOM-снимки карточки, перехват HTTP-ответов и Realtime-кадров, прямой REST), запрет правки чужих желаний, негатив (валидация, офлайн), состояния пусто/загрузка/ошибка, usability (тап-зоны ≥ 44, поля ≥ 16 px, горизонтальный скролл, латиница, `pageerror`).

Скрипт сам чистит желания и фото обоих тест-пользователей до и после прогона (через API под их токенами).

### Подготовка

1. Тест-пользователи A и B в QA-проекте (подтверждённый email, `display_name` в `raw_user_meta_data`).
2. Сборка против QA и preview:
   ```sh
   set -a; source .env.qa.local; set +a
   VITE_SUPABASE_URL=$QA_SUPABASE_URL VITE_SUPABASE_ANON_KEY=$QA_SUPABASE_ANON_KEY npx vite build --outDir <tmp>/dist-qa
   npx vite preview --outDir <tmp>/dist-qa --port 4174
   ```
   Проверить, что в бандле QA-ref, а не боевой: `grep -rl <qa-ref> <tmp>/dist-qa`.
3. Фикстуры (`FIXTURES_DIR`): `photo1-4000x3000.jpg`, `photo2-3000x4000.jpg` — любые большие JPEG (генерировались через `sharp`).
4. Playwright с WebKit: `npm i playwright && npx playwright install webkit` в отдельной папке → `PLAYWRIGHT_DIR`.

### Переменные окружения (не коммитить!)

| Переменная | Что |
|---|---|
| `QA_SUPABASE_URL`, `QA_SUPABASE_ANON_KEY` | QA-проект (из `.env.qa.local`) |
| `QA_USER_A_EMAIL`, `QA_USER_A_PASSWORD` | пользователь A («Бекзат-QA») |
| `QA_USER_B_EMAIL`, `QA_USER_B_PASSWORD` | пользователь B («Анель-QA») |
| `FIXTURES_DIR` | папка с JPEG-фикстурами |
| `PLAYWRIGHT_DIR` | папка, где установлен `playwright` |
| `BASE_URL` | по умолчанию `http://localhost:4174/cowishly/` |
| `SHOTS_DIR` | по умолчанию `qa/screenshots/stage4` (в `.gitignore`) |
| `QA_PROJECT_REF` | ref QA-проекта для read-only SQL-проверок через `supabase db query --remote=<ref> --read-only` (если CLI нет — проверка идёт через Storage API) |

### Запуск

```sh
set -a; source .env.qa.local; source <путь-к-кредам-тест-юзеров>.env; set +a
PLAYWRIGHT_DIR=<pw> FIXTURES_DIR=<fx> node tests/stage4.mjs
```

Итог печатается в консоль (`PASS/FAIL [id] …`, «ИТОГО: N PASS / M FAIL»), подробности — в `qa/screenshots/stage4/results.json`, скриншоты — там же.

## Этап 5 — Поездки и места: `tests/stage5.mjs`

Тот же подход и те же переменные окружения, что у `stage4.mjs` (`SHOTS_DIR` по умолчанию `qa/screenshots/stage5`). Нужен Supabase CLI: read-only SQL-проверки идут через `supabase db query --remote=<QA_PROJECT_REF> --read-only`.

Что проверяет: пустое состояние, создание поездки с обложкой (формат дат, путь и размер файла в Storage), валидацию (страна/город, даты, кнопка «×»), фильтр-чипы и группы, экран поездки и места (пилюли 2GIS/Google Maps, звёзды только у «Были», сброс оценки в БД, `?cat=`), склонение счётчика мест, Realtime A↔B (поездки и места), общий доступ (B правит поездку и место A), удаление поездки двумя способами (каскад в БД, файлы в Storage, экран у B), «Назад» и прямые ссылки, шторки (действие в шапке, футера нет, «Удалить …» достижима), офлайн, состояния ошибка/загрузка, usability.

Скрипт чистит поездки, места и файлы `trip/`, `place/` обоих тест-пользователей до и после прогона.

```sh
PLAYWRIGHT_DIR=<pw> FIXTURES_DIR=<fx> node tests/stage5.mjs
```

## Этап 6 — «Вместе» и профиль: `tests/stage6.mjs`

Тот же подход и переменные окружения (`SHOTS_DIR` по умолчанию `qa/screenshots/stage6`). Нужен Supabase CLI (read-only SQL: `bucket_items`, `profiles`, `storage.objects`).

Что проверяет: пустое состояние «Вместе», создание плана и валидацию (пусто / пробелы / 201 символ / заметка 2001), карточку (категория, автор с аватаром, заметка), отметку «Сделали» одним тапом и «Отменить» в тосте (status/done_at в БД), сортировки обеих вкладок, `?tab=done` после reload, редактирование (статус, категория), удаление через диалог, Realtime A↔B, общий доступ (B отмечает и правит план A), имя профиля (1–30, trim) и его обновление у партнёра без перезагрузки (профиль, сегмент вишлиста, автор плана, подзаголовок), аватар (512×512, путь `<uid>/avatar/…`, ≤ 100 KB, замена удаляет старый файл, «Удалить фото» → инициал), шапку поездки при эмуляции `--safe-top: 47px` (кнопки ниже 47 px, кликабельны, не двигаются при прокрутке), офлайн (план, статус, имя, аватар), ошибка/загрузка, usability.

Скрипт чистит планы, аватары и тестовую поездку «Шапка-QA» обоих тест-пользователей до и после прогона и возвращает имена «Бекзат-QA» / «Анель-QA».

```sh
PLAYWRIGHT_DIR=<pw> FIXTURES_DIR=<fx> node tests/stage6.mjs
```
