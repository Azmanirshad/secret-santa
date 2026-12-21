-- SecretSanta 2026 · return links
--
-- There are no accounts, so a guest is tied to the browser they joined from. A return link
-- lets them get back in from any device or browser: opening it moves their place in the room
-- (name, match, wishlist, chat) to the guest sign-in of the browser that opened it.
--
--  * Each participant has at most one link. Making a new one replaces (and disables) the old one.
--  * Only a SHA-256 hash of the link's secret is stored.
--  * The link keeps working, so they can move back and forth between devices. Whichever browser
--    opened it last has the place; the previous browser loses access to that room.

create table public.return_tokens (
  participant_id uuid primary key references public.participants (id) on delete cascade,
  token_hash bytea not null unique,
  created_at timestamptz not null default now()
);
alter table public.return_tokens enable row level security;
revoke all on public.return_tokens from anon, authenticated;

-- Make (or replace) the caller's return link for a room. Returns the secret once.
create function public.create_return_link(p_room uuid)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me uuid := public.my_participant_id(p_room);
  v_token text;
begin
  if v_me is null then raise exception 'You''re not in this room.'; end if;
  -- 2 × gen_random_uuid() = 244 random bits from the server's secure random generator.
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.return_tokens (participant_id, token_hash) values (v_me, sha256(convert_to(v_token, 'UTF8')))
  on conflict (participant_id) do update set token_hash = excluded.token_hash, created_at = now();
  return v_token;
end $$;

-- Open a return link: move that place in the room to the caller. Returns the room code.
create function public.use_return_link(p_token text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_part public.participants;
  v_room public.rooms;
begin
  if v_uid is null then raise exception 'Please refresh the page and try again.'; end if;
  select p.* into v_part from public.return_tokens t join public.participants p on p.id = t.participant_id
  where t.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8'));
  if not found then raise exception 'This return link doesn''t work any more. Ask for a new one, or join with the room code.'; end if;
  select * into v_room from public.rooms where id = v_part.room_id for update;

  if v_part.user_id = v_uid then return v_room.code; end if;   -- already here
  if exists (select 1 from public.participants where room_id = v_part.room_id and user_id = v_uid) then
    raise exception 'This browser is already in that room as someone else. Open the link in another browser, or ask the host to remove the extra entry.';
  end if;

  update public.participants set user_id = v_uid where id = v_part.id;
  if v_room.host_participant_id = v_part.id then
    update public.rooms set host_user_id = v_uid where id = v_room.id;
  end if;
  return v_room.code;
end $$;

revoke execute on function public.create_return_link(uuid) from public, anon;
grant execute on function public.create_return_link(uuid) to authenticated;
revoke execute on function public.use_return_link(text) from public, anon;
grant execute on function public.use_return_link(text) to authenticated;
