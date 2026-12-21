-- SecretSanta 2026 · Stage 3 schema
-- Run once in the Supabase SQL Editor (or with `supabase db push`).
--
-- Privacy model
--  * Everyone signs in as an anonymous guest (Supabase anonymous auth); auth.uid() identifies the browser.
--  * Row Level Security is on for every table. Clients can only READ through policies; almost every
--    WRITE goes through the security-definer functions below, which check permissions themselves.
--  * assignments: each person can read only their own row. Nobody (including the host) can list matches.
--  * messages: anonymous messages are stored without an author. Who wrote them is kept in
--    message_authors, which only the author can read.
--  * wishlists: readable only by their owner and by the person who drew them.

-- ---------------------------------------------------------------- tables

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{4,12}$'),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 300),
  event_date date not null,
  budget numeric(10, 2) not null default 0 check (budget >= 0 and budget <= 100000),
  currency text not null default 'GBP' check (currency ~ '^[A-Z]{3}$'),
  max_participants int not null default 20 check (max_participants between 3 and 100),
  host_user_id uuid not null references auth.users (id) on delete cascade,
  host_participant_id uuid,
  status text not null default 'open' check (status in ('open', 'drawn', 'closed')),
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade, -- null only for sample friends
  name text not null check (char_length(name) between 1 and 40),
  country text not null default '' check (char_length(country) <= 60),
  is_sample boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (room_id, user_id)
);
create index participants_user_idx on public.participants (user_id);
create index participants_room_idx on public.participants (room_id);

alter table public.rooms
  add constraint rooms_host_participant_fk
  foreign key (host_participant_id) references public.participants (id) on delete set null;

create table public.assignments (
  room_id uuid not null references public.rooms (id) on delete cascade,
  giver_id uuid not null references public.participants (id) on delete cascade,
  recipient_id uuid not null references public.participants (id) on delete cascade,
  primary key (room_id, giver_id),
  unique (room_id, recipient_id),
  check (giver_id <> recipient_id)
);

create table public.wishlist_profiles (
  participant_id uuid primary key references public.participants (id) on delete cascade,
  room_id uuid not null references public.rooms (id) on delete cascade,
  interests text not null default '' check (char_length(interests) <= 200),
  colours text not null default '' check (char_length(colours) <= 100),
  notes text not null default '' check (char_length(notes) <= 300),
  updated_at timestamptz not null default now()
);

