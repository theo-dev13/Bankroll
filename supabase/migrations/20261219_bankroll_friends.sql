-- Espace amis privé : groupes, membres, partages volontaires, commentaires, réactions, blocages.
-- Aucune donnée n'est visible hors des groupes dont on est membre ; montants masqués par défaut.
create table if not exists public.bankroll_profiles(
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  pseudo text not null check (char_length(pseudo) between 2 and 24),
  avatar text not null default 'blue' check (avatar ~ '^[a-z0-9-]{1,20}$'),
  updated_at timestamptz not null default now());
create table if not exists public.bankroll_groups(
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 40),
  invite_code text not null unique,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now());
create table if not exists public.bankroll_members(
  group_id uuid not null references public.bankroll_groups on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  stats_consent boolean not null default false,
  stats jsonb check (stats is null or pg_column_size(stats) < 2000),
  joined_at timestamptz not null default now(),
  primary key(group_id,user_id));
create index if not exists bankroll_members_user_idx on public.bankroll_members(user_id);
create table if not exists public.bankroll_shares(
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.bankroll_groups on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ticket jsonb not null check (pg_column_size(ticket) < 8000),
  show_amount boolean not null default false,
  created_at timestamptz not null default now(),
  constraint bankroll_shares_amount_hidden check (show_amount or not (ticket ? 'stake' or ticket ? 'profit' or ticket ? 'ret')));
create index if not exists bankroll_shares_group_idx on public.bankroll_shares(group_id,created_at desc);
create index if not exists bankroll_shares_user_idx on public.bankroll_shares(user_id);
create table if not exists public.bankroll_comments(
  id uuid primary key default gen_random_uuid(),
  share_id uuid not null references public.bankroll_shares on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now());
create index if not exists bankroll_comments_share_idx on public.bankroll_comments(share_id);
create index if not exists bankroll_comments_user_idx on public.bankroll_comments(user_id);
create table if not exists public.bankroll_reactions(
  share_id uuid not null references public.bankroll_shares on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('bravo','top','dommage','vu')),
  primary key(share_id,user_id,kind));
create index if not exists bankroll_reactions_user_idx on public.bankroll_reactions(user_id);
create table if not exists public.bankroll_blocks(
  blocker uuid not null default auth.uid() references auth.users on delete cascade,
  blocked uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key(blocker,blocked), check (blocker<>blocked));
create index if not exists bankroll_blocks_blocked_idx on public.bankroll_blocks(blocked);

-- fonctions d'appartenance (security definer pour éviter la récursion des politiques), hors du schéma exposé par l'API
create schema if not exists bankroll_private;
revoke all on schema bankroll_private from public,anon;
grant usage on schema bankroll_private to authenticated;
create or replace function bankroll_private.bankroll_is_member(g uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.bankroll_members where group_id=g and user_id=(select auth.uid())) $$;
create or replace function bankroll_private.bankroll_is_admin(g uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.bankroll_members where group_id=g and user_id=(select auth.uid()) and role='admin') $$;
create or replace function bankroll_private.bankroll_comember(u uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.bankroll_members a join public.bankroll_members b on a.group_id=b.group_id where a.user_id=(select auth.uid()) and b.user_id=u) $$;
create or replace function bankroll_private.bankroll_blocked(u uuid) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.bankroll_blocks where blocker=(select auth.uid()) and blocked=u) $$;
create or replace function bankroll_private.bankroll_share_group(s uuid) returns uuid language sql stable security definer set search_path='' as
$$ select group_id from public.bankroll_shares where id=s $$;

alter table public.bankroll_profiles enable row level security;
alter table public.bankroll_groups enable row level security;
alter table public.bankroll_members enable row level security;
alter table public.bankroll_shares enable row level security;
alter table public.bankroll_comments enable row level security;
alter table public.bankroll_reactions enable row level security;
alter table public.bankroll_blocks enable row level security;

