-- SecretSanta 2026 · personal return codes
--
-- A return link is now short enough to type: the room code plus an 8-character personal code,
-- e.g. XSSHYP + K7QM-2XPA (link: /#/return/XSSHYP-K7QM-2XPA). Someone who lost the link can
-- type both codes on the "Get back in" page.
--
--  * Personal code: 8 symbols from the 32-symbol room-code alphabet = 40 random bits.
--  * Only SHA-256(room code + personal code) is stored, as before.
--  * Guessing is limited: a guest session gets 10 wrong tries per hour (on top of Supabase's
--    per-IP limit on new guest sessions), so trying 2^40 codes is not practical.
--  * Links made before this change (64 hex characters) keep working.

create table public.return_attempts (
  user_id uuid not null,
  at timestamptz not null default now()
);
create index return_attempts_user_at on public.return_attempts (user_id, at);
alter table public.return_attempts enable row level security;
revoke all on public.return_attempts from anon, authenticated;

-- Make (or replace) the caller's return code. Returns e.g. 'XSSHYP-K7QM-2XPA', once.
create or replace function public.create_return_link(p_room uuid)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_me uuid := public.my_participant_id(p_room);
  v_room text;
  v_personal text;
begin
  if v_me is null then raise exception 'You''re not in this room.'; end if;
  select code into v_room from public.rooms where id = p_room;
  loop
    v_personal := public.random_code(4) || public.random_code(4);
    begin
      insert into public.return_tokens (participant_id, token_hash)
      values (v_me, sha256(convert_to(v_room || v_personal, 'UTF8')))
      on conflict (participant_id) do update set token_hash = excluded.token_hash, created_at = now();
      exit;
    exception when unique_violation then
      -- Same code already used in this room (about 1 in a trillion): pick another.
    end;
  end loop;
  return v_room || '-' || substr(v_personal, 1, 4) || '-' || substr(v_personal, 5, 4);
end $$;

-- Use a return code or link: move that place in the room to the caller.
-- Returns the room code, or null if the code is wrong (so the failed try can be counted).
create or replace function public.use_return_link(p_token text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_input text := left(coalesce(p_token, ''), 100);
  v_part public.participants;
  v_room public.rooms;
begin
  if v_uid is null then raise exception 'Please refresh the page and try again.'; end if;

  delete from public.return_attempts where at < now() - interval '1 hour';
  if (select count(*) from public.return_attempts where user_id = v_uid) >= 10 then
    raise exception 'Too many wrong codes. Please wait an hour and try again.';
  end if;

  -- Old links: 64 lowercase hex characters, hashed as-is. New codes: letters and digits only.
  if v_input !~ '^[0-9a-f]{64}$' then
    v_input := upper(regexp_replace(v_input, '[^A-Za-z0-9]', '', 'g'));
  end if;

  select p.* into v_part from public.return_tokens t join public.participants p on p.id = t.participant_id
  where t.token_hash = sha256(convert_to(v_input, 'UTF8'));
  if not found then
    insert into public.return_attempts (user_id) values (v_uid);
    return null;
  end if;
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
