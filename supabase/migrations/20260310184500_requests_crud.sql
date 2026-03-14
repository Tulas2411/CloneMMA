create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text not null,
  location_label text,
  latitude double precision,
  longitude double precision,
  time_start timestamptz not null,
  time_end timestamptz not null,
  price double precision,
  pricing text,
  requirements text not null,
  about_self text,
  strengths text,
  limits text,
  notes text,
  benefits text,
  status text not null default 'active' check (status in ('active', 'closed', 'expired')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint requests_time_range_check check (time_end > time_start)
);

create index if not exists requests_user_id_idx on public.requests (user_id);
create index if not exists requests_status_idx on public.requests (status);
create index if not exists requests_user_status_idx on public.requests (user_id, status);

alter table public.requests enable row level security;

drop trigger if exists set_requests_updated_at on public.requests;
create trigger set_requests_updated_at
before update on public.requests
for each row
execute function public.set_updated_at();

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'requests'
      and policyname = 'requests_select_visible'
  ) then
    create policy requests_select_visible
      on public.requests
      for select
      to authenticated
      using (auth.uid() = user_id or status = 'active');
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'requests'
      and policyname = 'requests_insert_own'
  ) then
    create policy requests_insert_own
      on public.requests
      for insert
      to authenticated
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'requests'
      and policyname = 'requests_update_own'
  ) then
    create policy requests_update_own
      on public.requests
      for update
      to authenticated
      using (auth.uid() = user_id)
      with check (auth.uid() = user_id);
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'requests'
      and policyname = 'requests_delete_own'
  ) then
    create policy requests_delete_own
      on public.requests
      for delete
      to authenticated
      using (auth.uid() = user_id);
  end if;
end
$$;

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  provider_id uuid not null references auth.users (id) on delete cascade,
  message text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint applications_request_provider_unique unique (request_id, provider_id)
);

create index if not exists applications_request_id_idx on public.applications (request_id);
create index if not exists applications_provider_id_idx on public.applications (provider_id);

alter table public.applications enable row level security;

drop trigger if exists set_applications_updated_at on public.applications;
create trigger set_applications_updated_at
before update on public.applications
for each row
execute function public.set_updated_at();

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'applications'
      and policyname = 'applications_select_related'
  ) then
    create policy applications_select_related
      on public.applications
      for select
      to authenticated
      using (
        auth.uid() = provider_id
        or exists (
          select 1
          from public.requests
          where requests.id = applications.request_id
            and requests.user_id = auth.uid()
        )
      );
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'applications'
      and policyname = 'applications_insert_own'
  ) then
    create policy applications_insert_own
      on public.applications
      for insert
      to authenticated
      with check (auth.uid() = provider_id);
  end if;
end
$$;

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (conversation_id, user_id)
);
