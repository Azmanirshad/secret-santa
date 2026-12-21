-- SecretSanta 2026 · don't count the owner's devices or test runs
--
-- The site sends the header x-secretsanta-no-count on the owner's devices and in test runs
-- (src/lib/supabase.js). Rooms created with it aren't added to the daily room total.
-- Visits from those browsers are skipped in the browser (src/lib/visits.js).

create or replace function public.count_room_created()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if coalesce(current_setting('request.headers', true), '') <> ''
     and (current_setting('request.headers', true)::json ->> 'x-secretsanta-no-count') is not null then
    return null;
  end if;
  insert into public.visit_counts (day, visits, rooms) values ((now() at time zone 'utc')::date, 0, 1)
  on conflict (day) do update set rooms = public.visit_counts.rooms + 1;
  return null;
end $$;
revoke execute on function public.count_room_created() from public, anon, authenticated;
