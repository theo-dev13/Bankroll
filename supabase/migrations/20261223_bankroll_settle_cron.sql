-- Validation automatique des paris, appli fermée : toutes les 5 minutes, seulement s'il y a des paris en cours récents.
select cron.schedule('bankroll-settle', '*/5 * * * *', $$
  select net.http_post(
    url := 'https://hejpijsacxkmdphvbwzn.supabase.co/functions/v1/bankroll-settle',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select value from public.server_keys where name = 'cron_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000)
  where exists (
    select 1 from public.bankroll_items
    where kind = 'bet' and deleted is not true and data->>'status' = 'pending'
      and data->>'date' >= to_char(now() at time zone 'Europe/Paris' - interval '10 days', 'YYYY-MM-DD'))
$$);
