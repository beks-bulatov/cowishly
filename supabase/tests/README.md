# Тесты доступа (RLS / Storage / скрытая бронь)

Файл: `supabase/tests/rls_test.sql`. Один скрипт, **ничего не сохраняет**: тестовые пользователи
и данные создаются во внутреннем блоке, который в конце намеренно падает с кодом `RLSDN`. Это
откатывает всё, даже если клиент работает в autocommit. Остаётся только временная таблица
`rls_results` до конца сессии.

Результат — таблица `n | result | scenario | expected | actual`. Строка `n = 0` («ИТОГО») — сводка.
Любой `FAIL` блокирует этап (P0).

Запускать **от роли `postgres`** (SQL Editor и psql по строке подключения это делают по умолчанию).
`service_role` / secret key не нужны и не используются.

## Перед тестами: применить миграции

```bash
eval "$(/opt/homebrew/bin/brew shellenv)"
cd /Users/bekzatbulatov/Desktop/cowishly
supabase link --project-ref <PROJECT_REF>     # спросит пароль БД (не ключ API)
supabase db push --remote --dry-run           # показать, что будет применено
supabase db push --remote                     # применить 3 миграции
```

В CLI 3.4.0 удалённая цель задаётся флагом `--remote` (флага `--linked` у `db push`/`db query`/`test db` нет).

## Способ 1 (рекомендуемый): SQL Editor в Dashboard

1. Supabase Dashboard → проект `cowishly` → **SQL Editor** → **New query**.
2. Вставить целиком содержимое `supabase/tests/rls_test.sql` → **Run**.
3. Внизу — таблица результатов. Ожидание: строка `0 | PASS | ИТОГО | все PASS | 76 PASS / 0 FAIL`.

## Способ 2: Supabase CLI

```bash
supabase db query --remote -f supabase/tests/rls_test.sql
```

Не проверено на этом проекте: CLI может подключаться через временную login-роль. Если тест
падает на `set local role authenticated` (permission denied to set role) или на `insert into
auth.users` — используйте способ 1.

## Способ 3: psql по строке подключения

psql на машине не установлен (`brew install libpq` при необходимости). Строка подключения:
Dashboard → **Connect** → Session pooler / Direct (пользователь `postgres`, пароль БД).

```bash
psql "<CONNECTION_STRING>" -f supabase/tests/rls_test.sql
```

psql дополнительно печатает каждую проверку как `NOTICE`. Строку подключения с паролем
не коммитить и не сохранять в файлы проекта.

## Почему не `supabase test db`

`supabase test db [--remote]` запускает pgTAP через `pg_prove` в Docker-контейнере. Docker на
машине нет, а pgTAP-расширение в проекте не включено, поэтому тест написан на чистом PL/pgSQL
и запускается любым SQL-клиентом.

## После тестов

```bash
supabase db advisors --remote --type security   # линтер безопасности Supabase
```

Ожидание: нет предупреждений про RLS, `security definer` или `search_path` для наших объектов.

## Что этим скриптом НЕ проверяется

- Realtime end-to-end (подписка через supabase-js): скрипт проверяет только состав publication
  (`reservations` в неё не входит). Живой тест с двумя сессиями — на этапе 4 (qa-tester).
- Лимит 1 MB и MIME-типы bucket: их применяет Storage API, а не SQL. Проверяется загрузкой через
  supabase-js.
