-- SecretSanta 2026 · data deletion and retention
--
-- Data minimisation / storage limitation (UK GDPR Art. 5(1)(c),(e); Sri Lanka PDPA s.7, s.8):
--  * Hosts can permanently delete their room and everything in it, at any time.
--  * A daily job deletes rooms 60 days after their exchange date, any room older than
--    12 months, and guest sign-ins that are not in any room after 7 days.

-- ---------------------------------------------------------------- host deletes a room

create function public.delete_room(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.rooms where id = p_room and host_user_id = auth.uid()) then
    raise exception 'Only the host can do that.';
  end if;
  -- Cascades to participants, assignments, wishlists, profiles, messages and message authors.
  delete from public.rooms where id = p_room;
end $$;

revoke execute on function public.delete_room(uuid) from public, anon;
grant execute on function public.delete_room(uuid) to authenticated;

-- ---------------------------------------------------------------- retention

create function public.run_retention()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_rooms int := 0;
  v_users int := 0;
begin
  delete from public.rooms
  where event_date < current_date - 60
     or created_at < now() - interval '12 months';
  get diagnostics v_rooms = row_count;

  -- Guest sign-ins with no room left (anonymous accounts only; never touches real accounts).
  begin
    delete from auth.users u
    where u.is_anonymous
      and u.created_at < now() - interval '7 days'
      and not exists (select 1 from public.participants p where p.user_id = u.id);
    get diagnostics v_users = row_count;
  exception when others then
    raise warning 'retention: could not clean up guest sign-ins: %', sqlerrm;
  end;

  return jsonb_build_object('rooms_deleted', v_rooms, 'guests_deleted', v_users, 'ran_at', now());
end $$;

-- Only the scheduler (database owner) may run it; never callable from the website.
revoke execute on function public.run_retention() from public, anon, authenticated;

-- Schedule it daily at 03:17 UTC where pg_cron is available (it is on Supabase).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron with schema pg_catalog;
    perform cron.schedule('secretsanta-retention', '17 3 * * *', 'select public.run_retention()');
  end if;
end $$;

-- ---------------------------------------------------------------- advisor follow-ups

-- Supabase's "auto-enable RLS" event-trigger helper lives in public; nobody needs to call it
-- through the API (event triggers don't need EXECUTE to fire).
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'rls_auto_enable' and p.pronargs = 0) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end $$;

-- Evaluate auth.uid() once per query, not once per row.
drop policy "authors read their own anonymous messages" on public.message_authors;
create policy "authors read their own anonymous messages" on public.message_authors
  for select to authenticated
  using (participant_id in (select id from public.participants where user_id = (select auth.uid())));

-- Indexes for foreign keys (faster deletes and cascades).
create index if not exists assignments_giver_idx on public.assignments (giver_id);
create index if not exists assignments_recipient_idx on public.assignments (recipient_id);
create index if not exists message_authors_participant_idx on public.message_authors (participant_id);
create index if not exists messages_author_idx on public.messages (author_id);
create index if not exists rooms_host_user_idx on public.rooms (host_user_id);
create index if not exists rooms_host_participant_idx on public.rooms (host_participant_id);
create index if not exists wishlist_items_participant_idx on public.wishlist_items (participant_id);
create index if not exists wishlist_profiles_room_idx on public.wishlist_profiles (room_id);
