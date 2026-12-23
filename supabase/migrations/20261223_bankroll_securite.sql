-- Limite de lectures IA par compte et par jour
create table if not exists bankroll_private.scan_use(
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  n int not null default 0,
  primary key(user_id, day));
alter table bankroll_private.scan_use enable row level security;
revoke all on bankroll_private.scan_use from public, anon, authenticated;

create or replace function public.bankroll_scan_take() returns boolean
language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid(); c int; d date := (now() at time zone 'Europe/Paris')::date;
begin
  if u is null then return false; end if;
  delete from bankroll_private.scan_use where user_id = u and day < d - 7;
  insert into bankroll_private.scan_use as s(user_id, day, n) values (u, d, 1)
    on conflict (user_id, day) do update set n = s.n + 1 returning n into c;
  return c <= 100;
end $$;
revoke all on function public.bankroll_scan_take() from public, anon;
grant execute on function public.bankroll_scan_take() to authenticated;

-- Droits inutiles retirés (l'appli ne s'en sert pas ; la sécurité par ligne reste la règle principale)
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke all on public.dayflow, public.dayflow_alerts, public.push_subscriptions from anon;