create policy profiles_read on public.bankroll_profiles for select to authenticated using (user_id=(select auth.uid()) or bankroll_private.bankroll_comember(user_id));
create policy profiles_ins on public.bankroll_profiles for insert to authenticated with check (user_id=(select auth.uid()));
create policy profiles_upd on public.bankroll_profiles for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy profiles_del on public.bankroll_profiles for delete to authenticated using (user_id=(select auth.uid()));
create policy groups_read on public.bankroll_groups for select to authenticated using (bankroll_private.bankroll_is_member(id));
create policy groups_upd on public.bankroll_groups for update to authenticated using (bankroll_private.bankroll_is_admin(id)) with check (bankroll_private.bankroll_is_admin(id));
create policy groups_del on public.bankroll_groups for delete to authenticated using (bankroll_private.bankroll_is_admin(id));
create policy members_read on public.bankroll_members for select to authenticated using (bankroll_private.bankroll_is_member(group_id));
create policy members_upd on public.bankroll_members for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
create policy members_del on public.bankroll_members for delete to authenticated using (user_id=(select auth.uid()) or (bankroll_private.bankroll_is_admin(group_id) and role='member'));
create policy shares_read on public.bankroll_shares for select to authenticated using (bankroll_private.bankroll_is_member(group_id) and not bankroll_private.bankroll_blocked(user_id));
create policy shares_ins on public.bankroll_shares for insert to authenticated with check (user_id=(select auth.uid()) and bankroll_private.bankroll_is_member(group_id));
create policy shares_del on public.bankroll_shares for delete to authenticated using (user_id=(select auth.uid()) or bankroll_private.bankroll_is_admin(group_id));
create policy comments_read on public.bankroll_comments for select to authenticated using (bankroll_private.bankroll_is_member(bankroll_private.bankroll_share_group(share_id)) and not bankroll_private.bankroll_blocked(user_id));
create policy comments_ins on public.bankroll_comments for insert to authenticated with check (user_id=(select auth.uid()) and bankroll_private.bankroll_is_member(bankroll_private.bankroll_share_group(share_id)));
create policy comments_del on public.bankroll_comments for delete to authenticated using (user_id=(select auth.uid()) or bankroll_private.bankroll_is_admin(bankroll_private.bankroll_share_group(share_id)));
create policy reactions_read on public.bankroll_reactions for select to authenticated using (bankroll_private.bankroll_is_member(bankroll_private.bankroll_share_group(share_id)));
create policy reactions_ins on public.bankroll_reactions for insert to authenticated with check (user_id=(select auth.uid()) and bankroll_private.bankroll_is_member(bankroll_private.bankroll_share_group(share_id)));
create policy reactions_del on public.bankroll_reactions for delete to authenticated using (user_id=(select auth.uid()));
create policy blocks_all on public.bankroll_blocks for all to authenticated using (blocker=(select auth.uid())) with check (blocker=(select auth.uid()));

-- seules les colonnes de consentement sont modifiables par un membre ; les rôles passent par une fonction
revoke all on public.bankroll_profiles,public.bankroll_groups,public.bankroll_members,public.bankroll_shares,public.bankroll_comments,public.bankroll_reactions,public.bankroll_blocks from anon;
revoke insert,update on public.bankroll_members from authenticated;
grant update(stats_consent,stats) on public.bankroll_members to authenticated;
revoke insert on public.bankroll_groups from authenticated;
revoke update on public.bankroll_groups from authenticated;
grant update(name) on public.bankroll_groups to authenticated;
revoke update on public.bankroll_shares,public.bankroll_comments,public.bankroll_reactions from authenticated;

