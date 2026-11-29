-- QRsa Database Schema
-- Run this in Supabase SQL Editor

-- Enable UUID extension
create extension if not exists "pgcrypto";

-- =====================
-- PROVINCES
-- =====================
create table provinces (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

-- =====================
-- COLLEGES
-- =====================
create table colleges (
  id uuid primary key default gen_random_uuid(),
  province_id uuid references provinces(id) on delete cascade,
  name text not null,
  code text,
  created_at timestamptz default now(),
  unique(province_id, name)
);

-- =====================
-- USERS (LINE-based auth)
-- =====================
create table users (
  id uuid primary key default gen_random_uuid(),
  line_id text not null unique,
  display_name text not null,
  picture_url text,
  role text not null default 'user' check (role in ('super_admin', 'staff', 'user')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- =====================
-- PRE-REGISTERED MEMBERS (from Word import)
-- =====================
create table pre_registered_members (
  id uuid primary key default gen_random_uuid(),
  college_id uuid references colleges(id) on delete cascade,
  seq_no integer,
  full_name text not null,
  position text,
  user_id uuid references users(id) on delete set null,
  is_walk_in boolean default false,
  added_by uuid references users(id),
  created_at timestamptz default now(),
  unique(college_id, full_name)
);

create unique index pre_registered_members_user_id_unique
  on pre_registered_members(user_id) where user_id is not null;

create table user_sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index user_sessions_user_id_idx on user_sessions(user_id);
create index user_sessions_expires_at_idx on user_sessions(expires_at);

-- =====================
-- EVENTS
-- =====================
create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  date_start date not null,
  date_end date not null,
  created_by uuid references users(id),
  created_at timestamptz default now()
);

-- =====================
-- SESSIONS (ช่วงเวลาเช็กชื่อในแต่ละ event)
-- =====================
create table sessions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references events(id) on delete cascade,
  title text not null,
  date date not null,
  start_time time,
  end_time time,
  qr_interval_seconds integer not null default 30,
  is_active boolean default false,
  created_by uuid references users(id),
  created_at timestamptz default now()
);

-- =====================
-- QR TOKENS
-- =====================
create table qr_tokens (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  station_id text not null,
  token text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

create index on qr_tokens(token);
create index on qr_tokens(session_id, expires_at);

-- =====================
-- ATTENDANCE
-- =====================
create table attendance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  user_id uuid references users(id),
  member_id uuid references pre_registered_members(id),
  scanned_at timestamptz default now(),
  qr_token_id uuid references qr_tokens(id),
  station_id text,
  status text not null default 'confirmed' check (status in ('confirmed', 'failed')),
  error_reason text,
  -- 1 user = 1 scan per session
  unique(session_id, user_id)
);

create index on attendance(session_id);
create index on attendance(user_id);

-- =====================
-- STAFF STATIONS
-- =====================
create table staff_stations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  staff_id uuid references users(id),
  station_number integer not null,
  opened_at timestamptz default now(),
  closed_at timestamptz
);

create unique index staff_stations_active_station_unique
  on staff_stations(session_id, station_number) where closed_at is null;

create table app_settings (
  id text primary key default 'default' check (id = 'default'),
  default_qr_interval_seconds integer not null default 30 check (default_qr_interval_seconds between 15 and 300),
  timezone text not null default 'Asia/Bangkok',
  updated_by uuid references users(id),
  updated_at timestamptz not null default now()
);
insert into app_settings (id) values ('default');

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on audit_logs(created_at desc);
create index audit_logs_actor_idx on audit_logs(actor_user_id);

-- =====================
-- RLS POLICIES
-- =====================
alter table provinces enable row level security;
alter table colleges enable row level security;
alter table users enable row level security;
alter table user_sessions enable row level security;
alter table pre_registered_members enable row level security;
alter table events enable row level security;
alter table sessions enable row level security;
alter table qr_tokens enable row level security;
alter table attendance enable row level security;
alter table staff_stations enable row level security;
alter table app_settings enable row level security;
alter table audit_logs enable row level security;

