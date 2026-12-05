-- ============================================================================
-- ARKA 3D DESIGN — Supabase Database, RLS & Storage Setup
-- ============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> New query
--   2. Paste this entire file and click "Run"
--   3. Go to Authentication -> Sign In / Providers -> Email -> Disable
--      "Allow new users to sign up" (so only the admin you create can log in)
--   4. Go to Authentication -> Users -> "Add user" -> "Create new user"
--      with the studio owner's email and a strong password.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 2),
  category text not null check (
    category in ('Living Room', 'Bedroom', 'Kitchen', 'Office', 'Exterior', '3D Render', 'Other')
  ),
  description text not null default '',
  location text not null default '',
  year text not null default '',
  cover_image_url text not null check (char_length(trim(cover_image_url)) > 0),
  gallery_image_urls text[] not null default '{}',
  featured boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.client_perspectives (
  id uuid primary key default gen_random_uuid(),
  client_name text not null check (char_length(trim(client_name)) >= 2),
  client_role_or_location text not null default '',
  quote text not null check (char_length(trim(quote)) >= 5),
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  photo_url text,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Indexes for ordered queries
create index if not exists idx_portfolio_projects_featured_sort
  on public.portfolio_projects (featured, sort_order asc, created_at desc);

create index if not exists idx_client_perspectives_published_sort
  on public.client_perspectives (published, sort_order asc, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.portfolio_projects enable row level security;
alter table public.client_perspectives enable row level security;

-- Public visitors (anon) can ONLY read featured portfolio rows
drop policy if exists "Public read featured portfolio projects" on public.portfolio_projects;
create policy "Public read featured portfolio projects"
  on public.portfolio_projects
  for select
  to anon
  using (featured = true);

-- Authenticated admin can read ALL portfolio rows (including hidden items)
drop policy if exists "Admin read all portfolio projects" on public.portfolio_projects;
create policy "Admin read all portfolio projects"
  on public.portfolio_projects
  for select
  to authenticated
  using (true);

drop policy if exists "Admin insert portfolio projects" on public.portfolio_projects;
create policy "Admin insert portfolio projects"
  on public.portfolio_projects
  for insert
  to authenticated
  with check (true);

drop policy if exists "Admin update portfolio projects" on public.portfolio_projects;
create policy "Admin update portfolio projects"
  on public.portfolio_projects
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin delete portfolio projects" on public.portfolio_projects;
create policy "Admin delete portfolio projects"
  on public.portfolio_projects
  for delete
  to authenticated
  using (true);

-- Public visitors (anon) can ONLY read published client perspectives
drop policy if exists "Public read published client perspectives" on public.client_perspectives;
create policy "Public read published client perspectives"
  on public.client_perspectives
  for select
  to anon
  using (published = true);

-- Authenticated admin can read ALL client perspectives (including hidden items)
drop policy if exists "Admin read all client perspectives" on public.client_perspectives;
create policy "Admin read all client perspectives"
  on public.client_perspectives
  for select
  to authenticated
  using (true);

drop policy if exists "Admin insert client perspectives" on public.client_perspectives;
create policy "Admin insert client perspectives"
  on public.client_perspectives
  for insert
  to authenticated
  with check (true);

drop policy if exists "Admin update client perspectives" on public.client_perspectives;
create policy "Admin update client perspectives"
  on public.client_perspectives
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Admin delete client perspectives" on public.client_perspectives;
create policy "Admin delete client perspectives"
  on public.client_perspectives
  for delete
  to authenticated
  using (true);

-- Optional defense-in-depth: if public signups remain enabled in your project,
-- replace `using (true)` / `with check (true)` in the admin policies above with:
--   using ((auth.jwt() ->> 'email') = 'arka3ddesigns@gmail.com')
--   with check ((auth.jwt() ->> 'email') = 'arka3ddesigns@gmail.com')

-- ----------------------------------------------------------------------------
-- 3. STORAGE BUCKET & POLICIES ("site-media")
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-media',
  'site-media',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- Anyone can view uploaded images in "site-media"
drop policy if exists "Public read site-media" on storage.objects;
create policy "Public read site-media"
  on storage.objects
  for select
  to public
  using (bucket_id = 'site-media');

-- Only authenticated admin can upload into "site-media"
drop policy if exists "Admin upload site-media" on storage.objects;
create policy "Admin upload site-media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'site-media');

-- Only authenticated admin can update files in "site-media"
drop policy if exists "Admin update site-media" on storage.objects;
create policy "Admin update site-media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'site-media')
  with check (bucket_id = 'site-media');

-- Only authenticated admin can delete files in "site-media"
drop policy if exists "Admin delete site-media" on storage.objects;
create policy "Admin delete site-media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'site-media');
