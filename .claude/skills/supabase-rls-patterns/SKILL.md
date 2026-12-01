---
name: supabase-rls-patterns
description: Шаблоны RLS и Storage-политик Supabase для Cowishly (пара пользователей, скрытая бронь подарков, приватный bucket photos, signed URLs) и способ тестировать доступ от имени разных пользователей. Use when writing migrations, policies, or Supabase client code, and when reviewing security.
---

# Supabase RLS — паттерны Cowishly

## Базовые правила
- Каждая таблица: `alter table ... enable row level security;` — в той же миграции, где `create table`.
- Политики только `to authenticated`. Никаких политик для `anon`.
- Явный `revoke all on <table> from anon;` (в проекте включён auto-grant).
- В клиенте только anon/publishable key. `service_role` — никогда (ни в коде, ни в `.env`, ни в CI).
- `auth.uid()` в политиках оборачивать: `(select auth.uid())` — так Postgres кэширует значение (производительность).
- Владельца строки ставит БД: `created_by uuid not null default auth.uid()` + `with check (created_by = (select auth.uid()))`.
- Миграции: `supabase/migrations/<YYYYMMDDHHMMSS>_<name>.sql`, только вперёд, без правки уже применённых.

## Модель «двое»
Signups отключаются после регистрации обоих → `authenticated` = только мы двое. Поэтому общие сущности (trips, places, bucket_items, profiles на чтение) читают и пишут все authenticated; личные (wishlist) — по владельцу.

```sql
-- общий доступ
create policy "auth read"   on public.trips for select to authenticated using (true);
create policy "auth insert" on public.trips for insert to authenticated with check (created_by = (select auth.uid()));
create policy "auth update" on public.trips for update to authenticated using (true) with check (true);
create policy "auth delete" on public.trips for delete to authenticated using (true);
```

## Вишлист и скрытая бронь (ключевое)
- `wishlist_items`: читают все authenticated (видеть список партнёра); insert/update/delete — только `owner_id = (select auth.uid())`.
- `reservations`:
  - SELECT: только `reserved_by = (select auth.uid())`. Владелец item физически не может прочитать бронь.
  - INSERT: `reserved_by = auth.uid()` И item не принадлежит мне:
    ```sql
    with check (
      reserved_by = (select auth.uid())
      and not exists (select 1 from public.wishlist_items w
                      where w.id = item_id and w.owner_id = (select auth.uid()))
    )
    ```
  - DELETE: только `reserved_by = auth.uid()`. UPDATE не нужен.
  - `unique (item_id)` — одна бронь на item.
- Ловушки утечки (проверять обязательно):
  - **Никаких** view / функций `security definer` / счётчиков, отдающих факт брони владельцу.
  - Ошибка unique-violation при повторной брони видна только бронирующему (владелец не бронирует своё) — ок.
  - **Realtime**: публиковать `reservations` в `supabase_realtime` можно — Realtime уважает RLS, владелец событий не получит. Проверить тестом.
  - Удаление item каскадит бронь (`on delete cascade`) — владелец ничего не узнаёт, ок.

## Storage: приватный bucket `photos`
```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 1048576, array['image/jpeg','image/webp','image/png']);

create policy "photos read"   on storage.objects for select to authenticated using (bucket_id = 'photos');
create policy "photos insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and owner_id = (select auth.uid())::text);
```
- Путь: `<uid>/<entity>/<uuid>.jpg`. В таблицах храним `photo_path`, не URL.
- Отдача: `createSignedUrl(path, 3600)` (или `createSignedUrls` пачкой). Публичных URL нет.

## Тест доступа от имени пользователя (SQL Editor / psql)
```sql
begin;
set local role authenticated;
select set_config('request.jwt.claims', json_build_object('sub','<UID_A>','role','authenticated')::text, true);
-- запросы от имени A
select * from public.reservations;  -- ожидаем: только брони A
rollback;
```
Обязательный набор тестов (A — владелец, B — партнёр):
1. B бронирует item A → успех. 2. A читает `reservations` → 0 строк. 3. A пытается забронировать свой item → ошибка RLS. 4. B бронирует тот же item второй раз → unique violation. 5. A не может update/delete item B. 6. anon (`set local role anon`) не видит ни одной строки ни в одной таблице. 7. A не может загрузить файл в папку `<UID_B>/`.

Дополнительно — тест через supabase-js с двумя реальными сессиями (anon key + логин), т.к. это тот же путь, что у приложения.
