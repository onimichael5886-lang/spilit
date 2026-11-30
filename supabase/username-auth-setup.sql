-- Spill username-only accounts: additive migration; does not modify existing wall/ad tables.
create table if not exists public.spill_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  school text not null default 'general',
  created_at timestamptz not null default now()
);
alter table public.spill_profiles enable row level security;
-- A logged-in user can read their own profile. Public username directory is intentionally not exposed.
drop policy if exists "Read own Spill profile" on public.spill_profiles;
create policy "Read own Spill profile" on public.spill_profiles
  for select to authenticated using (auth.uid() = id);
-- Inserts/updates are performed by the Edge Function using the service role.
revoke all on public.spill_profiles from anon, authenticated;
grant select on public.spill_profiles to authenticated;
-- IMPORTANT:
-- Deploy the username-auth Edge Function and set USERNAME_AUTH_SECRET,
-- SUPABASE_SERVICE_ROLE_KEY and the standard Supabase URL/anon secrets.
-- Generate a long random USERNAME_AUTH_SECRET and keep it server-side only.
-- Existing get_wall/create_post/like_post RPCs are retained. Review their grants/RLS
-- before production so authenticated posting can be bound to auth.uid() safely.
