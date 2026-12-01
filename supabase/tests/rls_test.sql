-- Cowishly — access tests (RLS, grants, Storage policies, reservation secrecy).
--
-- Run as the "postgres" role (Supabase SQL Editor or psql with the DB connection string).
-- NOTHING IS PERSISTED: all test data is created inside an inner PL/pgSQL block that ends with
-- a deliberate exception (SQLSTATE 'RLSDN'); this rolls back every change (users, rows, storage
-- objects, role switches) even when the client runs in autocommit mode. Only the session-local
-- temp table with results survives until the end of the session.
--
-- Users: A = wish owner, B = partner. Each user is simulated with
--   set local role authenticated + request.jwt.claims {"sub": <uid>, "role": "authenticated"}.
-- Output: one row per check (PASS/FAIL), row 0 = summary.

drop table if exists pg_temp.rls_results;
create temp table rls_results (
  n        int,
  scenario text,
  expected text,
  actual   text,
  result   text
);

do $test$
declare
  a      uuid := gen_random_uuid();
  b      uuid := gen_random_uuid();
  wa1    uuid; wa2 uuid; wa_got uuid; wb1 uuid;
  ta     uuid; pa uuid; pa2 uuid; ba uuid;
  t2     uuid;
  res    jsonb := '[]'::jsonb;
  act    text;
  n      bigint;
  v      text;
  tbl    text;
  i      int;
