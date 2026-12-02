-- PAWS N' PLAY - "Request time off" for staff. Run ONCE in Supabase > SQL Editor. Safe to run twice.
-- Staff and admins ask for days off; admins approve or decline (with an optional note). No emails, no cost.
create table if not exists public.time_off_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  reason text,
  status text not null default 'pending' check (status in ('pending','approved','declined','cancelled')),
  manager_note text,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  constraint time_off_dates check (end_date >= start_date)
);
create index if not exists time_off_user_idx on public.time_off_requests (user_id, start_date);
alter table public.time_off_requests enable row level security;
drop policy if exists tor_read on public.time_off_requests;
create policy tor_read on public.time_off_requests for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.time_off_requests from public, anon;
grant select on public.time_off_requests to authenticated;     -- all writing goes through the functions below

create or replace function public.request_time_off(p_start date, p_end date, p_reason text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if p_start is null or p_end is null or p_end < p_start then raise exception 'Please pick a start date and an end date that is the same day or later.'; end if;
  if p_end - p_start > 60 then raise exception 'Please ask for 60 days or fewer at a time.'; end if;
  if p_start < (now() at time zone 'America/Vancouver')::date then raise exception 'That date has already passed. Ask a manager to add it.'; end if;
  if length(coalesce(p_reason,'')) > 300 then raise exception 'Please keep the reason under 300 characters.'; end if;
  if exists (select 1 from public.time_off_requests where user_id = auth.uid() and status in ('pending','approved') and p_start <= end_date and p_end >= start_date) then
    raise exception 'You already have a request that overlaps those dates.'; end if;
  if (select count(*) from public.time_off_requests where user_id = auth.uid() and status = 'pending') >= 10 then
    raise exception 'You have 10 requests waiting. Please wait for a decision.'; end if;
  insert into public.time_off_requests (user_id, start_date, end_date, reason) values (auth.uid(), p_start, p_end, nullif(trim(p_reason),'')) returning id into rid;
  return rid;
end $$;

create or replace function public.cancel_time_off(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.time_off_requests set status = 'cancelled', decided_at = now()
   where id = p_id and user_id = auth.uid() and status in ('pending','approved') and end_date >= (now() at time zone 'America/Vancouver')::date;
  if not found then raise exception 'That request cannot be cancelled.'; end if;
end $$;

create or replace function public.admin_decide_time_off(p_id uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_status not in ('approved','declined','pending') then raise exception 'Bad status'; end if;
  update public.time_off_requests set status = p_status, manager_note = nullif(trim(p_note),''),
         decided_by = case when p_status = 'pending' then null else auth.uid() end, decided_at = case when p_status = 'pending' then null else now() end
   where id = p_id and status <> 'cancelled';
  if not found then raise exception 'That request was not found or was cancelled.'; end if;
end $$;

revoke all on function public.request_time_off(date,date,text), public.cancel_time_off(uuid), public.admin_decide_time_off(uuid,text,text) from public, anon;
grant execute on function public.request_time_off(date,date,text), public.cancel_time_off(uuid), public.admin_decide_time_off(uuid,text,text) to authenticated;
