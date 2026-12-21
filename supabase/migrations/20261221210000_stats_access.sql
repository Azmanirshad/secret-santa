-- SecretSanta 2026 · private stats page
--
-- The owner opens /#/stats?key=… on their phone. The key is a random 256-bit secret kept by the
-- owner; only its SHA-256 hash is stored here, so this public file doesn't reveal it.
-- To change the key: generate a new one, then replace the hash in stats_access (SQL editor).

create table public.stats_access (
  key_hash bytea primary key,
  created_at timestamptz not null default now()
);
alter table public.stats_access enable row level security;
revoke all on public.stats_access from anon, authenticated;

insert into public.stats_access (key_hash)
values (decode('58e2e58aeb0dcb90fb194f064610f3362b2f294818cb08d457ee93b6f1e25854', 'hex'));

-- Daily visit totals, newest first, for anyone holding the key. Wrong key: an error, no data.
create function public.visit_stats(p_key text)
returns table (day date, visits int) language plpgsql stable security definer set search_path = '' as $$
begin
  if p_key is null or not exists (select 1 from public.stats_access where key_hash = sha256(convert_to(p_key, 'UTF8'))) then
    raise exception 'This stats link isn''t valid.';
  end if;
  return query select v.day, v.visits from public.visit_counts v order by v.day desc limit 400;
end $$;

revoke execute on function public.visit_stats(text) from public;
grant execute on function public.visit_stats(text) to anon, authenticated;
