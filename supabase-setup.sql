-- ============================================================
-- Run this ONCE in Supabase: SQL Editor > New query > paste > Run
-- ============================================================

-- 1) A private place for each person's saved history and progress
create table if not exists public.user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2) Row Level Security: every person can only see and change their OWN row
alter table public.user_data enable row level security;
drop policy if exists "own select" on public.user_data;
drop policy if exists "own insert" on public.user_data;
drop policy if exists "own update" on public.user_data;
drop policy if exists "own delete" on public.user_data;
create policy "own select" on public.user_data for select using (auth.uid() = user_id);
create policy "own insert" on public.user_data for insert with check (auth.uid() = user_id);
create policy "own update" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own delete" on public.user_data for delete using (auth.uid() = user_id);

-- ============================================================
-- OWNER DASHBOARD QUERIES (optional)
-- Run these any time in the SQL Editor. Only you (the project owner) can see the results.
-- ============================================================

-- How many people joined / are active?
-- select count(*)                                                              as total_users,
--        count(*) filter (where created_at     > now() - interval '7 days')   as joined_last_7_days,
--        count(*) filter (where last_sign_in_at > now() - interval '7 days')  as active_last_7_days
-- from auth.users;

-- Who logged in, and when?
-- select email, created_at as joined, last_sign_in_at as last_login
-- from auth.users order by last_sign_in_at desc nulls last;

-- Signed up but never used the app (nothing saved)?
-- select u.email, u.created_at
-- from auth.users u
-- left join public.user_data d on d.user_id = u.id
-- where d.user_id is null
--    or jsonb_array_length(coalesce(d.data->'hist', '[]'::jsonb)) = 0;
