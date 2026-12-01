-- Cowishly — Realtime (postgres_changes) for partner updates without reload.
--
-- public.reservations is intentionally NOT published:
-- Supabase Realtime cannot apply RLS to DELETE events (the row no longer exists), so every
-- subscriber of the table receives DELETE events (primary key only). If the wish owner deletes
-- a wish, the cascade-deleted reservation would emit a DELETE event to the owner and reveal that
-- the wish had been reserved. The reserving partner changes reservations only from their own
-- device, so the app refetches after its own insert/delete instead.

alter publication supabase_realtime add table
  public.profiles,
  public.wishlist_items,
  public.trips,
  public.places,
  public.bucket_items;
