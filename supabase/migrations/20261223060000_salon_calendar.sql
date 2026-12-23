-- Nail salon calendar: bookings, turns and iPhone calendar links.
--
-- This lives in the Moon Tea project but shares nothing with it: every table
-- starts with salon_ and none references a Moon Tea table. As with
-- staff_schedule, RLS is on with NO policies and the browser keys have no
-- grants, so only the salon site's server (service role) can read or write.
--
-- Every row carries salon_id, so more salons can be added later. The
-- (salon_id, id) foreign keys stop a row from pointing at another salon.

create table public.salon_salons (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (length(name) between 1 and 60),
  open_min     smallint not null default 570,   -- minutes after midnight, salon time
  close_min    smallint not null default 1140,
  request_turn numeric(2,1) not null default 0.5 check (request_turn in (0, 0.5, 1)),
  time_zone    text not null default 'America/Chicago',
  changed_at   timestamptz not null default now(), -- moves on every write; phones poll it
  created_at   timestamptz not null default now(),
  check (open_min >= 0 and close_min <= 1440 and open_min < close_min)
);

-- Everyone with a link. is_tech gives them a column on the calendar.
create table public.salon_people (
  id                        uuid primary key default gen_random_uuid(),
  salon_id                  uuid not null references public.salon_salons(id) on delete cascade,
  name                      text not null check (length(name) between 1 and 40),
  role                      text not null default 'viewer' check (role in ('owner', 'editor', 'viewer')),
  is_tech                   boolean not null default true,
  color                     smallint not null default 0,
  sort                      integer not null default 0,
  cant                      uuid[] not null default '{}', -- services they don't do
  active                    boolean not null default true,
  link_hash                 text unique,          -- sha-256 of their private link's token
  calendar_token            text not null unique, -- the secret in their iPhone calendar link
  phone_calendar_url        text,                 -- public iCloud calendar with their personal time
  phone_calendar_checked_at timestamptz,
  phone_calendar_error      text,
  created_at                timestamptz not null default now(),
  unique (salon_id, id)
);

create table public.salon_services (
  id       uuid primary key default gen_random_uuid(),
  salon_id uuid not null references public.salon_salons(id) on delete cascade,
  name     text not null check (length(name) between 1 and 40),
  mins     smallint not null check (mins between 5 and 480),
  turn     numeric(2,1) not null check (turn in (0, 0.5, 1)),
  sort     integer not null default 0,
  active   boolean not null default true
);
create index salon_services_salon_idx on public.salon_services (salon_id);

create table public.salon_jobs (
  id          uuid primary key,
  salon_id    uuid not null references public.salon_salons(id) on delete cascade,
  day         date not null,
  kind        text not null check (kind in ('appt', 'walk', 'block')),
  status      text not null check (status in ('booked', 'waiting', 'working', 'done', 'gone')),
  name        text not null default '',
  phone       text not null default '',
  note        text not null default '',
  service_ids uuid[] not null default '{}',
  label       text not null default '',
  mins        smallint not null check (mins between 1 and 720),
  turn        numeric(3,1) not null default 0,
  person_id   uuid,                               -- null = any tech
  requested   boolean not null default false,     -- the client asked for this tech
  start_min   smallint,
  began_min   smallint,
  ended_min   smallint,
  arrived_min smallint,
  told_min    smallint,                           -- the time a walk-in was quoted
  updated_by  uuid,
  updated_at  timestamptz not null default now(),
  foreign key (salon_id, person_id) references public.salon_people (salon_id, id)
);
create index salon_jobs_day_idx on public.salon_jobs (salon_id, day);

create table public.salon_shifts (
  salon_id  uuid not null references public.salon_salons(id) on delete cascade,
  day       date not null,
  person_id uuid not null,
  in_min    smallint not null,
  out_min   smallint,
  on_break  boolean not null default false,
  primary key (day, person_id),
  foreign key (salon_id, person_id) references public.salon_people (salon_id, id)
);
create index salon_shifts_day_idx on public.salon_shifts (salon_id, day);

create table public.salon_turn_adjustments (
  id         uuid primary key,
  salon_id   uuid not null references public.salon_salons(id) on delete cascade,
  day        date not null,
  person_id  uuid not null,
  amount     numeric(3,1) not null,
  reason     text not null check (length(reason) between 1 and 80),
  at_min     smallint not null,
  by_person  uuid,
  foreign key (salon_id, person_id) references public.salon_people (salon_id, id)
);
create index salon_turn_adjustments_day_idx on public.salon_turn_adjustments (salon_id, day);

-- Busy times copied from people's phones. Only the times: never the titles.
create table public.salon_phone_busy (
  id        bigint generated always as identity primary key,
  salon_id  uuid not null references public.salon_salons(id) on delete cascade,
  person_id uuid not null,
  starts_at timestamptz not null,
  ends_at   timestamptz not null,
  check (ends_at > starts_at),
  foreign key (salon_id, person_id) references public.salon_people (salon_id, id) on delete cascade
);
create index salon_phone_busy_idx on public.salon_phone_busy (salon_id, ends_at);

alter table public.salon_salons           enable row level security;
alter table public.salon_people           enable row level security;
alter table public.salon_services         enable row level security;
alter table public.salon_jobs             enable row level security;
alter table public.salon_shifts           enable row level security;
alter table public.salon_turn_adjustments enable row level security;
alter table public.salon_phone_busy       enable row level security;

revoke all on public.salon_salons, public.salon_people, public.salon_services, public.salon_jobs,
  public.salon_shifts, public.salon_turn_adjustments, public.salon_phone_busy from anon, authenticated;
grant select, insert, update, delete on public.salon_salons, public.salon_people, public.salon_services,
  public.salon_jobs, public.salon_shifts, public.salon_turn_adjustments, public.salon_phone_busy to service_role;
