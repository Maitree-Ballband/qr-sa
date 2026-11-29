begin;

-- Security hardening for the LINE-based server session architecture.
-- Browser/anon clients must not read or mutate business tables directly;
-- all access is mediated by authenticated Next.js API routes.

drop policy if exists "provinces_read" on provinces;
drop policy if exists "provinces_admin_write" on provinces;
drop policy if exists "colleges_read" on colleges;
drop policy if exists "colleges_admin_write" on colleges;
drop policy if exists "users_read_own" on users;
drop policy if exists "users_update_own" on users;
drop policy if exists "users_insert" on users;
drop policy if exists "users_admin" on users;
drop policy if exists "members_read" on pre_registered_members;
drop policy if exists "members_staff_insert" on pre_registered_members;
drop policy if exists "members_admin_all" on pre_registered_members;
drop policy if exists "events_read" on events;
drop policy if exists "events_admin_write" on events;
drop policy if exists "sessions_read" on sessions;
drop policy if exists "sessions_admin_write" on sessions;
drop policy if exists "qr_tokens_read" on qr_tokens;
drop policy if exists "qr_tokens_staff_insert" on qr_tokens;
drop policy if exists "attendance_read_own" on attendance;
drop policy if exists "attendance_insert" on attendance;
drop policy if exists "stations_read" on staff_stations;
drop policy if exists "stations_staff_write" on staff_stations;

-- One LINE account may claim only one participant record.
create unique index if not exists pre_registered_members_user_id_unique
  on pre_registered_members(user_id) where user_id is not null;

create table if not exists user_sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists user_sessions_user_id_idx on user_sessions(user_id);
create index if not exists user_sessions_expires_at_idx on user_sessions(expires_at);
alter table user_sessions enable row level security;

-- Allow stations to be reused after release while preventing two active
-- operators from claiming the same station at the same time.
alter table staff_stations drop constraint if exists staff_stations_session_id_station_number_key;
create unique index if not exists staff_stations_active_station_unique
  on staff_stations(session_id, station_number) where closed_at is null;

create table if not exists app_settings (
  id text primary key default 'default' check (id = 'default'),
  default_qr_interval_seconds integer not null default 30 check (default_qr_interval_seconds between 15 and 300),
  timezone text not null default 'Asia/Bangkok',
  updated_by uuid references users(id),
  updated_at timestamptz not null default now()
);
insert into app_settings (id) values ('default') on conflict (id) do nothing;
alter table app_settings enable row level security;

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_created_at_idx on audit_logs(created_at desc);
create index if not exists audit_logs_actor_idx on audit_logs(actor_user_id);
alter table audit_logs enable row level security;

commit;
