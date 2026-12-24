/** Everything is keyed by course and calendar day, so nobody has to set up each lecture. */
export const SCHEMA = `
create table if not exists courses (
  code text primary key,
  name text not null,
  created_at timestamptz not null default now()
);
create table if not exists media (
  id text primary key,
  mime text not null,
  base64 text not null
);
alter table media add column if not exists created_at timestamptz not null default now();
create index if not exists media_by_time on media (created_at);
-- Who started a class lately, as a hash that changes every day. Only used for limits.
create table if not exists class_starts (
  who text not null,
  at timestamptz not null default now()
);
create index if not exists class_starts_by_time on class_starts (at);
create table if not exists moments (
  id text primary key,
  course text not null references courses(code) on delete cascade,
  day date not null,
  at timestamptz not null,
  words text,
  words_by text
);
create index if not exists moments_by_day on moments (course, day, at);
create table if not exists members (
  moment_id text not null references moments(id) on delete cascade,
  device text not null,
  status text not null default 'lost' check (status in ('lost', 'got-it')),
  primary key (moment_id, device)
);
create index if not exists members_by_device on members (device);
create table if not exists taps (
  id text primary key,
  moment_id text not null references moments(id) on delete cascade,
  device text not null,
  at timestamptz not null,
  photo text references media(id)
);
create index if not exists taps_by_moment on taps (moment_id);
create table if not exists explanations (
  id text primary key,
  moment_id text not null references moments(id) on delete cascade,
  device text not null,
  body text not null default '',
  photo text references media(id),
  voice text references media(id),
  voice_seconds int,
  created_at timestamptz not null default now()
);
create index if not exists explanations_by_moment on explanations (moment_id, created_at);
create table if not exists reports (
  explanation_id text not null references explanations(id) on delete cascade,
  device text not null,
  primary key (explanation_id, device)
);
`;
