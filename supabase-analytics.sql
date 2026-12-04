-- ============================================================================
-- ARKA 3D DESIGN — Privacy-Friendly Visitor Analytics Setup (Supabase)
-- ============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> New query
--   2. Paste this entire file and click "Run"
--   3. Visit your public site (while signed out of /admin and without DNT enabled)
--   4. Open /admin -> Analytics tab to view live counts and charts
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES & INDEXES
-- ----------------------------------------------------------------------------

create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  path text not null,
  visitor_id text not null,
  session_id text not null,
  referrer text not null default 'Direct',
  device_type text not null check (device_type in ('mobile', 'tablet', 'desktop')),
  browser text not null default 'Other',
  country text
);

create table if not exists public.site_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null check (
    event_name in ('contact_submit', 'whatsapp_click', 'portfolio_open')
  ),
  path text not null,
  label text not null default '',
  created_at timestamptz not null default now(),
  visitor_id text not null
);

-- Indexes for fast time-range aggregation
create index if not exists idx_page_views_created_at
  on public.page_views (created_at desc);

create index if not exists idx_page_views_visitor_created
  on public.page_views (visitor_id, created_at desc);

create index if not exists idx_site_events_created_at
  on public.site_events (created_at desc);

create index if not exists idx_site_events_name_created
  on public.site_events (event_name, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.page_views enable row level security;
alter table public.site_events enable row level security;

-- Public visitors (anon) can INSERT only — cannot SELECT, UPDATE, or DELETE
drop policy if exists "Public insert page_views" on public.page_views;
create policy "Public insert page_views"
  on public.page_views
  for insert
  to anon
  with check (
    char_length(trim(path)) > 0
    and char_length(trim(visitor_id)) >= 8
    and char_length(trim(session_id)) >= 8
  );

drop policy if exists "Public insert site_events" on public.site_events;
create policy "Public insert site_events"
  on public.site_events
  for insert
  to anon
  with check (
    char_length(trim(path)) > 0
    and char_length(trim(visitor_id)) >= 8
  );

-- Only authenticated admin can SELECT analytics rows
drop policy if exists "Admin read page_views" on public.page_views;
create policy "Admin read page_views"
  on public.page_views
  for select
  to authenticated
  using (true);

drop policy if exists "Admin read site_events" on public.site_events;
create policy "Admin read site_events"
  on public.site_events
  for select
  to authenticated
  using (true);

-- Explicit privilege grants matching RLS
revoke all on public.page_views from public, anon, authenticated;
grant insert on public.page_views to anon;
grant select on public.page_views to authenticated;

revoke all on public.site_events from public, anon, authenticated;
grant insert on public.site_events to anon;
grant select on public.site_events to authenticated;

-- ----------------------------------------------------------------------------
-- 3. AGGREGATED RPC FUNCTIONS (Fast server-side queries, no full-table fetch)
-- ----------------------------------------------------------------------------

create or replace function public.get_analytics_live_visitors()
returns integer
language sql
stable
security invoker
as $$
  select coalesce(count(distinct visitor_id), 0)::integer
  from public.page_views
  where created_at >= now() - interval '5 minutes';
$$;

revoke all on function public.get_analytics_live_visitors() from public, anon;
grant execute on function public.get_analytics_live_visitors() to authenticated;

create or replace function public.get_analytics_dashboard(p_days integer default 7)
returns jsonb
language plpgsql
stable
security invoker
as $$
declare
  v_days integer := greatest(1, least(coalesce(p_days, 7), 90));
  v_tz text := 'Asia/Kolkata';
  v_end_date date := (now() at time zone v_tz)::date;
  v_start_date date := ((now() at time zone v_tz)::date - (v_days - 1));
  v_start_ts timestamptz := (v_start_date::timestamp at time zone v_tz);
  v_result jsonb;
begin
  with
  pv_range as (
    select
      created_at,
      (created_at at time zone v_tz)::date as day_date,
      path,
      visitor_id,
      session_id,
      coalesce(nullif(trim(referrer), ''), 'Direct') as referrer,
      device_type
    from public.page_views
    where created_at >= v_start_ts
  ),
  ev_range as (
    select
      event_name,
      path,
      label,
      created_at,
      visitor_id
    from public.site_events
    where created_at >= v_start_ts
  ),
  summary_agg as (
    select
      count(*)::integer as page_views,
      count(distinct visitor_id)::integer as unique_visitors,
      count(distinct session_id)::integer as sessions,
      count(distinct (visitor_id || '|' || day_date::text))::integer as total_visitors
    from pv_range
  ),
  date_series as (
    select generate_series(v_start_date, v_end_date, interval '1 day')::date as day_date
  ),
  daily_counts as (
    select
      day_date,
      count(distinct visitor_id)::integer as visitors,
      count(*)::integer as page_views,
      count(distinct session_id)::integer as sessions
    from pv_range
    group by day_date
  ),
  daily_agg as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(ds.day_date, 'YYYY-MM-DD'),
          'label', to_char(ds.day_date, 'Mon DD'),
          'visitors', coalesce(dc.visitors, 0),
          'page_views', coalesce(dc.page_views, 0),
          'sessions', coalesce(dc.sessions, 0)
        )
        order by ds.day_date asc
      ),
      '[]'::jsonb
    ) as items
    from date_series ds
    left join daily_counts dc on dc.day_date = ds.day_date
  ),
  top_pages_agg as (
    select coalesce(
      (
        select jsonb_agg(t)
        from (
          select
            path,
            count(*)::integer as views,
            count(distinct visitor_id)::integer as unique_visitors
          from pv_range
          group by path
          order by views desc, unique_visitors desc
          limit 10
        ) t
      ),
      '[]'::jsonb
    ) as items
  ),
  referrer_buckets as (
    select
      case
        when lower(referrer) = 'direct' then 'Direct'
        when lower(referrer) like '%google.%' then 'Google'
        when lower(referrer) like '%instagram.%' or lower(referrer) like '%l.instagram.%' then 'Instagram'
        when lower(referrer) like '%whatsapp.%' or lower(referrer) like '%wa.me%' then 'WhatsApp'
        when referrer in ('Direct', 'Google', 'Instagram', 'WhatsApp', 'Other') then referrer
        else 'Other'
      end as source,
      visitor_id
    from pv_range
  ),
  referrers_agg as (
    select coalesce(
      (
        select jsonb_agg(r)
        from (
          select
            source,
            count(*)::integer as views,
            count(distinct visitor_id)::integer as visitors
          from referrer_buckets
          group by source
          order by views desc, visitors desc
        ) r
      ),
      '[]'::jsonb
    ) as items
  ),
  devices_agg as (
    select coalesce(
      (
        select jsonb_agg(d)
        from (
          select
            device_type as device,
            count(*)::integer as views,
            count(distinct visitor_id)::integer as visitors
          from pv_range
          group by device_type
          order by views desc
        ) d
      ),
      '[]'::jsonb
    ) as items
  ),
  event_summary as (
    select
      count(*) filter (where event_name = 'contact_submit')::integer as contact_submits,
      count(*) filter (where event_name = 'whatsapp_click')::integer as whatsapp_clicks,
      count(*) filter (where event_name = 'portfolio_open')::integer as portfolio_opens
    from ev_range
  ),
  top_portfolio_opens as (
    select coalesce(
      (
        select jsonb_agg(p)
        from (
          select
            coalesce(nullif(trim(label), ''), path) as project_title,
            count(*)::integer as opens
          from ev_range
          where event_name = 'portfolio_open'
          group by coalesce(nullif(trim(label), ''), path)
          order by opens desc
          limit 6
        ) p
      ),
      '[]'::jsonb
    ) as items
  )
  select jsonb_build_object(
    'summary', (
      select jsonb_build_object(
        'total_visitors', total_visitors,
        'unique_visitors', unique_visitors,
        'page_views', page_views,
        'sessions', sessions
      )
      from summary_agg
    ),
    'daily', (select items from daily_agg),
    'top_pages', (select items from top_pages_agg),
    'referrers', (select items from referrers_agg),
    'devices', (select items from devices_agg),
    'events', (
      select jsonb_build_object(
        'contact_submits', es.contact_submits,
        'whatsapp_clicks', es.whatsapp_clicks,
        'portfolio_opens', es.portfolio_opens,
        'top_projects', tpo.items
      )
      from event_summary es
      cross join top_portfolio_opens tpo
    )
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.get_analytics_dashboard(integer) from public, anon;
grant execute on function public.get_analytics_dashboard(integer) to authenticated;

-- Ask Supabase PostgREST API to reload its schema cache immediately
notify pgrst, 'reload schema';
