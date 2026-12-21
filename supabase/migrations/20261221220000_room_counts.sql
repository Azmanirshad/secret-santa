-- SecretSanta 2026 · count rooms created per day for the stats page
--
-- Rooms delete themselves after the exchange, so a running daily total is kept next to the
-- visit counts. It's one number per day; nothing about the room or its people is copied.

alter table public.visit_counts add column rooms int not null default 0;

-- Rooms that exist now (created before this counter) are counted on the day they were made.
insert into public.visit_counts (day, visits, rooms)
select (created_at at time zone 'utc')::date, 0, count(*) from public.rooms group by 1
on conflict (day) do update set rooms = excluded.rooms;

create function public.count_room_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.visit_counts (day, visits, rooms) values ((now() at time zone 'utc')::date, 0, 1)
  on conflict (day) do update set rooms = public.visit_counts.rooms + 1;
  return null;
end $$;
revoke execute on function public.count_room_created() from public, anon, authenticated;

create trigger rooms_count_created after insert on public.rooms
  for each row execute function public.count_room_created();

-- The stats function now returns rooms too (return type changes, so drop and recreate).
drop function public.visit_stats(text);
create function public.visit_stats(p_key text)
returns table (day date, visits int, rooms int) language plpgsql stable security definer set search_path = '' as $$
begin
  if p_key is null or not exists (select 1 from public.stats_access where key_hash = sha256(convert_to(p_key, 'UTF8'))) then
    raise exception 'This stats link isn''t valid.';
  end if;
  return query select v.day, v.visits, v.rooms from public.visit_counts v order by v.day desc limit 400;
end $$;

revoke execute on function public.visit_stats(text) from public;
grant execute on function public.visit_stats(text) to anon, authenticated;
