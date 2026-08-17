-- ============================================================
-- QueueDoc — Initial schema, RPCs, RLS, realtime, seed data
-- Run once in the Supabase SQL Editor.
-- ============================================================

-- ---------- Tables ----------

create table if not exists public.users (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text unique,
  phone       text unique,
  role        text not null default 'PATIENT'
              check (role in ('PATIENT','DOCTOR','RECEPTIONIST','ADMIN')),
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.doctors (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid references public.users(id) on delete set null,
  specialization      text not null,
  registration_number text,
  bio                 text,
  consultation_fee    numeric(10,2) default 0,
  verification_status text not null default 'PENDING_VERIFICATION'
                      check (verification_status in ('PENDING_VERIFICATION','VERIFIED','REJECTED')),
  created_at          timestamptz not null default now()
);

create table if not exists public.clinics (
  id              uuid primary key default gen_random_uuid(),
  doctor_id       uuid not null references public.doctors(id) on delete cascade,
  name            text not null,
  slug            text not null unique,
  address         text,
  city            text,
  latitude        double precision,
  longitude       double precision,
  phone           text,
  opening_time    time,
  closing_time    time,
  avg_consult_min int not null default 5 check (avg_consult_min between 1 and 120),
  created_at      timestamptz not null default now()
);

create table if not exists public.queues (
  id            uuid primary key default gen_random_uuid(),
  clinic_id     uuid not null references public.clinics(id) on delete cascade,
  doctor_id     uuid not null references public.doctors(id) on delete cascade,
  queue_date    date not null,
  status        text not null default 'NOT_STARTED'
                check (status in ('NOT_STARTED','ACTIVE','PAUSED','COMPLETED')),
  current_token int,
  started_at    timestamptz,
  ended_at      timestamptz,
  created_at    timestamptz not null default now(),
  unique (clinic_id, queue_date)
);

create table if not exists public.queue_entries (
  id                       uuid primary key default gen_random_uuid(),
  queue_id                 uuid not null references public.queues(id) on delete cascade,
  patient_id               uuid references public.users(id) on delete set null,
  token_number             int not null,
  status                   text not null default 'WAITING'
                           check (status in ('WAITING','CALLED','CONSULTING','COMPLETED','SKIPPED','CANCELLED','NO_SHOW')),
  name                     text not null,
  phone                    text not null,
  age                      int,
  gender                   text,
  reason                   text,
  estimated_wait_time      int,
  joined_at                timestamptz not null default now(),
  called_at                timestamptz,
  consultation_started_at  timestamptz,
  completed_at             timestamptz,
  unique (queue_id, token_number)
);

create table if not exists public.appointments (
  id               uuid primary key default gen_random_uuid(),
  doctor_id        uuid not null references public.doctors(id) on delete cascade,
  patient_id       uuid references public.users(id) on delete set null,
  clinic_id        uuid not null references public.clinics(id) on delete cascade,
  appointment_date date not null,
  appointment_time time not null,
  status           text not null default 'SCHEDULED'
                   check (status in ('SCHEDULED','CONFIRMED','COMPLETED','CANCELLED','NO_SHOW')),
  notes            text,
  created_at       timestamptz not null default now()
);

create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users(id) on delete cascade,
  title      text not null,
  message    text not null,
  type       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_queue_entries_queue on public.queue_entries (queue_id, token_number);
create index if not exists idx_queues_clinic_date on public.queues (clinic_id, queue_date);
create index if not exists idx_appointments_clinic on public.appointments (clinic_id, appointment_date);

-- ---------- Public read-only view (no patient PII) ----------
-- security_invoker = on: the view runs with the caller's permissions and
-- respects RLS on queue_entries, instead of bypassing it as the owner.
-- The anon/authenticated roles are covered by the "queue_entries pilot read"
-- policy below, so access stays identical — but enforced by table RLS.

create or replace view public.queue_entries_public
with (security_invoker = on) as
select
  id,
  queue_id,
  token_number,
  status,
  joined_at,
  called_at,
  consultation_started_at,
  completed_at
from public.queue_entries;

alter view public.queue_entries_public set (security_invoker = on);

-- ---------- Row Level Security ----------

alter table public.users          enable row level security;
alter table public.doctors        enable row level security;
alter table public.clinics        enable row level security;
alter table public.queues         enable row level security;
alter table public.queue_entries  enable row level security;
alter table public.appointments   enable row level security;
alter table public.notifications  enable row level security;

-- Public profile data is readable by everyone (clinic cards, queue status).
drop policy if exists "clinics readable" on public.clinics;
drop policy if exists "doctors readable" on public.doctors;
drop policy if exists "queues readable"  on public.queues;
create policy "clinics readable" on public.clinics  for select to anon, authenticated using (true);
create policy "doctors readable" on public.doctors  for select to anon, authenticated using (true);
create policy "queues readable"  on public.queues   for select to anon, authenticated using (true);

-- users: PILOT-ONLY read policy so doctor profiles can be displayed.
-- PRODUCTION TODO: authenticated-only policies when auth ships.
drop policy if exists "users pilot read" on public.users;
create policy "users pilot read" on public.users for select to anon, authenticated using (true);

-- queue_entries: PILOT-ONLY policy. The single-clinic demo relies on anonymous
-- access + Realtime events for both patient and staff pages.
-- PRODUCTION TODO: replace with authenticated-only policies (patients see only
-- their own row; doctors see only their own clinic's rows) when auth ships.
drop policy if exists "queue_entries pilot read" on public.queue_entries;
create policy "queue_entries pilot read" on public.queue_entries
  for select to anon, authenticated using (true);

-- users / appointments / notifications: no anonymous access in the pilot.

-- ---------- Helpers ----------

create or replace function public.clinic_local_date()
returns date
language sql
stable
as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

create or replace function public.get_today_queue(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic public.clinics%rowtype;
  v_queue  public.queues%rowtype;
begin
  select * into v_clinic from public.clinics where slug = p_slug;
  if not found then
    raise exception 'Clinic not found';
  end if;

  select * into v_queue
  from public.queues
  where clinic_id = v_clinic.id and queue_date = public.clinic_local_date()
  limit 1;

  if not found then
    insert into public.queues (clinic_id, doctor_id, queue_date, status)
    values (v_clinic.id, v_clinic.doctor_id, public.clinic_local_date(), 'NOT_STARTED')
    returning * into v_queue;
  end if;

  return jsonb_build_object(
    'clinic', to_jsonb(v_clinic),
    'queue',  to_jsonb(v_queue)
  );
end;
$$;

-- ---------- Patient RPC ----------

create or replace function public.join_queue(
  p_clinic_slug text,
  p_name text,
  p_phone text,
  p_age int default null,
  p_gender text default null,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_clinic  public.clinics%rowtype;
  v_queue   public.queues%rowtype;
  v_token   int;
  v_entry   public.queue_entries%rowtype;
  v_ahead   int;
begin
  select * into v_clinic from public.clinics where slug = p_clinic_slug;
  if not found then
    raise exception 'Clinic not found';
  end if;

  select * into v_queue
  from public.queues
  where clinic_id = v_clinic.id and queue_date = public.clinic_local_date()
  order by created_at desc
  limit 1;

  if not found or v_queue.status <> 'ACTIVE' then
    raise exception 'This clinic queue is not accepting patients right now';
  end if;

  select coalesce(max(token_number), 0) + 1 into v_token
  from public.queue_entries where queue_id = v_queue.id;

  insert into public.queue_entries
    (queue_id, token_number, status, name, phone, age, gender, reason,
     estimated_wait_time)
  values
    (v_queue.id, v_token, 'WAITING', p_name, p_phone, p_age, p_gender, p_reason,
     v_clinic.avg_consult_min)
  returning * into v_entry;

  select count(*) into v_ahead
  from public.queue_entries
  where queue_id = v_queue.id
    and token_number < v_token
    and status in ('WAITING','CALLED','CONSULTING');

  return jsonb_build_object(
    'entry_id',       v_entry.id,
    'queue_id',       v_queue.id,
    'token_number',   v_entry.token_number,
    'status',         v_entry.status,
    'patients_ahead', v_ahead,
    'estimated_wait', v_ahead * v_clinic.avg_consult_min
  );
end;
$$;

create or replace function public.patient_cancel(p_entry_id uuid, p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.queue_entries
  set status = 'CANCELLED'
  where id = p_entry_id
    and phone = p_phone
    and status = 'WAITING';
  if not found then
    raise exception 'Cannot cancel this entry';
  end if;
end;
$$;

-- ---------- Staff RPCs (pilot: protected by app-level PIN) ----------

create or replace function public.staff_start_queue(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_queue public.queues%rowtype;
begin
  select q.* into v_queue
  from public.queues q
  join public.clinics c on c.id = q.clinic_id
  where c.slug = p_slug and q.queue_date = public.clinic_local_date()
  order by q.created_at desc
  limit 1;

  if not found then
    raise exception 'Queue not found for today';
  end if;

  update public.queues
  set status = 'ACTIVE', started_at = now()
  where id = v_queue.id
  returning * into v_queue;

  return to_jsonb(v_queue);
end;
$$;

create or replace function public.staff_set_queue_status(p_slug text, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_queue public.queues%rowtype;
begin
  if p_status not in ('ACTIVE','PAUSED','COMPLETED') then
    raise exception 'Invalid queue status';
  end if;

  select q.* into v_queue
  from public.queues q
  join public.clinics c on c.id = q.clinic_id
  where c.slug = p_slug and q.queue_date = public.clinic_local_date()
  order by q.created_at desc
  limit 1;

  if not found then
    raise exception 'Queue not found for today';
  end if;

  update public.queues
  set status = p_status,
      started_at = case when p_status = 'ACTIVE' then now() else started_at end,
      ended_at   = case when p_status = 'COMPLETED' then now() else ended_at end
  where id = v_queue.id
  returning * into v_queue;

  return to_jsonb(v_queue);
end;
$$;

create or replace function public.staff_call_next(p_slug text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_queue public.queues%rowtype;
  v_entry public.queue_entries%rowtype;
begin
  select q.* into v_queue
  from public.queues q
  join public.clinics c on c.id = q.clinic_id
  where c.slug = p_slug and q.queue_date = public.clinic_local_date()
  order by q.created_at desc
  limit 1;

  if not found or v_queue.status not in ('ACTIVE','PAUSED') then
    raise exception 'Queue is not active';
  end if;

  select * into v_entry
  from public.queue_entries
  where queue_id = v_queue.id and status = 'WAITING'
  order by token_number
  limit 1;

  if not found then
    raise exception 'No patients waiting';
  end if;

  update public.queue_entries
  set status = 'CALLED', called_at = now()
  where id = v_entry.id
  returning * into v_entry;

  update public.queues set current_token = v_entry.token_number where id = v_queue.id;

  return to_jsonb(v_entry);
end;
$$;

create or replace function public.staff_advance_entry(p_entry_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_action = 'START' then
    update public.queue_entries
    set status = 'CONSULTING', consultation_started_at = now()
    where id = p_entry_id and status = 'CALLED';
  elsif p_action = 'COMPLETE' then
    update public.queue_entries
    set status = 'COMPLETED', completed_at = now()
    where id = p_entry_id and status = 'CONSULTING';
  elsif p_action = 'SKIP' then
    update public.queue_entries
    set status = 'SKIPPED'
    where id = p_entry_id and status = 'WAITING';
  elsif p_action = 'NO_SHOW' then
    update public.queue_entries
    set status = 'NO_SHOW'
    where id = p_entry_id and status = 'CALLED';
  else
    raise exception 'Invalid action';
  end if;

  if not found then
    raise exception 'Entry not in a valid state for this action';
  end if;
end;
$$;

create or replace function public.staff_add_walkin(
  p_slug text,
  p_name text,
  p_phone text,
  p_age int default null,
  p_gender text default null,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  return public.join_queue(p_slug, p_name, p_phone, p_age, p_gender, p_reason);
end;
$$;

create or replace function public.staff_update_avg_consult(p_slug text, p_minutes int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_minutes between 1 and 120 then
    update public.clinics
    set avg_consult_min = p_minutes
    where slug = p_slug;
  else
    raise exception 'Consultation time must be between 1 and 120 minutes';
  end if;
end;
$$;

create or replace function public.staff_update_clinic(
  p_slug text,
  p_clinic_name text,
  p_doctor_name text,
  p_address text default null,
  p_phone text default null,
  p_specialization text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.clinics
  set name = p_clinic_name, address = p_address, phone = p_phone
  where slug = p_slug;

  update public.doctors d
  set specialization = coalesce(p_specialization, d.specialization)
  from public.clinics c
  where c.doctor_id = d.id and c.slug = p_slug;

  update public.users u
  set name = p_doctor_name
  from public.clinics c
  join public.doctors d on d.id = c.doctor_id
  where u.id = d.user_id and c.slug = p_slug;
end;
$$;

-- ---------- Grants ----------

grant usage on schema public to anon, authenticated;
grant select on public.clinics, public.doctors, public.queues to anon, authenticated;
grant select on public.users to anon, authenticated;
grant select on public.queue_entries to anon, authenticated;
grant select on public.queue_entries_public to anon, authenticated;
grant execute on function public.clinic_local_date() to anon, authenticated;
grant execute on function public.get_today_queue(text) to anon, authenticated;
grant execute on function public.join_queue(text, text, text, int, text, text) to anon, authenticated;
grant execute on function public.patient_cancel(uuid, text) to anon, authenticated;
grant execute on function public.staff_start_queue(text) to anon, authenticated;
grant execute on function public.staff_set_queue_status(text, text) to anon, authenticated;
grant execute on function public.staff_call_next(text) to anon, authenticated;
grant execute on function public.staff_advance_entry(uuid, text) to anon, authenticated;
grant execute on function public.staff_add_walkin(text, text, text, int, text, text) to anon, authenticated;
grant execute on function public.staff_update_avg_consult(text, int) to anon, authenticated;
grant execute on function public.staff_update_clinic(text, text, text, text, text, text) to anon, authenticated;

-- ---------- Realtime ----------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'queue_entries'
  ) then
    alter publication supabase_realtime add table public.queue_entries;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'queues'
  ) then
    alter publication supabase_realtime add table public.queues;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'clinics'
  ) then
    alter publication supabase_realtime add table public.clinics;
  end if;
end $$;

-- ---------- Seed data (pilot clinic — no fake queue entries) ----------

insert into public.users (id, name, email, phone, role)
values (
  '00000000-0000-0000-0000-000000000001',
  'Dr. Meera Sharma',
  'dr.meera.sharma@example.com',
  '+91 731 400 1234',
  'DOCTOR'
) on conflict (id) do nothing;

insert into public.doctors (id, user_id, specialization, registration_number, bio, consultation_fee, verification_status)
values (
  '00000000-0000-0000-0000-000000000002',
  '00000000-0000-0000-0000-000000000001',
  'General Physician',
  'MP-2020-00417',
  'Family physician with 12 years of experience in general medicine, preventive care and chronic condition management.',
  300,
  'VERIFIED'
) on conflict (id) do nothing;

insert into public.clinics (id, doctor_id, name, slug, address, city, phone, opening_time, closing_time, avg_consult_min)
values (
  '00000000-0000-0000-0000-000000000003',
  '00000000-0000-0000-0000-000000000002',
  'Indore Family Clinic',
  'indore-family-clinic',
  '12 MG Road, Vijay Nagar, Indore',
  'Indore, Madhya Pradesh',
  '+91 731 400 1234',
  '09:00',
  '20:00',
  5
) on conflict (id) do nothing;

insert into public.queues (clinic_id, doctor_id, queue_date, status)
select id, doctor_id, public.clinic_local_date(), 'NOT_STARTED'
from public.clinics
where slug = 'indore-family-clinic'
on conflict (clinic_id, queue_date) do nothing;
