-- Cowishly — core schema: profiles, wishlist_items, reservations, trips, places, bucket_items.
-- RLS is enabled on every table in this same migration. Policies are only "to authenticated".
-- Privileges are explicit (least privilege): auto-grant is overridden by revoke + precise grants.
--
-- Values (UI maps them to Russian):
--   wishlist_items.status : want | got
--   trips.status          : dream | plan | visited
--   places.status         : want | visited
--   places.category       : food | view | activity | hotel | shopping
--   bucket_items.category : restaurant | movie | experience | other
--   bucket_items.status   : want | done
--
-- RESERVATION SECRECY (owner of a wish must never learn that it is reserved):
--   * reservations SELECT/DELETE only where reserved_by = auth.uid(); no UPDATE.
--   * no views, no security definer functions, no counters that read reservations.
--   * wishlist_items.id is not updatable (column grants) -> an owner can't trigger an FK error
--     that would reveal an existing reservation.
--   * deleting a wish cascades to its reservation (FK actions bypass RLS) -> no error for owner.
--   * owner changing status to 'got' keeps the reservation untouched (owner sees nothing).
--   * reservations is NOT added to the Realtime publication (see realtime migration).

------------------------------------------------------------------------------------------------
-- Helpers
------------------------------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

------------------------------------------------------------------------------------------------
-- profiles
------------------------------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
               check (char_length(btrim(display_name)) >= 1 and char_length(display_name) <= 30),
  avatar_path  text
               check (avatar_path is null
                      or (char_length(avatar_path) <= 512 and avatar_path like id::text || '/%')),
  email        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

comment on column public.profiles.avatar_path is 'Storage path in bucket photos: <uid>/avatar/<uuid>.jpg (not a URL)';
comment on column public.profiles.email is 'Copied from auth.users by trigger; read-only for clients';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create policy "profiles: read for authenticated"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles: update own"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
-- No INSERT / DELETE policies: rows are created by trigger, deleted by cascade from auth.users.

-- Auto-create profile on sign up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, email)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(btrim(split_part(coalesce(new.email, ''), '@', 1)), ''),
        'Без имени'
      ),
      30
    ),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep profiles.email in sync if the email changes in Auth.
create or replace function public.handle_user_email_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

revoke all on function public.handle_user_email_change() from public, anon, authenticated;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.handle_user_email_change();

