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
-- Everyone who has opened a class, so people can see they are not alone in it.
create table if not exists phones (
  course text not null references courses(code) on delete cascade,
  device text not null,
  since timestamptz not null default now(),
  primary key (course, device)
);
-- What lost people, in their own words. One per person, because two people can be lost for different reasons,
-- and one more for what is still unclear after an explanation.
create table if not exists questions (
  id text primary key,
  moment_id text not null references moments(id) on delete cascade,
  device text not null,
  body text not null,
  follow_up boolean not null default false,
  created_at timestamptz not null default now(),
  unique (moment_id, device, follow_up)
);
create table if not exists question_reports (
  question_id text not null references questions(id) on delete cascade,
  device text not null,
  primary key (question_id, device)
);
-- Which explanation did it, and when I last looked.
alter table members add column if not exists helped text references explanations(id) on delete set null;
alter table members add column if not exists seen_at timestamptz;
create index if not exists members_by_helped on members (helped);
-- How many thanks the author has already seen.
alter table explanations add column if not exists thanks_seen int not null default 0;
create index if not exists explanations_by_device on explanations (device);
-- Phones that asked to be told.
create table if not exists subscriptions (
  endpoint text primary key,
  device text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists subscriptions_by_device on subscriptions (device);
create table if not exists settings (
  key text primary key,
  value text not null
);
-- Moves older data once.
do $$ begin
  if not exists (select 1 from settings where key = 'moved-questions') then
    insert into questions (id, moment_id, device, body, created_at)
      select 'q-' || id, id, words_by, words, at from moments where words is not null and words_by is not null
      on conflict do nothing;
    insert into phones (course, device, since)
      select m.course, x.device, min(m.at) from members x join moments m on m.id = x.moment_id group by 1, 2
      on conflict do nothing;
    insert into settings (key, value) values ('moved-questions', 'done');
  end if;
end $$;
`;
