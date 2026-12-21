-- SecretSanta 2026 · removing people after the draw, and stopping removed people rejoining
--
--  * The host can now remove someone after names are drawn. Names are redrawn automatically for
--    everyone left (or, if fewer than 3 remain, the room goes back to "not drawn yet").
--  * Removed people are recorded in room_bans and can't rejoin that room with the same guest sign-in.
--  * rooms.draw_count counts draws, so the app can tell people when names have been redrawn.

alter table public.rooms add column draw_count int not null default 0;
update public.rooms set draw_count = 1 where status = 'drawn' or drawn_at is not null;

create table public.room_bans (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  banned_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
create index room_bans_user_idx on public.room_bans (user_id);
-- Only the functions below touch this table; nobody can read or change it through the API.
alter table public.room_bans enable row level security;
revoke all on public.room_bans from anon, authenticated;

-- ---------------------------------------------------------------- draw (now counts draws)

create or replace function public.draw_names(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_ids uuid[];
  v_shuffled uuid[];
  v_n int;
  v_ok boolean := false;
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found or v_room.host_user_id is distinct from auth.uid() then raise exception 'Only the host can draw names.'; end if;
  if v_room.status = 'closed' then raise exception 'This room is closed.'; end if;

  select array_agg(id order by id) into v_ids from public.participants where room_id = p_room;
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 3 then raise exception 'You need at least 3 people to draw names.'; end if;

  -- Uniformly random derangement: shuffle until nobody has themselves (about 3 tries on average).
  for attempt in 1..1000 loop
    select array_agg(x order by gen_random_uuid()) into v_shuffled from unnest(v_ids) as x;
    v_ok := true;
    for i in 1..v_n loop
      if v_shuffled[i] = v_ids[i] then v_ok := false; exit; end if;
    end loop;
    exit when v_ok;
  end loop;
  if not v_ok then raise exception 'Could not make a fair draw. Please try again.'; end if;

  delete from public.assignments where room_id = p_room;
  insert into public.assignments (room_id, giver_id, recipient_id)
  select p_room, v_ids[i], v_shuffled[i] from generate_series(1, v_n) as i;
  update public.rooms set status = 'drawn', drawn_at = now(), draw_count = draw_count + 1 where id = p_room;
end $$;

-- ---------------------------------------------------------------- remove (before or after the draw)

-- Return type changes (void → text), so the old function is dropped first.
drop function public.remove_participant(uuid);
create function public.remove_participant(p_participant uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_user uuid;
  v_left int;
begin
  select r.* into v_room from public.rooms r join public.participants p on p.room_id = r.id where p.id = p_participant for update of r;
  if not found or v_room.host_user_id is distinct from auth.uid() then raise exception 'Only the host can do that.'; end if;
  if v_room.status = 'closed' then raise exception 'This room is closed.'; end if;
  if p_participant = v_room.host_participant_id then raise exception 'The host can''t be removed.'; end if;

  select user_id into v_user from public.participants where id = p_participant;
  if v_user is not null then
    insert into public.room_bans (room_id, user_id) values (v_room.id, v_user) on conflict do nothing;
  end if;
  delete from public.participants where id = p_participant;   -- cascades to their wishlist and matches

  if v_room.status <> 'drawn' then return 'removed'; end if;

  select count(*) into v_left from public.participants where room_id = v_room.id;
  if v_left >= 3 then
    perform public.draw_names(v_room.id);   -- same caller (the host), so the host check passes
    return 'redrawn';
  end if;
  -- Too few people left for a draw: back to "not drawn yet".
  delete from public.assignments where room_id = v_room.id;
  update public.rooms set status = 'open', drawn_at = null where id = v_room.id;
  return 'reopened';
end $$;

revoke execute on function public.remove_participant(uuid) from public, anon;
grant execute on function public.remove_participant(uuid) to authenticated;

-- ---------------------------------------------------------------- join (refuses removed people)

create or replace function public.join_room(p_code text, p_name text, p_country text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_room public.rooms;
begin
  if v_uid is null then raise exception 'Please refresh the page and try again.'; end if;
  select * into v_room from public.rooms where code = upper(p_code) for update;
  if not found then raise exception 'We could not find a room with that code.'; end if;

  if exists (select 1 from public.participants where room_id = v_room.id and user_id = v_uid) then
    update public.participants set name = trim(p_name), country = coalesce(trim(p_country), '')
    where room_id = v_room.id and user_id = v_uid;
    return v_room.code;
  end if;

  if exists (select 1 from public.room_bans where room_id = v_room.id and user_id = v_uid) then
    raise exception 'The host removed you from this room, so you can''t join it again.';
  end if;
  if v_room.status = 'closed' then raise exception 'This room has been closed by the host.'; end if;
  if v_room.status = 'drawn' then raise exception 'Names have already been drawn in this room, so it can''t take new people.'; end if;
  if (select count(*) from public.participants where room_id = v_room.id) >= v_room.max_participants then
    raise exception 'This room is full.';
  end if;

  insert into public.participants (room_id, user_id, name, country)
  values (v_room.id, v_uid, trim(p_name), coalesce(trim(p_country), ''));
  return v_room.code;
end $$;
