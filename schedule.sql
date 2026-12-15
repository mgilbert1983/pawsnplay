-- PAWS N' PLAY - Worker schedule (shifts, closed times, sick days, part-day time off).
-- Run ONCE in Supabase > SQL Editor. Safe to run twice. No cost. Run time-off.sql first if you have not already.

-- ---------- shifts ----------
create table if not exists public.shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  note text,
  series_id uuid,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint shift_order check (end_time > start_time)
);
create index if not exists shifts_start_idx on public.shifts (start_time);
create index if not exists shifts_user_idx on public.shifts (user_id, start_time);
alter table public.shifts enable row level security;
drop policy if exists shifts_read on public.shifts;
create policy shifts_read on public.shifts for select to authenticated using (public.is_staff() or public.is_admin());
revoke all on public.shifts from public, anon;
grant select on public.shifts to authenticated;     -- all writing goes through the functions below

-- ---------- closed / blocked-off times ----------
create table if not exists public.closures (
  id uuid primary key default gen_random_uuid(),
  start_time timestamptz not null,
  end_time timestamptz not null,
  label text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint closure_order check (end_time > start_time)
);
create index if not exists closures_start_idx on public.closures (start_time);
alter table public.closures enable row level security;
drop policy if exists closures_read on public.closures;
create policy closures_read on public.closures for select to authenticated using (public.is_staff() or public.is_admin());
revoke all on public.closures from public, anon;
grant select on public.closures to authenticated;

-- ---------- sick days and part-day time off use the existing time-off table ----------
alter table public.time_off_requests add column if not exists kind text not null default 'time_off';
alter table public.time_off_requests add column if not exists start_time time;
alter table public.time_off_requests add column if not exists end_time time;
alter table public.time_off_requests drop constraint if exists time_off_kind;
alter table public.time_off_requests add constraint time_off_kind check (kind in ('time_off','sick'));

