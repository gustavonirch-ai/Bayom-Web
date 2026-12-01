-- Run after creating and confirming the designated account in Supabase Auth.
create table if not exists public.bayom_custom_avatar_permissions (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.bayom_custom_avatar_permissions enable row level security;
revoke all on public.bayom_custom_avatar_permissions from anon, authenticated;
grant select on public.bayom_custom_avatar_permissions to authenticated;
drop policy if exists own_avatar_permission on public.bayom_custom_avatar_permissions;
create policy own_avatar_permission on public.bayom_custom_avatar_permissions for select to authenticated using ((select auth.uid())=user_id);
-- Grant via SQL Editor to the verified user ID, not via a client.
-- insert into public.bayom_custom_avatar_permissions(user_id) values ('<verified-user-uuid>');