create or replace function bankroll_private.bankroll_new_code() returns text language sql volatile set search_path='' as
$$ select upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)) $$;
create or replace function public.bankroll_create_group(p_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare g uuid; uid uuid:=(select auth.uid());
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not exists(select 1 from public.bankroll_profiles where user_id=uid) then raise exception 'profile required'; end if;
  if (select count(*) from public.bankroll_members where user_id=uid)>=20 then raise exception 'too many groups'; end if;
  insert into public.bankroll_groups(name,invite_code,created_by) values(btrim(p_name),bankroll_private.bankroll_new_code(),uid) returning id into g;
  insert into public.bankroll_members(group_id,user_id,role) values(g,uid,'admin');
  return g;
end $$;
create or replace function public.bankroll_join_group(p_code text) returns uuid language plpgsql security definer set search_path='' as $$
declare g uuid; uid uuid:=(select auth.uid());
begin
  if uid is null then raise exception 'not authenticated'; end if;
  if not exists(select 1 from public.bankroll_profiles where user_id=uid) then raise exception 'profile required'; end if;
  select id into g from public.bankroll_groups where invite_code=upper(btrim(p_code));
  if g is null then raise exception 'invalid code'; end if;
  if (select count(*) from public.bankroll_members where group_id=g)>=50 then raise exception 'group full'; end if;
  insert into public.bankroll_members(group_id,user_id) values(g,uid) on conflict do nothing;
  return g;
end $$;
create or replace function public.bankroll_regen_code(g uuid) returns text language plpgsql security definer set search_path='' as $$
declare c text;
begin
  if not bankroll_private.bankroll_is_admin(g) then raise exception 'admin only'; end if;
  c:=bankroll_private.bankroll_new_code(); update public.bankroll_groups set invite_code=c where id=g; return c;
end $$;
create or replace function public.bankroll_set_role(g uuid,u uuid,r text) returns void language plpgsql security definer set search_path='' as $$
begin
  if not bankroll_private.bankroll_is_admin(g) then raise exception 'admin only'; end if;
  if r not in ('admin','member') then raise exception 'bad role'; end if;
  if r='member' and u=(select auth.uid()) and (select count(*) from public.bankroll_members where group_id=g and role='admin')<2 then raise exception 'last admin'; end if;
  update public.bankroll_members set role=r where group_id=g and user_id=u;
end $$;
-- statistiques agrégées et anonymes, uniquement à partir de 3 membres consentants
create or replace function public.bankroll_group_stats(g uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare n int; res jsonb;
begin
  if not bankroll_private.bankroll_is_member(g) then raise exception 'not a member'; end if;
  select count(*) into n from public.bankroll_members where group_id=g and stats_consent and stats is not null;
  if n<3 then return jsonb_build_object('consenting',n,'min',3); end if;
  select jsonb_build_object('consenting',n,
    'tickets',sum((stats->>'n')::numeric),
    'win',round(avg((stats->>'win')::numeric),1),
    'roi',round(avg((stats->>'roi')::numeric),1),
    'odds',round(avg((stats->>'odds')::numeric),2),
    'sports',(select jsonb_agg(s) from (select x as s from public.bankroll_members m2, jsonb_array_elements_text(coalesce(m2.stats->'sports','[]')) x where m2.group_id=g and m2.stats_consent group by x order by count(*) desc limit 3) t))
  into res from public.bankroll_members where group_id=g and stats_consent and stats is not null;
  return res;
end $$;
-- départ : un groupe vide est supprimé, un groupe sans administrateur en reçoit un
create or replace function bankroll_private.bankroll_after_leave() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.bankroll_members where group_id=old.group_id) then
    delete from public.bankroll_groups where id=old.group_id;
  elsif not exists(select 1 from public.bankroll_members where group_id=old.group_id and role='admin') then
    update public.bankroll_members set role='admin' where group_id=old.group_id and user_id=(select user_id from public.bankroll_members where group_id=old.group_id order by joined_at limit 1);
  end if;
  delete from public.bankroll_shares where group_id=old.group_id and user_id=old.user_id;
  return null;
end $$;
drop trigger if exists bankroll_after_leave on public.bankroll_members;
create trigger bankroll_after_leave after delete on public.bankroll_members for each row execute function bankroll_private.bankroll_after_leave();

revoke execute on function bankroll_private.bankroll_new_code(),bankroll_private.bankroll_after_leave() from public,anon,authenticated;
revoke execute on function public.bankroll_create_group(text),public.bankroll_join_group(text),public.bankroll_regen_code(uuid),public.bankroll_set_role(uuid,uuid,text),public.bankroll_group_stats(uuid) from public,anon;
grant execute on function public.bankroll_create_group(text),public.bankroll_join_group(text),public.bankroll_regen_code(uuid),public.bankroll_set_role(uuid,uuid,text),public.bankroll_group_stats(uuid) to authenticated;
