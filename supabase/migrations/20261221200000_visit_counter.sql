-- SecretSanta 2026 · a simple daily visit counter
--
-- One number per day: how many times the website was opened. Nothing about the visitor is
-- stored (no IP, no device ID, no browser storage), so it isn't personal data.
-- View it in the Supabase dashboard: Table Editor → visit_counts.

create table public.visit_counts (
  day date primary key,
  visits int not null default 0
);
alter table public.visit_counts enable row level security;
-- Nobody can read or change it through the API; only count_visit() below writes to it.
revoke all on public.visit_counts from anon, authenticated;

create function public.count_visit()
returns void language sql security definer set search_path = '' as $$
  insert into public.visit_counts (day, visits) values ((now() at time zone 'utc')::date, 1)
  on conflict (day) do update set visits = public.visit_counts.visits + 1;
$$;

-- Callable by any visitor, signed in or not (it can only add 1 to today's total).
revoke execute on function public.count_visit() from public;
grant execute on function public.count_visit() to anon, authenticated;
