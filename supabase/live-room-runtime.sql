alter table public.bayom_live_sessions add column if not exists revision bigint not null default 0;
alter table public.bayom_participants add column if not exists custom_avatar_data_url text;
alter table public.bayom_participants add column if not exists last_seen_at timestamptz not null default now();
alter table public.bayom_live_sessions add column if not exists finished_at timestamptz;
alter table public.bayom_answers add column if not exists score integer not null default 0;
create index if not exists bayom_participants_session_idx on public.bayom_participants(session_id);
create index if not exists bayom_live_sessions_owner_idx on public.bayom_live_sessions(owner_id,created_at desc);