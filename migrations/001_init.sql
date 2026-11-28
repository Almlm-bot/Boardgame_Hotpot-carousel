create table if not exists users (
  id text primary key,
  username text unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  token text primary key,
  user_id text not null references users (id),
  expires_at timestamptz not null
);

create index if not exists sessions_user_id_idx on sessions (user_id);

create table if not exists rooms (
  code text primary key,
  host_id text not null references users (id),
  password_hash text,
  version integer not null default 1,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists matches (
  id text primary key,
  room_code text not null,
  summary jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists surveys (
  id text primary key,
  match_id text not null references matches (id),
  user_id text not null references users (id),
  skipped boolean not null default false,
  answers jsonb,
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);
