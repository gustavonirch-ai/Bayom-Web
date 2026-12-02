-- Rate limit per normalized email, keyed by server-side HMAC.
create table if not exists public.bayom_recovery_throttle (email_hash text primary key, requested_at timestamptz not null default now());
alter table public.bayom_recovery_throttle enable row level security;
revoke all on table public.bayom_recovery_throttle from public, anon, authenticated;
grant select,insert,update,delete on table public.bayom_recovery_throttle to service_role;
create or replace function public.bayom_reserve_recovery(p_hash text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare acquired boolean;
begin
 if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then return false; end if;
 insert into public.bayom_recovery_throttle as t(email_hash,requested_at) values (p_hash,now())
 on conflict (email_hash) do update set requested_at=excluded.requested_at
 where t.requested_at <= now() - interval '60 seconds'
 returning true into acquired;
 return coalesce(acquired,false);
end; $$;
revoke all on function public.bayom_reserve_recovery(text) from public, anon, authenticated;
grant execute on function public.bayom_reserve_recovery(text) to service_role;