-- PAWS N' PLAY - free 30 minutes in the play gym with every shop purchase, with a live timer for staff and customers.
-- Run ONCE in Supabase > SQL Editor (after purchases.sql, which you already ran). Safe to run twice. Cost: none.
--
-- How it works: every NEW shop purchase automatically earns a "free 30 minutes" (status ready). Reception taps Start when the
-- dog goes in; the clock then runs from that moment. At 15 minutes left the customer can ask for more time; staff approve.
create table if not exists public.play_sessions (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid unique references public.purchases(id) on delete set null,
  owner_email text,
  owner_name text,
  dog_name text,
  base_minutes int not null default 30 check (base_minutes between 1 and 240),
  extra_minutes int not null default 0 check (extra_minutes >= 0),
  status text not null default 'ready' check (status in ('ready','running','finished','cancelled')),
  started_at timestamptz,
  ends_at timestamptz,
  ended_at timestamptz,
  started_by uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index if not exists play_sessions_email_idx on public.play_sessions (lower(owner_email));
create index if not exists play_sessions_status_idx on public.play_sessions (status, ends_at);

create table if not exists public.play_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.play_sessions(id) on delete cascade,
  minutes int not null check (minutes in (15,30,45,60)),
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists one_pending_play_request on public.play_requests (session_id) where status = 'pending';

alter table public.play_sessions enable row level security;
alter table public.play_requests enable row level security;
drop policy if exists play_sessions_read on public.play_sessions;
create policy play_sessions_read on public.play_sessions for select to authenticated
  using (public.is_staff() or lower(owner_email) = public.my_verified_email());
drop policy if exists play_requests_read on public.play_requests;
create policy play_requests_read on public.play_requests for select to authenticated
  using (public.is_staff() or exists (select 1 from public.play_sessions s where s.id = session_id and lower(s.owner_email) = public.my_verified_email()));
revoke all on public.play_sessions, public.play_requests from public, anon, authenticated;
grant select on public.play_sessions, public.play_requests to authenticated;     -- all changes go through the functions below
grant select, insert, update on public.play_sessions to service_role;

-- every new purchase earns the gift (an order that is updated later does not earn a second one)
create or replace function public._gift_play_time() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.play_sessions (purchase_id, owner_email, owner_name, base_minutes)
  values (new.id, nullif(lower(trim(coalesce(new.buyer_email,''))),''), new.buyer_name, 30)
  on conflict (purchase_id) do nothing;
  return new;
end $$;
drop trigger if exists gift_play_time on public.purchases;
create trigger gift_play_time after insert on public.purchases for each row execute function public._gift_play_time();

-- ---- staff actions ----
create or replace function public.staff_start_play_session(p_id uuid, p_dog text default null) returns void
language plpgsql security definer set search_path = public as $$
declare s public.play_sessions;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  update public.play_sessions set status = 'running', started_at = now(), started_by = auth.uid(), dog_name = coalesce(nullif(trim(p_dog),''), dog_name),
         ends_at = now() + make_interval(mins => base_minutes + extra_minutes)
   where id = p_id and status = 'ready';
  if not found then raise exception 'That time was already started or cancelled.'; end if;
end $$;

create or replace function public.staff_add_play_time(p_id uuid, p_minutes int) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if p_minutes is null or p_minutes < 5 or p_minutes > 120 then raise exception 'Add between 5 and 120 minutes.'; end if;
  update public.play_sessions set extra_minutes = extra_minutes + p_minutes, ends_at = ends_at + make_interval(mins => p_minutes)
   where id = p_id and status = 'running';
  if not found then raise exception 'That session is not running.'; end if;
end $$;

create or replace function public.staff_end_play_session(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  update public.play_sessions set status = case when status = 'ready' then 'cancelled' else 'finished' end, ended_at = now()
   where id = p_id and status in ('ready','running');
  if not found then raise exception 'That session is already over.'; end if;
  update public.play_requests set status = 'declined', decided_by = auth.uid(), decided_at = now() where session_id = p_id and status = 'pending';
end $$;

create or replace function public.staff_create_play_gift(p_email text, p_name text, p_minutes int default 30) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if p_minutes is null or p_minutes < 5 or p_minutes > 240 then raise exception 'Choose between 5 and 240 minutes.'; end if;
  if nullif(trim(coalesce(p_name,'')),'') is null and nullif(trim(coalesce(p_email,'')),'') is null then raise exception 'Please give a name or an email.'; end if;
  insert into public.play_sessions (owner_email, owner_name, base_minutes) values (nullif(lower(trim(coalesce(p_email,''))),''), nullif(trim(p_name),''), p_minutes) returning id into rid;
  return rid;
end $$;

create or replace function public.staff_decide_play_request(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
declare r public.play_requests;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if p_status not in ('approved','declined') then raise exception 'Bad status'; end if;
  select * into r from public.play_requests where id = p_id and status = 'pending' for update;
  if not found then raise exception 'That request was already answered.'; end if;
  if p_status = 'approved' then
    update public.play_sessions set extra_minutes = extra_minutes + r.minutes, ends_at = ends_at + make_interval(mins => r.minutes)
     where id = r.session_id and status = 'running';
    if not found then raise exception 'That session is no longer running.'; end if;
  end if;
  update public.play_requests set status = p_status, decided_by = auth.uid(), decided_at = now() where id = p_id;
end $$;

-- ---- customer action: ask for more time (only for their own running session, and only once 15 minutes or less are left) ----
create or replace function public.request_play_time(p_session uuid, p_minutes int) returns uuid
language plpgsql security definer set search_path = public as $$
declare s public.play_sessions; rid uuid;
begin
  if auth.uid() is null then raise exception 'Please sign in.'; end if;
  if p_minutes not in (15,30,45,60) then raise exception 'Please choose 15, 30, 45 or 60 minutes.'; end if;
  select * into s from public.play_sessions where id = p_session and lower(owner_email) = public.my_verified_email();
  if not found then raise exception 'We could not find that play time.'; end if;
  if s.status <> 'running' then raise exception 'This play time is not running.'; end if;
  if s.ends_at - now() > interval '15 minutes' then raise exception 'You can ask for more time when 15 minutes are left.'; end if;
  insert into public.play_requests (session_id, minutes) values (s.id, p_minutes) returning id into rid;
  return rid;
exception when unique_violation then raise exception 'You already have a request waiting.';
end $$;

revoke all on function public.staff_start_play_session(uuid,text), public.staff_add_play_time(uuid,int), public.staff_end_play_session(uuid),
  public.staff_create_play_gift(text,text,int), public.staff_decide_play_request(uuid,text), public.request_play_time(uuid,int) from public, anon;
grant execute on function public.staff_start_play_session(uuid,text), public.staff_add_play_time(uuid,int), public.staff_end_play_session(uuid),
  public.staff_create_play_gift(text,text,int), public.staff_decide_play_request(uuid,text), public.request_play_time(uuid,int) to authenticated;
