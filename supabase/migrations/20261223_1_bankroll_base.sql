-- Bankroll : base séparée de DayFlow. Paris, mouvements, réglages, notifications, limite de lectures IA.
create extension if not exists pg_net;
create extension if not exists pg_cron;
create schema if not exists bankroll_private;
revoke all on schema bankroll_private from public, anon;
grant usage on schema bankroll_private to authenticated;

create table public.bankroll_items(
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('bet','move','cfg')),
  id text not null check (char_length(id) between 1 and 80),
  data jsonb check (data is null or pg_column_size(data) < 60000),
  deleted boolean not null default false,
  updated_at bigint not null,
  primary key(user_id, kind, id));
alter table public.bankroll_items enable row level security;
revoke all on public.bankroll_items from anon, authenticated;
grant select, insert, update, delete on public.bankroll_items to authenticated;
create policy "bankroll select own" on public.bankroll_items for select to authenticated using ((select auth.uid()) = user_id);
create policy "bankroll insert own" on public.bankroll_items for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "bankroll update own" on public.bankroll_items for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "bankroll delete own" on public.bankroll_items for delete to authenticated using ((select auth.uid()) = user_id);
-- la version la plus récente gagne toujours
create function public.bankroll_keep_newest() returns trigger language plpgsql set search_path to '' as $$
begin
  if new.updated_at < old.updated_at then return old; end if;
  return new;
end $$;
revoke all on function public.bankroll_keep_newest() from public, anon, authenticated;
create trigger bankroll_keep_newest before update on public.bankroll_items for each row execute function public.bankroll_keep_newest();

-- secrets du serveur : aucun accès depuis l'appli
create table public.server_keys(name text primary key, value text not null, created_at timestamptz not null default now());
alter table public.server_keys enable row level security;
revoke all on public.server_keys from anon, authenticated;
grant select, insert on public.server_keys to service_role;
insert into public.server_keys(name, value) values ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''));

-- notifications
create table public.bankroll_push(
  endpoint text primary key check (char_length(endpoint) <= 1000),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now());
create index bankroll_push_user_idx on public.bankroll_push(user_id);
alter table public.bankroll_push enable row level security;
revoke all on public.bankroll_push from anon, authenticated;
grant select, delete on public.bankroll_push to authenticated;
create policy "bankroll push select own" on public.bankroll_push for select to authenticated using ((select auth.uid()) = user_id);
create policy "bankroll push delete own" on public.bankroll_push for delete to authenticated using ((select auth.uid()) = user_id);
create table public.bankroll_notifs(
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  kind text not null check (kind in ('won','lost','last','late','test')),
  title text not null, body text not null default '',
  amount numeric, endpoint text,
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key(user_id, key));
create index bankroll_notifs_due_idx on public.bankroll_notifs(due_at) where sent_at is null;
alter table public.bankroll_notifs enable row level security;
revoke all on public.bankroll_notifs from anon, authenticated;
grant all on public.bankroll_items, public.bankroll_push, public.bankroll_notifs to service_role;

create function public.bankroll_run_settle() returns void
language sql security definer set search_path to '' as $$
  select net.http_post(
    url := 'https://xnywpdxrhglsdbobrkja.supabase.co/functions/v1/bankroll-settle',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.server_keys where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$;
revoke all on function public.bankroll_run_settle() from public, anon, authenticated;

create function public.bankroll_push_save(p_endpoint text, p_p256dh text, p_auth text, p_test boolean default false) returns void
language plpgsql security definer set search_path to '' as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not authenticated'; end if;
  if p_endpoint !~ '^https://([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' then raise exception 'invalid endpoint'; end if;
  insert into public.bankroll_push(endpoint, user_id, p256dh, auth) values (p_endpoint, u, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.bankroll_push where user_id = u and endpoint not in (select endpoint from public.bankroll_push where user_id = u order by created_at desc limit 10);
  if p_test and not exists (select 1 from public.bankroll_notifs where user_id = u and kind = 'test' and created_at > now() - interval '20 seconds') then
    delete from public.bankroll_notifs where user_id = u and kind = 'test';
    insert into public.bankroll_notifs(user_id, key, kind, title, body, endpoint)
    values (u, 'test:' || md5(p_endpoint || clock_timestamp()::text), 'test', 'Notifications activées', 'Tu recevras ici le résultat de tes paris.', p_endpoint);
    perform public.bankroll_run_settle();
  end if;
end $$;
revoke all on function public.bankroll_push_save(text, text, text, boolean) from public, anon;
grant execute on function public.bankroll_push_save(text, text, text, boolean) to authenticated;

-- 100 lectures IA par compte et par jour
create table bankroll_private.scan_use(
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null, n int not null default 0, primary key(user_id, day));
alter table bankroll_private.scan_use enable row level security;
revoke all on bankroll_private.scan_use from public, anon, authenticated;
create function public.bankroll_scan_take() returns boolean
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

-- suppression du compte : n'efface plus que Bankroll
create function public.delete_my_account() returns void
language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not authenticated'; end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

select cron.schedule('bankroll-settle', '*/5 * * * *', $$
  select public.bankroll_run_settle()
  where exists (
    select 1 from public.bankroll_items
    where kind = 'bet' and deleted is not true and data->>'status' = 'pending'
      and data->>'date' >= to_char(now() at time zone 'Europe/Paris' - interval '10 days', 'YYYY-MM-DD'))
  or exists (select 1 from public.bankroll_notifs where sent_at is null and due_at <= now())
$$);