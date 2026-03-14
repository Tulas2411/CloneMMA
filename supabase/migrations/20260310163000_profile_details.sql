create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('renter', 'provider')),
  name text,
  age integer,
  gender text,
  bio text,
  height integer,
  weight integer,
  interests text[] not null default '{}',
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index if not exists profiles_user_id_unique_idx on public.profiles (user_id);

alter table public.profiles
  add column if not exists updated_at timestamptz not null default timezone('utc', now());

alter table public.profiles enable row level security;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_select_own'
  ) then
    create policy profiles_select_own
      on public.profiles
      for select
      to authenticated
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_insert_own'
  ) then
    create policy profiles_insert_own
      on public.profiles
      for insert
      to authenticated
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'profiles_update_own'
  ) then
    create policy profiles_update_own
      on public.profiles
      for update
      to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end
$$;

create table if not exists public.profile_details (
  user_id uuid primary key references public.profiles (user_id) on delete cascade,
  is_anonymous boolean not null default false,
  phone_number text,
  about_self text,
  strengths text,
  limits text,
  notes text,
  benefits text,
  pricing text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

insert into public.profile_details (user_id, about_self)
select p.user_id, nullif(trim(p.bio), '')
from public.profiles as p
where p.user_id is not null
on conflict (user_id) do nothing;

alter table public.profile_details enable row level security;

drop trigger if exists set_profile_details_updated_at on public.profile_details;
create trigger set_profile_details_updated_at
before update on public.profile_details
for each row
execute function public.set_updated_at();

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profile_details'
      and policyname = 'profile_details_select_own'
  ) then
    create policy profile_details_select_own
      on public.profile_details
      for select
      to authenticated
      using (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profile_details'
      and policyname = 'profile_details_insert_own'
  ) then
    create policy profile_details_insert_own
      on public.profile_details
      for insert
      to authenticated
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'profile_details'
      and policyname = 'profile_details_update_own'
  ) then
    create policy profile_details_update_own
      on public.profile_details
      for update
      to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;
end
$$;
