-- PAWS N' PLAY - payroll approval log. Run ONCE in Supabase > SQL Editor. Safe to run twice.
-- Remembers which two-week pay period an admin approved, the hours at that moment, and when it was emailed to ADP.
-- Admins only. No cost.
create table if not exists public.payroll_periods (
  id uuid primary key default gen_random_uuid(),
  period_start date not null unique,
  period_end date not null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  total_mins integer not null default 0,
  entries_count integer not null default 0,
  sent_at timestamptz,
  sent_by uuid references public.profiles(id) on delete set null,
  sent_to text,
  created_at timestamptz not null default now(),
  constraint payroll_dates check (period_end >= period_start)
);
alter table public.payroll_periods enable row level security;
drop policy if exists payroll_admin on public.payroll_periods;
create policy payroll_admin on public.payroll_periods for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.payroll_periods from public, anon;
grant select, insert, update on public.payroll_periods to authenticated;