------------------------------------------------------------------------------------------------
-- wishlist_items (personal: everyone reads, only owner writes)
------------------------------------------------------------------------------------------------
create table public.wishlist_items (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  url         text check (url is null or (char_length(url) <= 2048 and url ~* '^https?://[^[:space:]]+$')),
  price_kzt   integer check (price_kzt is null or price_kzt >= 0),
  photo_path  text check (photo_path is null
                          or (char_length(photo_path) <= 512 and photo_path like owner_id::text || '/%')),
  priority    smallint not null default 2 check (priority between 1 and 3),
  status      text not null default 'want' check (status in ('want', 'got')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.wishlist_items enable row level security;

create index wishlist_items_owner_id_idx on public.wishlist_items (owner_id);

create trigger wishlist_items_set_updated_at
  before update on public.wishlist_items
  for each row execute function public.set_updated_at();

create policy "wishlist: read for authenticated"
  on public.wishlist_items for select to authenticated
  using (true);

create policy "wishlist: insert own"
  on public.wishlist_items for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "wishlist: update own"
  on public.wishlist_items for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "wishlist: delete own"
  on public.wishlist_items for delete to authenticated
  using (owner_id = (select auth.uid()));

------------------------------------------------------------------------------------------------
-- reservations (hidden from the wish owner)
------------------------------------------------------------------------------------------------
create table public.reservations (
  id          uuid primary key default gen_random_uuid(),
  item_id     uuid not null references public.wishlist_items (id) on delete cascade,
  reserved_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  constraint reservations_item_id_key unique (item_id)
);

alter table public.reservations enable row level security;

create index reservations_reserved_by_idx on public.reservations (reserved_by);

create policy "reservations: read own"
  on public.reservations for select to authenticated
  using (reserved_by = (select auth.uid()));

create policy "reservations: insert for someone else's wish"
  on public.reservations for insert to authenticated
  with check (
    reserved_by = (select auth.uid())
    and exists (
      select 1
      from public.wishlist_items w
      where w.id = item_id
        and w.owner_id <> (select auth.uid())
        and w.status = 'want'
    )
  );

create policy "reservations: delete own"
  on public.reservations for delete to authenticated
  using (reserved_by = (select auth.uid()));
-- No UPDATE policy on purpose.

------------------------------------------------------------------------------------------------
-- trips (shared)
------------------------------------------------------------------------------------------------
create table public.trips (
  id          uuid primary key default gen_random_uuid(),
  country     text not null check (char_length(btrim(country)) between 1 and 100),
  city        text not null check (char_length(btrim(city)) between 1 and 100),
  status      text not null default 'dream' check (status in ('dream', 'plan', 'visited')),
  date_from   date,
  date_to     date,
  cover_path  text check (cover_path is null or char_length(cover_path) <= 512),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint trips_dates_order check (date_from is null or date_to is null or date_to >= date_from)
);

alter table public.trips enable row level security;

create index trips_created_by_idx on public.trips (created_by);

create trigger trips_set_updated_at
  before update on public.trips
  for each row execute function public.set_updated_at();

create policy "trips: read for authenticated"
  on public.trips for select to authenticated using (true);
create policy "trips: insert as self"
  on public.trips for insert to authenticated with check (created_by = (select auth.uid()));
create policy "trips: update for authenticated"
  on public.trips for update to authenticated using (true) with check (true);
create policy "trips: delete for authenticated"
  on public.trips for delete to authenticated using (true);

------------------------------------------------------------------------------------------------
-- places (shared, belong to a trip)
------------------------------------------------------------------------------------------------
create table public.places (
  id          uuid primary key default gen_random_uuid(),
  trip_id     uuid not null references public.trips (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  category    text not null check (category in ('food', 'view', 'activity', 'hotel', 'shopping')),
  url         text check (url is null or (char_length(url) <= 2048 and url ~* '^https?://[^[:space:]]+$')),
  note        text check (note is null or char_length(note) <= 2000),
  photo_path  text check (photo_path is null or char_length(photo_path) <= 512),
  status      text not null default 'want' check (status in ('want', 'visited')),
  rating      smallint check (rating between 1 and 5),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint places_rating_only_visited check (rating is null or status = 'visited')
);

alter table public.places enable row level security;

create index places_trip_id_idx on public.places (trip_id);
create index places_created_by_idx on public.places (created_by);

-- Switching a place back to 'want' clears its rating instead of failing the CHECK.
create or replace function public.places_normalize()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status <> 'visited' then
    new.rating := null;
  end if;
  return new;
end;
$$;

revoke all on function public.places_normalize() from public, anon, authenticated;

create trigger places_normalize
  before insert or update on public.places
  for each row execute function public.places_normalize();

create trigger places_set_updated_at
  before update on public.places
  for each row execute function public.set_updated_at();

create policy "places: read for authenticated"
  on public.places for select to authenticated using (true);
create policy "places: insert as self"
  on public.places for insert to authenticated with check (created_by = (select auth.uid()));
create policy "places: update for authenticated"
  on public.places for update to authenticated using (true) with check (true);
create policy "places: delete for authenticated"
  on public.places for delete to authenticated using (true);

------------------------------------------------------------------------------------------------
-- bucket_items (shared "Вместе")
------------------------------------------------------------------------------------------------
create table public.bucket_items (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  category    text not null check (category in ('restaurant', 'movie', 'experience', 'other')),
  note        text check (note is null or char_length(note) <= 2000),
  status      text not null default 'want' check (status in ('want', 'done')),
  done_at     timestamptz,
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint bucket_items_done_at_consistent check ((status = 'done') = (done_at is not null))
);

alter table public.bucket_items enable row level security;

create index bucket_items_created_by_idx on public.bucket_items (created_by);

-- done_at is managed by the DB: set when status becomes 'done', cleared when back to 'want'.
create or replace function public.bucket_items_set_done_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'done' then
    if tg_op = 'UPDATE' and old.status = 'done' and old.done_at is not null then
      new.done_at := old.done_at;
    else
      new.done_at := now();
    end if;
  else
    new.done_at := null;
  end if;
  return new;
end;
$$;

revoke all on function public.bucket_items_set_done_at() from public, anon, authenticated;

create trigger bucket_items_set_done_at
  before insert or update on public.bucket_items
  for each row execute function public.bucket_items_set_done_at();

create trigger bucket_items_set_updated_at
  before update on public.bucket_items
  for each row execute function public.set_updated_at();

create policy "bucket: read for authenticated"
  on public.bucket_items for select to authenticated using (true);
create policy "bucket: insert as self"
  on public.bucket_items for insert to authenticated with check (created_by = (select auth.uid()));
create policy "bucket: update for authenticated"
  on public.bucket_items for update to authenticated using (true) with check (true);
create policy "bucket: delete for authenticated"
  on public.bucket_items for delete to authenticated using (true);

------------------------------------------------------------------------------------------------
-- Privileges: nothing for anon; precise grants for authenticated.
-- Column-level UPDATE grants: ids, owners, timestamps and done_at/email are not client-writable.
------------------------------------------------------------------------------------------------
revoke all on table
  public.profiles, public.wishlist_items, public.reservations,
  public.trips, public.places, public.bucket_items
from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;

grant select, insert, delete on public.wishlist_items to authenticated;
grant update (title, url, price_kzt, photo_path, priority, status) on public.wishlist_items to authenticated;

grant select, insert, delete on public.reservations to authenticated;

grant select, insert, delete on public.trips to authenticated;
grant update (country, city, status, date_from, date_to, cover_path) on public.trips to authenticated;

grant select, insert, delete on public.places to authenticated;
grant update (title, category, url, note, photo_path, status, rating) on public.places to authenticated;

grant select, insert, delete on public.bucket_items to authenticated;
grant update (title, category, note, status) on public.bucket_items to authenticated;
