begin;
create table if not exists public.bayom_shared_models(token uuid primary key default gen_random_uuid(),activity_id uuid not null references public.bayom_activities(id) on delete cascade,owner_id uuid not null references auth.users(id) on delete cascade,model jsonb not null,created_at timestamptz not null default now(),unique(activity_id));
create table if not exists public.bayom_feedback_reports(session_id uuid primary key references public.bayom_live_sessions(id) on delete cascade,owner_id uuid not null references auth.users(id) on delete cascade,document text not null,status text not null default 'pending' check(status in ('pending','sending','sent','failed')),provider_id text,updated_at timestamptz not null default now());
alter table public.bayom_shared_models enable row level security;
alter table public.bayom_feedback_reports enable row level security;
revoke all on public.bayom_shared_models,public.bayom_feedback_reports from public,anon,authenticated;
grant select,insert,update,delete on public.bayom_shared_models,public.bayom_feedback_reports to service_role;
commit;