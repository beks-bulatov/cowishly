# PROGRESS

## Текущий этап
**Этап 5: Поездки и места** (в работе: frontend-dev)

## Этапы
| # | Этап | Статус |
|---|---|---|
| 0 | Сетап | ✅ 2026-12-01 |
| 1 | Дизайн | ✅ 2026-12-01 |
| 2 | База | ✅ 2026-12-01 |
| 3 | Каркас + деплой | ✅ 2026-12-01 |
| 4 | Вишлисты | ✅ 2026-12-01 |
| 5 | Поездки и места | в работе |
| 6 | Вместе + профиль + keep-alive | — |
| 7 | Финальная проверка | — |

## Сделано
- 2026-12-01: `git init` (ветка `main`), структура папок, `.gitignore`, CLAUDE.md, docs/.
- 2026-12-01: агенты ui-designer, db-engineer, frontend-dev, qa-tester, reviewer; скиллы stage-report, ios-pwa-checklist, supabase-rls-patterns, design-system (заготовка).

- 2026-12-01: Этап 1: дизайн-система (`design/tokens.css`, `design/app.css`, `design/design-system.html`), 9 страниц макетов, иконка, генератор `design/_build/`. Проверка WebKit 390 px: нет горизонтального скролла, поля ≥ 16 px, тап-зоны ≥ 44 px, нет JS-ошибок. Скриншоты не в репо (15 MB).

- 2026-12-01: Этап 2: 4 миграции применены к Supabase `cowishly` (ref jfksqmrcjtcyoexxrydd, Frankfurt). Тест доступа `supabase/tests/rls_test.sql` на удалённой БД: 76 PASS / 0 FAIL, база после теста пустая. Security и performance advisors: 0 замечаний. `.env.local` создан (URL + publishable key), `.env.example` в репо.

- 2026-12-01: Этап 3: каркас (Vite 8, React 19, TS 6, Tailwind 4, vite-plugin-pwa, react-router 8, supabase-js), вход/регистрация, таб-бар, профиль с выходом, PWA-иконки, workflow деплоя. build/tsc/lint чистые. Reviewer: «Деплой разрешён». Репо https://github.com/beks-bulatov/cowishly (public), Pages через Actions, Variables заданы.

- 2026-12-01: Этап 4: вишлисты (CRUD, фото со сжатием, signed URLs, бронь, realtime). Reviewer: деплой разрешён (3 мелочи исправлены). QA на cowishly-qa: 61/61 после исправления 3 из 4 P2 (отчёт `qa/report-stage-4.md`). Открыт BUG-4-03 (P2, тост перекрывает форму офлайн).

## Заметки для Этапа 3 (frontend-dev)
- В `.update()` передавать только разрешённые колонки (UPDATE выдан по колонкам), иначе 42501.
- `photo_path` / `avatar_path` / `cover_path` начинаются с `<uid>/`.
- `reservations` НЕ в Realtime: после «Беру на себя» и «Отменить» перечитывать брони запросом.
- Ключи статусов в БД: wishlist want/got; trips dream/plan/visited; places want/visited (категории food/view/activity/hotel/shopping); bucket want/done (категории restaurant/movie/experience/other). UI переводит на русский.
- В Auth включено подтверждение email (autoconfirm off). Решить с пользователем на Этапе 3: оставить или выключить на время регистрации.

## Дальше (Этап 0)
- [x] Установлены: brew 7.0.18, node 26.13.1, npm 11.20.0, gh 2.106.0, supabase 3.4.0
- [x] `gh auth login`: beks-bulatov, scopes repo + workflow (до этого чинили права на ~/.config, папка принадлежала root)
- [x] git identity: `beks-bulatov` / noreply email (локально в репо)
- [x] Агенты (5) и скиллы (4) созданы
- [x] Первый коммит
- [x] Перепроверка окружения → гейт Этапа 0 показан

## Открытые вопросы
- нет

## Решения пользователя
- 2026-12-01: имя партнёра: **Анель** (переключатель «Мой / Анель»).
- 2026-12-01: GitHub username **beks-bulatov** → адрес приложения `https://beks-bulatov.github.io/cowishly/`.
- 2026-12-01: список агентов и скиллов утверждён.
- 2026-12-01: Этап 0 принят («ок»). Визуальный дефолт для Этапа 1: тёплый off-white, коралловый акцент, системный шрифт, скругления 16–20 px.
- 2026-12-01: Этап 1 принят без правок («ок»). Дизайн-система утверждена. Макеты: https://claude.ai/artifact/EE5iyLEEENbHRNN1m5hVzR (приватная ссылка).
- 2026-12-01: разрешено запускать тестовый SQL (с откатом) на production-базе через CLI.
- 2026-12-01: Этап 2 принят («ок»). Подтверждение email в Supabase выключено, Site URL задан.
- 2026-12-01: Этап 3 принят («ок»). Бекзат установил PWA и зарегистрировался. Анель ещё не зарегистрирована. Регистрацию закрыть после неё.
- 2026-12-01: решено тестировать на отдельном проекте cowishly-qa. Создан, 4 миграции применены, RLS-тест 76/76.
- ВАЖНО для CLI: `supabase/.temp` привязан к БОЕВОМУ проекту. Для QA всегда указывать `--remote=wqjcahphodnthvrlptyt`.
- 2026-12-01: пользователь решил перенести «Добавить» в шапку шторки и убрать нижнюю кнопку. ui-designer обновил дизайн-систему и все макеты форм. KICKOFF.md случайно удалён и восстановлен из git.
- 2026-12-01: Этап 4 принят («ок») после проверки шторки на iPhone.
