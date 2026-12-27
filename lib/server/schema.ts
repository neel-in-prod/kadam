/** Everything Kadam keeps online. It is used only by people who create or ask to join a group. */
export const SCHEMA = [
  // `token_hash` identifies a phone. The token itself is only in that phone's cookie.
  `create table if not exists people (
    id uuid primary key,
    token_hash text not null unique,
    name text not null,
    lang text not null,
    goal int not null,
    minutes int not null default 0,
    minutes_on text not null default '',
    created_at timestamptz not null default now()
  )`,
  // `streak_ends` is the last day the streak lasts without another active day.
  `alter table people add column if not exists streak int not null default 0,
     add column if not exists streak_ends text not null default ''`,
  `create table if not exists groups (
    id uuid primary key,
    admin_id uuid not null references people(id),
    name text not null,
    activity text not null,
    area text not null,
    max_members int not null,
    public boolean not null,
    invite text not null unique,
    created_at timestamptz not null default now()
  )`,
  // Where the admin's chosen place is. Groups made before this have none, and aren't in the public list.
  `alter table groups add column if not exists lat double precision, add column if not exists lon double precision`,
  // One row: when the map service may be asked again.
  `create table if not exists map_turn (id int primary key, free_at timestamptz not null)`,
  // `read_id` is the newest message this person has seen. Null means they haven't opened the group since joining.
  `create table if not exists members (
    group_id uuid not null references groups(id) on delete cascade,
    person_id uuid not null references people(id) on delete cascade,
    status text not null check (status in ('pending', 'member', 'blocked')),
    read_id int,
    since timestamptz not null default now(),
    primary key (group_id, person_id)
  )`,
  `create index if not exists members_by_person on members (person_id, status)`,
  `create table if not exists messages (
    id int generated always as identity primary key,
    group_id uuid not null references groups(id) on delete cascade,
    person_id uuid not null references people(id) on delete cascade,
    lang text not null,
    text text not null,
    deleted boolean not null default false,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists messages_by_group on messages (group_id, id)`,
  `create table if not exists translations (
    message_id int not null references messages(id) on delete cascade,
    lang text not null,
    text text not null,
    primary key (message_id, lang)
  )`,
  // Reports about an admin stay here for the Kadam team, because that admin can't judge them.
  `create table if not exists reports (
    message_id int not null references messages(id) on delete cascade,
    person_id uuid not null references people(id) on delete cascade,
    text text not null,
    created_at timestamptz not null default now(),
    primary key (message_id, person_id)
  )`,
  // Uses of voice and place search by internet connection, for people without an ID. Only today's are kept.
  `create table if not exists visits (
    day text not null,
    visitor text not null,
    kind text not null,
    used int not null,
    primary key (day, visitor, kind)
  )`,
  `create table if not exists usage (
    day text not null,
    person_id uuid not null references people(id) on delete cascade,
    kind text not null,
    used int not null,
    primary key (day, person_id, kind)
  )`,
];