-- Helper: get current user's role from users table
create or replace function get_my_role()
returns text language sql security definer as $$
  select role from users where line_id = auth.uid()::text
$$;

-- Helper: get current user's id
create or replace function get_my_user_id()
returns uuid language sql security definer as $$
  select id from users where line_id = auth.uid()::text
$$;

-- PROVINCES: everyone can read
create policy "provinces_read" on provinces for select using (true);
create policy "provinces_admin_write" on provinces for all using (get_my_role() = 'super_admin');

-- COLLEGES: everyone can read
create policy "colleges_read" on colleges for select using (true);
create policy "colleges_admin_write" on colleges for all using (get_my_role() = 'super_admin');

-- USERS: can read own, admin reads all
create policy "users_read_own" on users for select using (true);
create policy "users_update_own" on users for update using (line_id = auth.uid()::text);
create policy "users_insert" on users for insert with check (true);
create policy "users_admin" on users for all using (get_my_role() = 'super_admin');

-- PRE_REGISTERED_MEMBERS: everyone reads, staff/admin writes
create policy "members_read" on pre_registered_members for select using (true);
create policy "members_staff_insert" on pre_registered_members for insert
  with check (get_my_role() in ('super_admin', 'staff'));
create policy "members_admin_all" on pre_registered_members for all
  using (get_my_role() = 'super_admin');

-- EVENTS: authenticated can read, admin writes
create policy "events_read" on events for select using (true);
create policy "events_admin_write" on events for all using (get_my_role() = 'super_admin');

-- SESSIONS: authenticated can read, admin writes
create policy "sessions_read" on sessions for select using (true);
create policy "sessions_admin_write" on sessions for all using (get_my_role() = 'super_admin');

-- QR_TOKENS: staff/admin writes, all can read (validation is server-side)
create policy "qr_tokens_read" on qr_tokens for select using (true);
create policy "qr_tokens_staff_insert" on qr_tokens for insert
  with check (get_my_role() in ('super_admin', 'staff'));

-- ATTENDANCE: user reads own, staff/admin read all, server inserts
create policy "attendance_read_own" on attendance for select
  using (user_id = get_my_user_id() or get_my_role() in ('super_admin', 'staff'));
create policy "attendance_insert" on attendance for insert with check (true);

-- STAFF_STATIONS: staff/admin
create policy "stations_read" on staff_stations for select using (true);
create policy "stations_staff_write" on staff_stations for all
  using (get_my_role() in ('super_admin', 'staff'));

-- This application authenticates LINE users in the Next.js server and all
-- business queries use server-side authorization. Do not expose business
-- tables through the public anon key. The service role bypasses RLS.
drop policy "provinces_read" on provinces;
drop policy "provinces_admin_write" on provinces;
drop policy "colleges_read" on colleges;
drop policy "colleges_admin_write" on colleges;
drop policy "users_read_own" on users;
drop policy "users_update_own" on users;
drop policy "users_insert" on users;
drop policy "users_admin" on users;
drop policy "members_read" on pre_registered_members;
drop policy "members_staff_insert" on pre_registered_members;
drop policy "members_admin_all" on pre_registered_members;
drop policy "events_read" on events;
drop policy "events_admin_write" on events;
drop policy "sessions_read" on sessions;
drop policy "sessions_admin_write" on sessions;
drop policy "qr_tokens_read" on qr_tokens;
drop policy "qr_tokens_staff_insert" on qr_tokens;
drop policy "attendance_read_own" on attendance;
drop policy "attendance_insert" on attendance;
drop policy "stations_read" on staff_stations;
drop policy "stations_staff_write" on staff_stations;

-- =====================
-- REALTIME
-- =====================
alter publication supabase_realtime add table qr_tokens;
alter publication supabase_realtime add table attendance;
alter publication supabase_realtime add table sessions;
