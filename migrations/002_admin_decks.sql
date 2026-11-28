alter table users add column if not exists is_admin boolean not null default false;

create table if not exists game_settings (
  id text primary key,
  decks jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
