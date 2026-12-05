-- ============================================================================
-- ARKA 3D DESIGN — Allow "Exterior" Category in public.portfolio_projects
-- ============================================================================
-- How to run:
--   1. Open your Supabase project -> SQL Editor -> New query
--   2. Paste this entire file and click "Run"
--   3. Existing projects in public.portfolio_projects remain unchanged.
-- ============================================================================

do $$
declare
  category_attnum smallint;
  constraint_row record;
begin
  select attnum
    into category_attnum
  from pg_attribute
  where attrelid = 'public.portfolio_projects'::regclass
    and attname = 'category'
    and not attisdropped;

  if category_attnum is null then
    raise exception 'Column public.portfolio_projects.category was not found.';
  end if;

  for constraint_row in
    select conname
    from pg_constraint
    where conrelid = 'public.portfolio_projects'::regclass
      and contype = 'c'
      and conkey = array[category_attnum]
  loop
    execute format(
      'alter table public.portfolio_projects drop constraint if exists %I',
      constraint_row.conname
    );
  end loop;
end $$;

alter table public.portfolio_projects
  add constraint portfolio_projects_category_check
  check (
    category in (
      'Living Room',
      'Bedroom',
      'Kitchen',
      'Office',
      'Exterior',
      '3D Render',
      'Other'
    )
  );
