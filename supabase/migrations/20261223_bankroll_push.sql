-- Notifications Bankroll : appareils abonnés et file d'envoi (envoyée par la fonction bankroll-settle).
create table if not exists public.bankroll_push(
  endpoint text primary key check (char_length(endpoint) <= 1000),
  user_id uuid not null references auth.users on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now());
create index if not exists bankroll_push_user_idx on public.bankroll_push(user_id);
alter table public.bankroll_push enable row level security;
revoke all on public.bankroll_push from anon, authenticated;
grant select, delete on public.bankroll_push to authenticated;
create policy "bankroll push select own" on public.bankroll_push for select to authenticated using ((select auth.uid()) = user_id);
create policy "bankroll push delete own" on public.bankroll_push for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.bankroll_notifs(
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  kind text not null check (kind in ('won','lost','last','late','test')),
  title text not null, body text not null default '',
  amount numeric,
  endpoint text,
  due_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key(user_id, key));
create index if not exists bankroll_notifs_due_idx on public.bankroll_notifs(due_at) where sent_at is null;
alter table public.bankroll_notifs enable row level security;
revoke all on public.bankroll_notifs from anon, authenticated;

create or replace function public.bankroll_run_settle() returns void
language sql security definer set search_path to '' as $$
  select net.http_post(
    url := 'https://hejpijsacxkmdphvbwzn.supabase.co/functions/v1/bankroll-settle',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.server_keys where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000);
$$;
revoke all on function public.bankroll_run_settle() from public, anon, authenticated;

-- Enregistre l'appareil ; p_test : envoie tout de suite une notification de confirmation sur cet appareil.
create or replace function public.bankroll_push_save(p_endpoint text, p_p256dh text, p_auth text, p_test boolean default false) returns void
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

-- Même passage toutes les 5 minutes, aussi quand il reste des notifications à envoyer (silence de la nuit).
select cron.schedule('bankroll-settle', '*/5 * * * *', $$
  select public.bankroll_run_settle()
  where exists (
    select 1 from public.bankroll_items
    where kind = 'bet' and deleted is not true and data->>'status' = 'pending'
      and data->>'date' >= to_char(now() at time zone 'Europe/Paris' - interval '10 days', 'YYYY-MM-DD'))
  or exists (select 1 from public.bankroll_notifs where sent_at is null and due_at <= now())
$$);