create table public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants (id) on delete cascade,
  room_id uuid not null references public.rooms (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  link text not null default '' check (link = '' or (link ~* '^https?://' and char_length(link) <= 500)),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index wishlist_items_room_idx on public.wishlist_items (room_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  author_id uuid references public.participants (id) on delete set null, -- null when anonymous
  anonymous boolean not null default false,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (not anonymous or author_id is null)
);
create index messages_room_idx on public.messages (room_id, created_at);

create table public.message_authors (
  message_id uuid primary key references public.messages (id) on delete cascade,
  participant_id uuid not null references public.participants (id) on delete cascade
);

-- ---------------------------------------------------------------- helpers (used by policies)

create function public.my_participant_id(p_room uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.participants where room_id = p_room and user_id = auth.uid()
$$;

create function public.is_room_member(p_room uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.participants where room_id = p_room and user_id = auth.uid())
$$;

create function public.my_recipient_id(p_room uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select a.recipient_id from public.assignments a
  where a.room_id = p_room and a.giver_id = public.my_participant_id(p_room)
$$;

create function public.random_code(p_len int)
returns text language sql volatile set search_path = '' as $$
  -- 32 symbols, 256 % 32 = 0, so every symbol is equally likely. No 0/O or 1/I.
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + (get_byte(b, i) % 32), 1), '' order by i)
  from (select decode(replace(gen_random_uuid()::text, '-', ''), 'hex') as b) bytes,
       generate_series(0, least(p_len, 6) - 1) as i
$$;

-- ---------------------------------------------------------------- row level security

alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.assignments enable row level security;
alter table public.wishlist_profiles enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.messages enable row level security;
alter table public.message_authors enable row level security;

create policy "members read their rooms" on public.rooms
  for select to authenticated using (public.is_room_member(id));

create policy "members read room participants" on public.participants
  for select to authenticated using (public.is_room_member(room_id));

create policy "givers read only their own match" on public.assignments
  for select to authenticated using (giver_id = public.my_participant_id(room_id));

create policy "members read room messages" on public.messages
  for select to authenticated using (public.is_room_member(room_id));

create policy "authors read their own anonymous messages" on public.message_authors
  for select to authenticated
  using (participant_id in (select id from public.participants where user_id = auth.uid()));

-- Wishlists: owner reads and writes; the person who drew them reads.
create policy "owner or santa reads profile" on public.wishlist_profiles
  for select to authenticated
  using (participant_id = public.my_participant_id(room_id) or participant_id = public.my_recipient_id(room_id));
create policy "owner writes profile" on public.wishlist_profiles
  for insert to authenticated with check (participant_id = public.my_participant_id(room_id));
create policy "owner updates profile" on public.wishlist_profiles
  for update to authenticated
  using (participant_id = public.my_participant_id(room_id))
  with check (participant_id = public.my_participant_id(room_id));

create policy "owner or santa reads items" on public.wishlist_items
  for select to authenticated
  using (participant_id = public.my_participant_id(room_id) or participant_id = public.my_recipient_id(room_id));
create policy "owner adds items" on public.wishlist_items
  for insert to authenticated
  with check (
    participant_id = public.my_participant_id(room_id)
    and (select count(*) from public.wishlist_items w where w.participant_id = wishlist_items.participant_id) < 30
  );
create policy "owner deletes items" on public.wishlist_items
  for delete to authenticated using (participant_id = public.my_participant_id(room_id));

-- Belt and braces: only the operations the policies above allow.
-- (Explicit grants, so this works even with "Grant API access to new tables automatically" turned off.)
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update on public.wishlist_profiles to authenticated;
grant insert, delete on public.wishlist_items to authenticated;

-- ---------------------------------------------------------------- room functions

create function public.create_room(
  p_name text, p_description text, p_event_date date, p_budget numeric, p_currency text,
  p_max_participants int, p_host_name text, p_country text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_room uuid;
  v_participant uuid;
begin
  if v_uid is null then raise exception 'Please refresh the page and try again.'; end if;
  if p_event_date < current_date - 1 then raise exception 'The exchange date can''t be in the past.'; end if;
  if (select count(*) from public.rooms where host_user_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'You''ve created a lot of rooms recently. Please wait a little.';
  end if;

  loop
    v_code := public.random_code(6);
    exit when not exists (select 1 from public.rooms where code = v_code);
  end loop;

  insert into public.rooms (code, name, description, event_date, budget, currency, max_participants, host_user_id)
  values (v_code, trim(p_name), coalesce(trim(p_description), ''), p_event_date, p_budget, upper(p_currency), p_max_participants, v_uid)
  returning id into v_room;

  insert into public.participants (room_id, user_id, name, country)
  values (v_room, v_uid, trim(p_host_name), coalesce(trim(p_country), ''))
  returning id into v_participant;

  update public.rooms set host_participant_id = v_participant where id = v_room;
  return v_code;
end $$;

-- What someone sees before joining: no participant names, no private data.
create function public.room_preview(p_code text)
returns table (name text, status text, participant_count int, max_participants int)
language sql stable security definer set search_path = '' as $$
  select r.name, r.status, (select count(*)::int from public.participants p where p.room_id = r.id), r.max_participants
  from public.rooms r where r.code = upper(p_code)
$$;

create function public.my_rooms()
returns table (code text, name text, status text, participant_count int)
language sql stable security definer set search_path = '' as $$
  select r.code, r.name, r.status, (select count(*)::int from public.participants x where x.room_id = r.id)
  from public.rooms r join public.participants p on p.room_id = r.id
  where p.user_id = auth.uid()
  order by r.created_at desc
$$;

create function public.join_room(p_code text, p_name text, p_country text)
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

  if v_room.status = 'closed' then raise exception 'This room has been closed by the host.'; end if;
  if v_room.status = 'drawn' then raise exception 'Names have already been drawn in this room, so it can''t take new people.'; end if;
  if (select count(*) from public.participants where room_id = v_room.id) >= v_room.max_participants then
    raise exception 'This room is full.';
  end if;

  insert into public.participants (room_id, user_id, name, country)
  values (v_room.id, v_uid, trim(p_name), coalesce(trim(p_country), ''));
  return v_room.code;
end $$;

create function public.update_room(
  p_room uuid, p_name text, p_description text, p_event_date date, p_budget numeric, p_currency text, p_max_participants int
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.rooms where id = p_room and host_user_id = auth.uid()) then
    raise exception 'Only the host can do that.';
  end if;
  if p_max_participants < (select count(*) from public.participants where room_id = p_room) then
    raise exception 'There are already more people than that in this room.';
  end if;
  update public.rooms set
    name = trim(p_name), description = coalesce(trim(p_description), ''), event_date = p_event_date,
    budget = p_budget, currency = upper(p_currency), max_participants = p_max_participants
  where id = p_room;
end $$;

create function public.remove_participant(p_participant uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
begin
  select r.* into v_room from public.rooms r join public.participants p on p.room_id = r.id where p.id = p_participant;
  if not found or v_room.host_user_id is distinct from auth.uid() then raise exception 'Only the host can do that.'; end if;
  if v_room.status <> 'open' then raise exception 'People can''t be removed after the draw.'; end if;
  if p_participant = v_room.host_participant_id then raise exception 'The host can''t be removed.'; end if;
  delete from public.participants where id = p_participant;
end $$;

create function public.leave_room(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
begin
  select * into v_room from public.rooms where id = p_room;
  if not found then raise exception 'We could not find that room.'; end if;
  if v_room.host_user_id = auth.uid() then raise exception 'The host can''t leave. Close the room instead.'; end if;
  if v_room.status <> 'open' then raise exception 'You can''t leave after names are drawn.'; end if;
  delete from public.participants where room_id = p_room and user_id = auth.uid();
end $$;

create function public.close_room(p_room uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.rooms set status = 'closed' where id = p_room and host_user_id = auth.uid();
  if not found then raise exception 'Only the host can do that.'; end if;
end $$;

-- ---------------------------------------------------------------- the draw

create function public.draw_names(p_room uuid)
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
  update public.rooms set status = 'drawn', drawn_at = now() where id = p_room;
end $$;

-- ---------------------------------------------------------------- chat

create function public.send_message(p_room uuid, p_body text, p_anonymous boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := public.my_participant_id(p_room);
  v_message uuid;
begin
  if v_me is null then raise exception 'You are not part of this room.'; end if;
  if (select status from public.rooms where id = p_room) = 'closed' then raise exception 'This room is closed.'; end if;
  if (select count(*) from public.message_authors ma join public.messages m on m.id = ma.message_id
      where ma.participant_id = v_me and m.created_at > now() - interval '1 minute') +
     (select count(*) from public.messages where author_id = v_me and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You''re sending messages very quickly. Please slow down.';
  end if;

  insert into public.messages (room_id, author_id, anonymous, body)
  values (p_room, case when p_anonymous then null else v_me end, p_anonymous, trim(p_body))
  returning id into v_message;
  if p_anonymous then
    insert into public.message_authors (message_id, participant_id) values (v_message, v_me);
  end if;
end $$;

-- ---------------------------------------------------------------- sample friends (for testing a room alone)

create function public.add_sample_friends(p_room uuid)
returns int language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_friend jsonb;
  v_id uuid;
  v_added int := 0;
  v_friends jsonb := '[
    {"name":"Sarah K.","country":"United Kingdom","interests":"Reading, baking, long countryside walks","colours":"Forest green, mustard","notes":"Shoe size 5",
     "wishes":[{"title":"Cosy reading socks","note":"Anything stripy!"},{"title":"A paperback mystery novel","note":"Agatha Christie or similar"}]},
    {"name":"John M.","country":"United States","interests":"Coffee, hiking, board games","colours":"Navy, grey","notes":"T-shirt size L",
     "wishes":[{"title":"Pour-over coffee kit","note":"I already have a grinder"},{"title":"A board game for two players","note":""}]},
    {"name":"Ravi L.","country":"India","interests":"Cricket, photography, chai","colours":"Orange, white","notes":"",
     "wishes":[{"title":"Camera lens cleaning kit","note":""},{"title":"Masala chai spice tin","note":"Not too spicy"}]},
    {"name":"Maria A.","country":"Spain","interests":"Plants, ceramics, dancing","colours":"Terracotta, sage","notes":"",
     "wishes":[{"title":"Small succulent planter","note":""},{"title":"Scented candle","note":"Anything but vanilla"}]},
    {"name":"Aiko I.","country":"Japan","interests":"Stationery, drawing, matcha","colours":"Pastel pink, lavender","notes":"",
     "wishes":[{"title":"Fountain pen ink","note":"Blue-black"},{"title":"Washi tape set","note":""}]}
  ]';
begin
  select * into v_room from public.rooms where id = p_room for update;
  if not found or v_room.host_user_id is distinct from auth.uid() then raise exception 'Only the host can do that.'; end if;
  if v_room.status <> 'open' then raise exception 'Names have already been drawn.'; end if;

  for v_friend in select * from jsonb_array_elements(v_friends) loop
    exit when (select count(*) from public.participants where room_id = p_room) >= v_room.max_participants;
    continue when exists (select 1 from public.participants where room_id = p_room and is_sample and name = v_friend->>'name');
    insert into public.participants (room_id, user_id, name, country, is_sample)
    values (p_room, null, v_friend->>'name', v_friend->>'country', true) returning id into v_id;
    insert into public.wishlist_profiles (participant_id, room_id, interests, colours, notes)
    values (v_id, p_room, v_friend->>'interests', v_friend->>'colours', v_friend->>'notes');
    insert into public.wishlist_items (participant_id, room_id, title, note)
    select v_id, p_room, w->>'title', w->>'note' from jsonb_array_elements(v_friend->'wishes') as w;
    v_added := v_added + 1;
  end loop;

  if v_added > 0 and not exists (select 1 from public.messages where room_id = p_room) then
    insert into public.messages (room_id, author_id, body, created_at)
    select p_room, p.id, m.body, now() - (m.ago || ' minutes')::interval
    from (values ('Sarah K.', 'Anyone have any wishlist ideas yet?', 6),
                 ('John M.', 'I added mine! Let me know what you think', 4),
                 ('Maria A.', 'Nice, thanks! Got mine ready too', 2)) as m(who, body, ago)
    join public.participants p on p.room_id = p_room and p.is_sample and p.name = m.who;
  end if;
  return v_added;
end $$;

-- ---------------------------------------------------------------- function permissions

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;

-- ---------------------------------------------------------------- realtime

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.rooms, public.participants, public.messages, public.assignments;
  end if;
end $$;
