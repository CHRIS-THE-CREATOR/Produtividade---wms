-- PRODUTIVIDADE WMS | Execute no SQL Editor do Supabase.
-- Nunca use a chave service_role no navegador.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'operator' check (role in ('admin','operator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  activity_type text not null,
  quantity numeric(14,2) not null default 0 check (quantity >= 0),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','completed','cancelled')),
  notes text,
  created_at timestamptz not null default now(),
  constraint activity_dates_valid check (ended_at is null or ended_at >= started_at)
);

create index if not exists activities_started_at_idx on public.activities(started_at desc);
create index if not exists activities_user_id_idx on public.activities(user_id);
create index if not exists activities_status_idx on public.activities(status);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id,full_name)
  values (new.id,coalesce(new.raw_user_meta_data ->> 'full_name',split_part(new.email,'@',1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin');
$$;

alter table public.profiles enable row level security;
alter table public.activities enable row level security;

drop policy if exists "Profiles readable by self or admin" on public.profiles;
create policy "Profiles readable by self or admin" on public.profiles
for select to authenticated using (id=(select auth.uid()) or public.is_admin());

drop policy if exists "Users update own basic profile" on public.profiles;
create policy "Users update own basic profile" on public.profiles
for update to authenticated using (id=(select auth.uid()))
with check (id=(select auth.uid()) and role=(select p.role from public.profiles p where p.id=(select auth.uid())));

drop policy if exists "Activities readable by owner or admin" on public.activities;
create policy "Activities readable by owner or admin" on public.activities
for select to authenticated using (user_id=(select auth.uid()) or public.is_admin());

drop policy if exists "Users create own activities" on public.activities;
create policy "Users create own activities" on public.activities
for insert to authenticated with check (user_id=(select auth.uid()));

drop policy if exists "Users update own activities or admin" on public.activities;
create policy "Users update own activities or admin" on public.activities
for update to authenticated using (user_id=(select auth.uid()) or public.is_admin())
with check (user_id=(select auth.uid()) or public.is_admin());

drop policy if exists "Admins delete activities" on public.activities;
create policy "Admins delete activities" on public.activities
for delete to authenticated using (public.is_admin());

grant usage on schema public to authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update,delete on public.activities to authenticated;


-- Administradores podem gerenciar perfis da equipe.
drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles
for update to authenticated using (public.is_admin())
with check (public.is_admin());

-- Depois de criar sua conta, promova o usuário administrador:
-- update public.profiles set role='admin'
-- where id=(select id from auth.users where email='SEU_EMAIL@EMPRESA.COM');