begin
  begin -- ===== inner block: everything here is rolled back at the end =====

  -- ---------- setup: two users in auth.users (profiles come from the trigger) ----------
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  values
    (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'rls-test-a@example.invalid', '{"display_name":"Тест А"}'::jsonb, now(), now()),
    (b, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
        'rls-test-b@example.invalid', '{}'::jsonb, now(), now());

  select display_name into v from public.profiles where id = a;
  res := res || jsonb_build_array(jsonb_build_array('Профиль A создан триггером (имя из metadata)', 'Тест А', coalesce(v, 'нет строки'), v = 'Тест А'));
  select display_name into v from public.profiles where id = b;
  res := res || jsonb_build_array(jsonb_build_array('Профиль B создан триггером (fallback из email)', 'rls-test-b', coalesce(v, 'нет строки'), v = 'rls-test-b'));

  -- ---------- data as A ----------
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into public.wishlist_items (title, priority) values ('A: wish 1', 3) returning id into wa1;
  insert into public.wishlist_items (title) values ('A: wish 2') returning id into wa2;
  insert into public.wishlist_items (title, status) values ('A: got', 'got') returning id into wa_got;
  insert into public.trips (country, city) values ('Япония', 'Токио') returning id into ta;
  insert into public.places (trip_id, title, category) values (ta, 'A: place', 'food') returning id into pa;
  insert into public.places (trip_id, title, category) values (ta, 'A: place 2', 'view') returning id into pa2;
  insert into public.bucket_items (title, category) values ('A: bucket', 'movie') returning id into ba;

  -- ---------- data as B ----------
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  insert into public.wishlist_items (title) values ('B: wish 1') returning id into wb1;

  -- ===== 1. B reserves A's item -> success =====
  begin
    insert into public.reservations (item_id) values (wa1);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate || ' ' || sqlerrm;
  end;
  res := res || jsonb_build_array(jsonb_build_array('1. B бронирует желание A', 'ok', act, act = 'ok'));

  select count(*) into n from public.reservations;
  res := res || jsonb_build_array(jsonb_build_array('1b. B видит свою бронь', '1 строка', n || ' строк', n = 1));

  -- ===== 2. A reads reservations -> 0 rows =====
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.reservations;
  res := res || jsonb_build_array(jsonb_build_array('2. A читает reservations (все)', '0 строк', n || ' строк', n = 0));
  select count(*) into n from public.reservations where item_id = wa1;
  res := res || jsonb_build_array(jsonb_build_array('2b. A читает reservations по своему item', '0 строк', n || ' строк', n = 0));

  -- ===== 3. A reserves own item -> RLS error =====
  begin
    insert into public.reservations (item_id) values (wa2);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('3. A бронирует своё (свободное) желание', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    insert into public.reservations (item_id) values (wa1);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('3b. A бронирует своё уже забронированное (утечка через 23505?)', 'ERR 42501 (как у свободного)', act, act = 'ERR 42501'));

  begin
    delete from public.reservations where item_id = wa1;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('3c. A удаляет бронь своего желания', 'rows=0', act, act = 'rows=0'));

  begin
    update public.reservations set reserved_by = a where item_id = wa1;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('3d. A делает UPDATE reservations', 'ERR 42501', act, act = 'ERR 42501'));

  -- ===== 4. B reserves the same item again -> unique violation =====
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin
    insert into public.reservations (item_id) values (wa1);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('4. B бронирует тот же item повторно', 'ERR 23505', act, act = 'ERR 23505'));

  begin
    insert into public.reservations (item_id) values (wa_got);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('4b. B бронирует желание A со статусом got', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    insert into public.reservations (item_id, reserved_by) values (wa2, a);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('4c. B создаёт бронь от имени A', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    update public.reservations set item_id = wa2 where item_id = wa1;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('4d. B делает UPDATE своей брони', 'ERR 42501', act, act = 'ERR 42501'));

  select count(*) into n from public.reservations where item_id = wa1;
  res := res || jsonb_build_array(jsonb_build_array('4e. Бронь B цела после попыток A', '1 строка', n || ' строк', n = 1));

  -- ===== 5. A cannot update/delete B's item =====
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin
    update public.wishlist_items set title = 'hacked' where id = wb1;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5. A обновляет желание B', 'rows=0', act, act = 'rows=0'));

  begin
    delete from public.wishlist_items where id = wb1;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5b. A удаляет желание B', 'rows=0', act, act = 'rows=0'));

  select count(*) into n from public.wishlist_items where id = wb1 and title = 'B: wish 1';
  res := res || jsonb_build_array(jsonb_build_array('5c. A видит желание B неизменным', '1 строка', n || ' строк', n = 1));

  begin
    insert into public.wishlist_items (title, owner_id) values ('A as B', b);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5d. A добавляет желание в список B', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    update public.wishlist_items set owner_id = b where id = wa2;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5e. A передаёт своё желание B (owner_id)', 'ERR 42501', act, act = 'ERR 42501'));

  -- id change: same error for reserved and free item (no FK-error leak)
  begin
    update public.wishlist_items set id = gen_random_uuid() where id = wa1;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  v := act;
  begin
    update public.wishlist_items set id = gen_random_uuid() where id = wa2;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5f. A меняет id своего желания: заброн. / свободное', 'ERR 42501 / ERR 42501', v || ' / ' || act, v = 'ERR 42501' and act = 'ERR 42501'));

  begin
    update public.wishlist_items set status = 'got' where id = wa1;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5g. A отмечает своё заброн. желание «получил»', 'rows=1', act, act = 'rows=1'));

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.reservations where item_id = wa1;
  res := res || jsonb_build_array(jsonb_build_array('5h. Бронь B сохраняется после got', '1 строка', n || ' строк', n = 1));

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin
    delete from public.wishlist_items where id = wa1;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('5i. A удаляет своё заброн. желание (без ошибки)', 'rows=1', act, act = 'rows=1'));

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.reservations;
  res := res || jsonb_build_array(jsonb_build_array('5j. Бронь B удалена каскадом', '0 строк', n || ' строк', n = 0));

  -- ===== shared tables: partner may edit/delete (trips, places, bucket_items) =====
  begin
    update public.trips set city = 'Киото' where id = ta;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S1. B обновляет поездку A', 'rows=1', act, act = 'rows=1'));

  begin
    update public.places set status = 'visited', rating = 5 where id = pa;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S2. B обновляет место A', 'rows=1', act, act = 'rows=1'));

  begin
    update public.bucket_items set status = 'done' where id = ba;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S3. B обновляет план A (status done)', 'rows=1', act, act = 'rows=1'));

  select case when done_at is not null then 'done_at set' else 'done_at null' end into act from public.bucket_items where id = ba;
  res := res || jsonb_build_array(jsonb_build_array('S3b. done_at проставлен триггером', 'done_at set', coalesce(act, 'нет строки'), act = 'done_at set'));

  begin
    update public.bucket_items set status = 'want' where id = ba;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  select case when done_at is null then 'done_at null' else 'done_at set' end into v from public.bucket_items where id = ba;
  res := res || jsonb_build_array(jsonb_build_array('S3c. возврат в want очищает done_at', 'ok, done_at null', act || ', ' || coalesce(v, '?'), act = 'ok' and v = 'done_at null'));

  begin
    delete from public.places where id = pa2;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S4. B удаляет место A', 'rows=1', act, act = 'rows=1'));

  begin
    delete from public.bucket_items where id = ba;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S5. B удаляет план A', 'rows=1', act, act = 'rows=1'));

  begin
    insert into public.trips (country, city, created_by) values ('X', 'Y', a);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S6. B создаёт поездку от имени A', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    update public.trips set created_by = b where id = ta;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('S7. B меняет автора поездки (created_by)', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    delete from public.trips where id = ta;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  select count(*) into n from public.places where trip_id = ta;
  res := res || jsonb_build_array(jsonb_build_array('S8. B удаляет поездку A, места каскадом', 'rows=1, мест 0', act || ', мест ' || n, act = 'rows=1' and n = 0));

  -- ===== profiles =====
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  select count(*) into n from public.profiles where id in (a, b);
  res := res || jsonb_build_array(jsonb_build_array('P1. A читает оба профиля', '2 строки', n || ' строк', n = 2));

  begin
    update public.profiles set display_name = 'hacked' where id = b;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P2. A редактирует профиль B', 'rows=0', act, act = 'rows=0'));

  begin
    update public.profiles set display_name = 'Бекзат', avatar_path = a::text || '/avatar/x.jpg' where id = a;
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P3. A редактирует свой профиль (имя, аватар)', 'rows=1', act, act = 'rows=1'));

  begin
    update public.profiles set email = 'x@example.invalid' where id = a;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P4. A меняет email в своём профиле', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    update public.profiles set avatar_path = b::text || '/avatar/x.jpg' where id = a;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P5. A ставит аватар из папки B', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.profiles (id, display_name) values (gen_random_uuid(), 'x');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P6. A вставляет профиль', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    delete from public.profiles where id = a;
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('P7. A удаляет свой профиль', 'ERR 42501', act, act = 'ERR 42501'));

  -- ===== data constraints =====
  begin
    insert into public.trips (country, city, date_from, date_to) values ('X', 'Y', '2027-03-20', '2027-03-12');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C1. date_to < date_from', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.trips (country, city) values ('X', '   ');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C2. пустой город', 'ERR 23514', act, act = 'ERR 23514'));

  insert into public.trips (country, city) values ('Грузия', 'Тбилиси') returning id into t2;

  begin
    insert into public.places (trip_id, title, category, status, rating) values (t2, 'x', 'food', 'visited', 6);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C3. rating = 6', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.places (trip_id, title, category, status, rating) values (t2, 'x', 'food', 'want', 4) returning rating::text into v;
    act := 'ok, rating=' || coalesce(v, 'null');
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C4. rating при status=want обнуляется', 'ok, rating=null', act, act = 'ok, rating=null'));

  begin
    insert into public.places (trip_id, title, category) values (t2, 'x', 'shop');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C5. неизвестная категория места', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.wishlist_items (title, price_kzt) values ('x', -1);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C6. price_kzt < 0', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.wishlist_items (title, priority) values ('x', 4);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C7. priority = 4', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.wishlist_items (title, url) values ('x', 'javascript:alert(1)');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C8. url javascript:', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.wishlist_items (title) values ('   ');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C9. пустое название желания', 'ERR 23514', act, act = 'ERR 23514'));

  begin
    insert into public.wishlist_items (title, photo_path) values ('x', b::text || '/wish/x.jpg');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('C10. фото желания из чужой папки', 'ERR 23514', act, act = 'ERR 23514'));

  -- ===== 7. Storage =====
  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('photos', b::text || '/wish/evil.jpg', a::text);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('7. A загружает файл в папку B', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('photos', 'wish/no-folder.jpg', a::text);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('7b. A загружает файл вне своей папки', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('photos', a::text || '/wish/ok.jpg', a::text);
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate || ' ' || sqlerrm;
  end;
  res := res || jsonb_build_array(jsonb_build_array('7c. A загружает файл в свою папку', 'ok', act, act = 'ok'));

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from storage.objects where bucket_id = 'photos' and name = a::text || '/wish/ok.jpg';
  res := res || jsonb_build_array(jsonb_build_array('7d. B читает файл A', '1 строка', n || ' строк', n = 1));

  begin
    update storage.objects set name = b::text || '/wish/stolen.jpg' where bucket_id = 'photos' and name = a::text || '/wish/ok.jpg';
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('7e. B переименовывает файл A', 'rows=0', act, act = 'rows=0'));

  begin
    delete from storage.objects where bucket_id = 'photos' and name = a::text || '/wish/ok.jpg';
    get diagnostics n = row_count;
    act := 'rows=' || n;
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('7f. B удаляет файл A', 'rows=0 или ERR 42501', act, act in ('rows=0', 'ERR 42501')));

  -- ===== 6. anon sees nothing =====
  perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  set local role anon;
  i := 0;
  foreach tbl in array array['profiles', 'wishlist_items', 'reservations', 'trips', 'places', 'bucket_items'] loop
    begin
      execute format('select count(*) from public.%I', tbl) into n;
      act := n || ' строк';
      if n = 0 then i := i + 1; end if;
    exception when insufficient_privilege then
      act := 'ERR 42501';
      i := i + 1;
    end;
    res := res || jsonb_build_array(jsonb_build_array('6. anon читает ' || tbl, 'ERR 42501 или 0 строк', act, act in ('ERR 42501', '0 строк')));
  end loop;

  begin
    insert into public.trips (country, city) values ('X', 'Y');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('6b. anon создаёт поездку', 'ERR 42501', act, act = 'ERR 42501'));

  begin
    select count(*) into n from storage.objects where bucket_id = 'photos';
    act := n || ' строк';
  exception when insufficient_privilege then act := 'ERR 42501';
  end;
  res := res || jsonb_build_array(jsonb_build_array('6c. anon читает storage.objects (photos)', 'ERR 42501 или 0 строк', act, act in ('ERR 42501', '0 строк')));

  begin
    insert into storage.objects (bucket_id, name) values ('photos', 'anon/x.jpg');
    act := 'ok';
  exception when others then act := 'ERR ' || sqlstate;
  end;
  res := res || jsonb_build_array(jsonb_build_array('6d. anon загружает файл', 'ERR 42501', act, act = 'ERR 42501'));

  -- ===== catalog checks (leak surfaces), as postgres =====
  reset role;

  select count(*) into n
  from pg_class c join pg_namespace ns on ns.oid = c.relnamespace
  where ns.nspname = 'public'
    and c.relname in ('profiles', 'wishlist_items', 'reservations', 'trips', 'places', 'bucket_items')
    and c.relrowsecurity;
  res := res || jsonb_build_array(jsonb_build_array('K1. RLS включён на всех 6 таблицах', '6', n::text, n = 6));

  select count(*) into n
  from unnest(array['profiles', 'wishlist_items', 'reservations', 'trips', 'places', 'bucket_items']) t
  where has_table_privilege('anon', 'public.' || t, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER');
  res := res || jsonb_build_array(jsonb_build_array('K2. у anon нет привилегий на таблицы', '0 таблиц', n || ' таблиц', n = 0));

  select count(*) into n
  from unnest(array['profiles', 'wishlist_items', 'reservations', 'trips', 'places', 'bucket_items']) t
  where has_table_privilege('authenticated', 'public.' || t, 'TRUNCATE,REFERENCES,TRIGGER');
  res := res || jsonb_build_array(jsonb_build_array('K3. у authenticated нет TRUNCATE/REFERENCES/TRIGGER', '0 таблиц', n || ' таблиц', n = 0));

  select count(*) into n
  from pg_depend d
  join pg_rewrite r on r.oid = d.objid
  where d.classid = 'pg_rewrite'::regclass
    and d.refobjid = 'public.reservations'::regclass
    and r.ev_class <> 'public.reservations'::regclass;
  res := res || jsonb_build_array(jsonb_build_array('K4. нет view, читающих reservations', '0', n::text, n = 0));

  select coalesce(string_agg(p.proname, ',' order by p.proname), '') into v
  from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
  where ns.nspname = 'public' and p.prosecdef
    -- rls_auto_enable: platform event-trigger function for Supabase "auto-RLS" (not ours, returns event_trigger, cannot be called by clients)
    and p.proname <> 'rls_auto_enable';
  res := res || jsonb_build_array(jsonb_build_array('K5. security definer функции в public', 'handle_new_user,handle_user_email_change', v, v = 'handle_new_user,handle_user_email_change'));

  select count(*) into n
  from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
  where ns.nspname = 'public' and p.prosrc ilike '%reservations%';
  res := res || jsonb_build_array(jsonb_build_array('K6. функции в public, упоминающие reservations', '0', n::text, n = 0));

  select count(*) into n from pg_publication_tables
  where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'reservations';
  res := res || jsonb_build_array(jsonb_build_array('K7. reservations НЕ в supabase_realtime', '0', n::text, n = 0));

  select count(*) into n from pg_publication_tables
  where pubname = 'supabase_realtime' and schemaname = 'public'
    and tablename in ('profiles', 'wishlist_items', 'trips', 'places', 'bucket_items');
  res := res || jsonb_build_array(jsonb_build_array('K8. 5 таблиц в supabase_realtime', '5', n::text, n = 5));

  select count(*) into n from storage.buckets
  where id = 'photos' and not public and file_size_limit = 1048576
    and allowed_mime_types @> array['image/jpeg', 'image/webp', 'image/png']
    and cardinality(allowed_mime_types) = 3;
  res := res || jsonb_build_array(jsonb_build_array('K9. bucket photos приватный, 1 MB, jpeg/webp/png', '1', n::text, n = 1));

  -- roll back everything done above
  raise exception using errcode = 'RLSDN', message = 'rls test rollback';

  exception when sqlstate 'RLSDN' then
    null; -- expected: all test data rolled back
  end;

  insert into rls_results (n, scenario, expected, actual, result)
  select (x.ord)::int, x.e ->> 0, x.e ->> 1, x.e ->> 2,
         case when (x.e ->> 3)::boolean then 'PASS' else 'FAIL' end
  from jsonb_array_elements(res) with ordinality as x(e, ord);

  insert into rls_results (n, scenario, expected, actual, result)
  select 0, 'ИТОГО', 'все PASS',
         count(*) filter (where result = 'PASS') || ' PASS / ' || count(*) filter (where result = 'FAIL') || ' FAIL',
         case when count(*) filter (where result = 'FAIL') = 0 and count(*) > 0 then 'PASS' else 'FAIL' end
  from rls_results;

  for v in select format('%s  #%s  %s | ожидание: %s | факт: %s', rr.result, rr.n, rr.scenario, rr.expected, rr.actual)
           from rls_results rr order by rr.n loop
    raise notice '%', v;
  end loop;
end
$test$;

select n, result, scenario, expected, actual from rls_results order by n;
