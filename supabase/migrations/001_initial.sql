create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_id uuid unique,
  name text not null,
  last_name text,
  email text unique not null,
  department text,
  position text,
  phone text,
  joined_at date,
  role text not null default 'Usuario solicitante'
    check (role in ('Administrador', 'Supervisor', 'Técnico', 'Usuario solicitante')),
  status text not null default 'Activo'
    check (status in ('Activo', 'Inactivo')),
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  tag text unique not null,
  serial text,
  brand text,
  model text not null,
  type text not null,
  processor text,
  ram text,
  storage text,
  os text,
  responsible_id uuid references public.profiles(id),
  department text,
  location text,
  acquired_at date,
  warranty_until date,
  status text not null
    check (status in ('Disponible', 'Asignado', 'En reparación', 'En mantenimiento', 'Dado de baja')),
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  requester_id uuid references public.profiles(id),
  asset_id uuid references public.assets(id),
  technician_id uuid references public.profiles(id),
  monitor_service_id uuid,
  category text not null,
  priority text not null,
  status text not null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.ticket_comments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.tickets(id) on delete cascade,
  author_id uuid references public.profiles(id),
  text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null,
  endpoint text not null,
  status text not null,
  uptime numeric(5,2) not null default 100,
  last_check timestamptz,
  simulated boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.service_checks (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  status text not null,
  result text,
  checked_at timestamptz not null default now()
);

create table if not exists public.service_interruptions (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  status text not null,
  note text,
  started_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.maintenance_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  asset_id uuid references public.assets(id),
  responsible_id uuid references public.profiles(id),
  responsible_name text,
  date date not null,
  priority text not null,
  status text not null,
  cost numeric(12,2) not null default 0,
  observations text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_comments enable row level security;
alter table public.services enable row level security;
alter table public.service_checks enable row level security;
alter table public.service_interruptions enable row level security;
alter table public.maintenance_tasks enable row level security;

create policy "Authenticated users can read profiles" on public.profiles
  for select to authenticated using (true);
create policy "Profiles maintain their own row" on public.profiles
  for all to authenticated
  using (auth_id = auth.uid())
  with check (auth_id = auth.uid());

create policy "Authenticated users can read assets" on public.assets
  for select to authenticated using (true);
create policy "Authenticated users can manage assets" on public.assets
  for all to authenticated using (true) with check (true);

create policy "Authenticated users manage tickets" on public.tickets
  for all to authenticated using (true) with check (true);
create policy "Authenticated users manage ticket comments" on public.ticket_comments
  for all to authenticated using (true) with check (true);
create policy "Authenticated users manage services" on public.services
  for all to authenticated using (true) with check (true);
create policy "Authenticated users manage service checks" on public.service_checks
  for all to authenticated using (true) with check (true);
create policy "Authenticated users manage interruptions" on public.service_interruptions
  for all to authenticated using (true) with check (true);
create policy "Authenticated users manage maintenance" on public.maintenance_tasks
  for all to authenticated using (true) with check (true);