-- ---------- admin: one shift (new when p_id is null, otherwise edit) ----------
create or replace function public.admin_save_shift(p_id uuid, p_user uuid, p_start timestamptz, p_end timestamptz, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user is null or not exists (select 1 from public.profiles where id = p_user and role in ('staff','admin')) then raise exception 'Please pick a worker.'; end if;
  if p_start is null or p_end is null or p_end <= p_start then raise exception 'The end time must be after the start time.'; end if;
  if p_end - p_start > interval '16 hours' then raise exception 'A shift can be 16 hours at most.'; end if;
  if length(coalesce(p_note,'')) > 300 then raise exception 'Please keep the note under 300 characters.'; end if;
  if p_id is null then
    insert into public.shifts (user_id, start_time, end_time, note, created_by) values (p_user, p_start, p_end, nullif(trim(p_note),''), auth.uid()) returning id into rid;
  else
    update public.shifts set user_id = p_user, start_time = p_start, end_time = p_end, note = nullif(trim(p_note),'') where id = p_id returning id into rid;
    if rid is null then raise exception 'That shift was not found. Someone may have removed it.'; end if;
  end if;
  return rid;
end $$;

-- ---------- admin: a usual week, repeated (days = 1 Monday ... 7 Sunday) ----------
create or replace function public.admin_add_shifts_repeat(p_user uuid, p_date date, p_from time, p_to time, p_days int[], p_weeks int, p_note text default null) returns int
language plpgsql security definer set search_path = public as $$
declare sid uuid := gen_random_uuid(); n int := 0; wk int; d int; monday date; day date; s timestamptz; e timestamptz;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user is null or not exists (select 1 from public.profiles where id = p_user and role in ('staff','admin')) then raise exception 'Please pick a worker.'; end if;
  if p_weeks is null or p_weeks < 1 or p_weeks > 26 then raise exception 'Please repeat for 1 to 26 weeks.'; end if;
  if p_days is null or array_length(p_days,1) is null then raise exception 'Please pick at least one day.'; end if;
  if p_from is null or p_to is null or p_to = p_from then raise exception 'Please pick a start and end time.'; end if;
  monday := p_date - (extract(isodow from p_date)::int - 1);
  for wk in 0 .. p_weeks - 1 loop
    foreach d in array p_days loop
      if d < 1 or d > 7 then continue; end if;
      day := monday + (d - 1) + 7 * wk;
      if day < p_date then continue; end if;
      s := (day + p_from) at time zone 'America/Vancouver';
      e := (case when p_to > p_from then (day + p_to) else ((day + 1) + p_to) end) at time zone 'America/Vancouver';
      if e - s > interval '16 hours' then raise exception 'A shift can be 16 hours at most.'; end if;
      if not exists (select 1 from public.shifts where user_id = p_user and start_time = s) then
        insert into public.shifts (user_id, start_time, end_time, note, series_id, created_by) values (p_user, s, e, nullif(trim(p_note),''), sid, auth.uid());
        n := n + 1;
      end if;
    end loop;
  end loop;
  return n;
end $$;

create or replace function public.admin_delete_shift(p_id uuid, p_and_later boolean default false) returns int
language plpgsql security definer set search_path = public as $$
declare n int; sid uuid; st timestamptz;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select series_id, start_time into sid, st from public.shifts where id = p_id;
  if p_and_later and sid is not null then
    delete from public.shifts where series_id = sid and start_time >= st;
  else
    delete from public.shifts where id = p_id;
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- admin: copy one week of shifts onto another week (both dates are Mondays) ----------
create or replace function public.admin_copy_week(p_from date, p_to date, p_user uuid default null) returns int
language plpgsql security definer set search_path = public as $$
declare n int; shift_days int;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_from is null or p_to is null or p_from = p_to then raise exception 'Please pick two different weeks.'; end if;
  shift_days := p_to - p_from;
  insert into public.shifts (user_id, start_time, end_time, note, created_by)
  select s.user_id,
         ((s.start_time at time zone 'America/Vancouver') + (shift_days || ' days')::interval) at time zone 'America/Vancouver',
         ((s.end_time   at time zone 'America/Vancouver') + (shift_days || ' days')::interval) at time zone 'America/Vancouver',
         s.note, auth.uid()
    from public.shifts s
   where (s.start_time at time zone 'America/Vancouver')::date >= p_from
     and (s.start_time at time zone 'America/Vancouver')::date <  p_from + 7
     and (p_user is null or s.user_id = p_user)
     and not exists (select 1 from public.shifts x where x.user_id = s.user_id
           and x.start_time = ((s.start_time at time zone 'America/Vancouver') + (shift_days || ' days')::interval) at time zone 'America/Vancouver');
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- admin: closed / blocked-off time ----------
create or replace function public.admin_save_closure(p_id uuid, p_start timestamptz, p_end timestamptz, p_label text) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_start is null or p_end is null or p_end <= p_start then raise exception 'The end must be after the start.'; end if;
  if length(trim(coalesce(p_label,''))) < 1 then raise exception 'Please say why (for example: Holiday).'; end if;
  if length(p_label) > 120 then raise exception 'Please keep the reason under 120 characters.'; end if;
  if p_id is null then
    insert into public.closures (start_time, end_time, label, created_by) values (p_start, p_end, trim(p_label), auth.uid()) returning id into rid;
  else
    update public.closures set start_time = p_start, end_time = p_end, label = trim(p_label) where id = p_id returning id into rid;
    if rid is null then raise exception 'That was not found. Someone may have removed it.'; end if;
  end if;
  return rid;
end $$;

create or replace function public.admin_delete_closure(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  delete from public.closures where id = p_id;
end $$;

-- ---------- anyone on staff: report myself sick (today, or a day I missed), whole day or part of a day ----------
create or replace function public.report_sick(p_date date, p_from time default null, p_to time default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; today date := (now() at time zone 'America/Vancouver')::date;
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  if p_date is null or p_date < today - 2 or p_date > today + 14 then raise exception 'Please pick a day from 2 days ago up to 2 weeks from now.'; end if;
  if (p_from is null) <> (p_to is null) then raise exception 'For part of a day, fill in both the from and to times.'; end if;
  if p_from is not null and p_to <= p_from then raise exception 'The to time must be after the from time.'; end if;
  if length(coalesce(p_note,'')) > 250 then raise exception 'Please keep the note under 250 characters.'; end if;
  insert into public.time_off_requests (user_id, start_date, end_date, reason, status, kind, start_time, end_time, decided_at)
  values (auth.uid(), p_date, p_date, 'Sick day' || case when nullif(trim(p_note),'') is null then '' else ': ' || trim(p_note) end, 'approved', 'sick', p_from, p_to, now())
  returning id into rid;
  return rid;
end $$;

-- ---------- anyone on staff: ask for part of a day off (a manager approves it) ----------
create or replace function public.request_time_off_part(p_date date, p_from time, p_to time, p_reason text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  if p_date is null or p_date < (now() at time zone 'America/Vancouver')::date then raise exception 'That day has already passed. Ask a manager to add it.'; end if;
  if p_from is null or p_to is null or p_to <= p_from then raise exception 'Please pick a from time and a later to time.'; end if;
  if length(coalesce(p_reason,'')) > 300 then raise exception 'Please keep the reason under 300 characters.'; end if;
  insert into public.time_off_requests (user_id, start_date, end_date, reason, kind, start_time, end_time)
  values (auth.uid(), p_date, p_date, nullif(trim(p_reason),''), 'time_off', p_from, p_to) returning id into rid;
  return rid;
end $$;

-- ---------- admin: add time off or a sick day for anyone (already approved) ----------
create or replace function public.admin_add_time_off(p_user uuid, p_start date, p_end date, p_kind text, p_from time default null, p_to time default null, p_reason text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user is null or not exists (select 1 from public.profiles where id = p_user and role in ('staff','admin')) then raise exception 'Please pick a worker.'; end if;
  if p_kind not in ('time_off','sick') then raise exception 'Bad kind'; end if;
  if p_start is null or p_end is null or p_end < p_start then raise exception 'Please pick a first day and a last day that is the same day or later.'; end if;
  if (p_from is null) <> (p_to is null) then raise exception 'For part of a day, fill in both times.'; end if;
  if p_from is not null and (p_end <> p_start or p_to <= p_from) then raise exception 'Part-day time off is one day, with a later to time.'; end if;
  insert into public.time_off_requests (user_id, start_date, end_date, reason, status, kind, start_time, end_time, decided_by, decided_at)
  values (p_user, p_start, p_end, coalesce(nullif(trim(p_reason),''), case when p_kind = 'sick' then 'Sick day' else null end), 'approved', p_kind, p_from, p_to, auth.uid(), now())
  returning id into rid;
  return rid;
end $$;

create or replace function public.admin_delete_time_off(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.time_off_requests set status = 'cancelled', decided_at = now() where id = p_id;
end $$;

-- ---------- everyone on staff can see WHO is off (not the private reason) ----------
create or replace function public.schedule_off(p_from date, p_to date)
returns table (id uuid, user_id uuid, start_date date, end_date date, kind text, start_time time, end_time time, status text, reason text)
language sql security definer set search_path = public stable as $$
  select t.id, t.user_id, t.start_date, t.end_date, t.kind, t.start_time, t.end_time, t.status,
         case when public.is_admin() or t.user_id = auth.uid() then t.reason else null end
    from public.time_off_requests t
   where (public.is_staff() or public.is_admin())
     and t.end_date >= p_from and t.start_date <= p_to
     and (t.status = 'approved' or (t.status = 'pending' and (public.is_admin() or t.user_id = auth.uid())));
$$;

revoke all on function public.admin_save_shift(uuid,uuid,timestamptz,timestamptz,text), public.admin_add_shifts_repeat(uuid,date,time,time,int[],int,text),
  public.admin_delete_shift(uuid,boolean), public.admin_copy_week(date,date,uuid), public.admin_save_closure(uuid,timestamptz,timestamptz,text),
  public.admin_delete_closure(uuid), public.report_sick(date,time,time,text), public.request_time_off_part(date,time,time,text),
  public.admin_add_time_off(uuid,date,date,text,time,time,text), public.admin_delete_time_off(uuid), public.schedule_off(date,date) from public, anon;
grant execute on function public.admin_save_shift(uuid,uuid,timestamptz,timestamptz,text), public.admin_add_shifts_repeat(uuid,date,time,time,int[],int,text),
  public.admin_delete_shift(uuid,boolean), public.admin_copy_week(date,date,uuid), public.admin_save_closure(uuid,timestamptz,timestamptz,text),
  public.admin_delete_closure(uuid), public.report_sick(date,time,time,text), public.request_time_off_part(date,time,time,text),
  public.admin_add_time_off(uuid,date,date,text,time,time,text), public.admin_delete_time_off(uuid), public.schedule_off(date,date) to authenticated;

-- ---------- store hours and weekly closed days (one row) ----------
create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  closed_days int[] not null default '{1}',          -- 1 = Monday ... 7 = Sunday
  open_time time not null default '10:00',
  close_time time not null default '17:00',
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict (id) do nothing;
alter table public.store_settings enable row level security;
drop policy if exists store_settings_read on public.store_settings;
create policy store_settings_read on public.store_settings for select to authenticated using (public.is_staff() or public.is_admin());
revoke all on public.store_settings from public, anon;
grant select on public.store_settings to authenticated;

create or replace function public.admin_save_store_hours(p_closed int[], p_open time, p_close time) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_open is null or p_close is null or p_close <= p_open then raise exception 'The closing time must be after the opening time.'; end if;
  if exists (select 1 from unnest(coalesce(p_closed,'{}')) d where d < 1 or d > 7) then raise exception 'Bad day'; end if;
  if coalesce(array_length(p_closed,1),0) >= 7 then raise exception 'The store cannot be closed all 7 days.'; end if;
  insert into public.store_settings (id, closed_days, open_time, close_time, updated_at) values (1, coalesce(p_closed,'{}'), p_open, p_close, now())
  on conflict (id) do update set closed_days = excluded.closed_days, open_time = excluded.open_time, close_time = excluded.close_time, updated_at = now();
end $$;
revoke all on function public.admin_save_store_hours(int[],time,time) from public, anon;
grant execute on function public.admin_save_store_hours(int[],time,time) to authenticated;
