-- ============================================================================
-- ARKA 3D DESIGN — Consultation Inquiries Table & Row Level Security (Supabase)
-- ============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> New query
--   2. Paste this entire file and click "Run"
--   3. Public visitors can INSERT inquiries only; only the authenticated studio
--      admin can SELECT, UPDATE, and DELETE inquiries in /admin.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLE & INDEXES
-- ----------------------------------------------------------------------------

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(trim(name)) >= 2),
  phone text not null default '',
  email text not null default '',
  project_type text not null default '',
  budget text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  constraint inquiries_contact_method_check check (
    char_length(trim(phone)) > 0 or char_length(trim(email)) > 0
  )
);

create index if not exists idx_inquiries_created_at
  on public.inquiries (created_at desc);

create index if not exists idx_inquiries_status_created_at
  on public.inquiries (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.inquiries enable row level security;

-- Public visitors can INSERT new inquiries only (no SELECT / UPDATE / DELETE)
drop policy if exists "Public insert inquiries" on public.inquiries;
create policy "Public insert inquiries"
  on public.inquiries
  for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) >= 2
    and (char_length(trim(phone)) > 0 or char_length(trim(email)) > 0)
    and status = 'new'
  );

-- Only authenticated admin can read inquiries
drop policy if exists "Admin read inquiries" on public.inquiries;
create policy "Admin read inquiries"
  on public.inquiries
  for select
  to authenticated
  using (true);

-- Only authenticated admin can update inquiry status
drop policy if exists "Admin update inquiries" on public.inquiries;
create policy "Admin update inquiries"
  on public.inquiries
  for update
  to authenticated
  using (true)
  with check (true);

-- Only authenticated admin can delete inquiries
drop policy if exists "Admin delete inquiries" on public.inquiries;
create policy "Admin delete inquiries"
  on public.inquiries
  for delete
  to authenticated
  using (true);

-- Explicit table privileges matching RLS policies
revoke all on public.inquiries from public, anon, authenticated;
grant insert on public.inquiries to anon, authenticated;
grant select, update, delete on public.inquiries to authenticated;

-- Optional defense-in-depth: if public signups remain enabled in your project,
-- replace `using (true)` / `with check (true)` in the admin policies above with:
--   using ((auth.jwt() ->> 'email') = 'arka3ddesigns@gmail.com')
--   with check ((auth.jwt() ->> 'email') = 'arka3ddesigns@gmail.com')
