-- PAWS N' PLAY - Requests go to Tony for a yes or no (email with buttons), and the answer shows up in the Schedule.
-- Run ONCE in Supabase > SQL Editor. Safe to run twice. No cost.
-- Needs: time-off.sql, schedule.sql, clock-corrections.sql already run.

-- ---------- 1. a private place for the email settings (nobody can read it from the website) ----------
do $$ begin create extension if not exists pg_net; exception when others then raise notice 'pg_net not available here'; end $$;

create table if not exists public.notify_config (
  id int primary key default 1 check (id = 1),
  approver_email text,        -- Tony's email: requests are sent here
  notify_url text,            -- the Google Apps Script web app that sends the emails (NotifyMail.gs)
  notify_secret text,         -- password shared with that script
  updated_at timestamptz not null default now()
);
insert into public.notify_config (id) values (1) on conflict (id) do nothing;
alter table public.notify_config enable row level security;
revoke all on public.notify_config from public, anon, authenticated;

-- ---------- 2. other kinds of requests (change a shift, extra shift, forgot to clock, something else) ----------
create table if not exists public.team_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('change_shift','extra_shift','forgot_clock','other')),
  day date,
  from_time time,
  to_time time,
  shift_id uuid references public.shifts(id) on delete set null,
  details text,
  status text not null default 'pending' check (status in ('pending','approved','declined','cancelled')),
  manager_note text,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.team_requests enable row level security;
drop policy if exists treq_read on public.team_requests;
create policy treq_read on public.team_requests for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.team_requests from public, anon;
grant select on public.team_requests to authenticated;

-- every kind of request gets its own secret decision link
alter table public.time_off_requests add column if not exists decision_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.time_corrections  add column if not exists decision_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.team_requests     add column if not exists decision_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
create unique index if not exists time_off_token_idx on public.time_off_requests (decision_token);
create unique index if not exists time_corr_token_idx on public.time_corrections (decision_token);
create unique index if not exists team_req_token_idx on public.team_requests (decision_token);

-- ---------- 3. small helpers ----------
create or replace function public._pnp_t(t time) returns text language sql immutable as $$ select lower(to_char(t, 'FMHH12:MIam')) $$;
create or replace function public._pnp_ts(t timestamptz) returns text language sql stable as $$ select lower(to_char(t at time zone 'America/Vancouver', 'FMHH12:MIam')) $$;
create or replace function public._pnp_d(d date) returns text language sql immutable as $$ select to_char(d, 'FMDy FMMon FMDD') $$;
create or replace function public._pnp_who(u uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(trim(full_name), ''), nullif(split_part(email, '@', 1), ''), 'Someone') from public.profiles where id = u $$;
create or replace function public._pnp_approver() returns uuid language sql stable security definer set search_path = public as $$
  select coalesce(
    (select p.id from public.profiles p join public.notify_config n on n.id = 1 where lower(p.email) = lower(n.approver_email) and p.role = 'admin' limit 1),
    (select id from public.profiles where role = 'admin' order by created_at limit 1)) $$;

-- one plain description of any request: who, what, and where it stands
create or replace function public._pnp_req(p_kind text, p_id uuid)
returns table (user_id uuid, label text, summary text, status text, note text, created_at timestamptz, decided_at timestamptz, token text)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare r record; w text; tz text := 'America/Vancouver';
begin
  if p_kind = 'time_off' then
    select * into r from public.time_off_requests where id = p_id; if not found then return; end if;
    w := case when r.start_date = r.end_date then public._pnp_d(r.start_date) else public._pnp_d(r.start_date) || ' to ' || public._pnp_d(r.end_date) end
         || case when r.start_time is not null then ', ' || public._pnp_t(r.start_time) || ' to ' || public._pnp_t(r.end_time) else ' (all day)' end;
    return query select r.user_id,
      case when r.kind = 'sick' then 'a sick day' when r.start_time is not null then 'part of a day off' else 'time off' end,
      case when r.kind = 'sick' then 'Sick: ' || w || coalesce(' (' || nullif(regexp_replace(coalesce(r.reason,''), '^Sick day:? ?', ''), '') || ')', '')
           else 'Time off: ' || w || coalesce('. Reason: ' || nullif(r.reason, ''), '') end,
      r.status, r.manager_note, r.created_at, r.decided_at, r.decision_token;
  elsif p_kind = 'correction' then
    select * into r from public.time_corrections where id = p_id; if not found then return; end if;
    return query select r.user_id, 'a fix to a clock time',
      public._pnp_d((r.old_in at time zone tz)::date) || ': the clock says ' || public._pnp_ts(r.old_in) || ' to ' || coalesce(public._pnp_ts(r.old_out), 'not clocked out')
        || '. It should say ' || public._pnp_ts(r.new_in) || ' to ' || coalesce(public._pnp_ts(r.new_out), 'still working') || '. Why: ' || r.reason,
      r.status, r.manager_note, r.created_at, r.decided_at, r.decision_token;
  else
    select * into r from public.team_requests where id = p_id; if not found then return; end if;
    w := case when r.day is not null then public._pnp_d(r.day) else '' end
         || case when r.from_time is not null then ', ' || public._pnp_t(r.from_time) || ' to ' || public._pnp_t(r.to_time) else '' end;
    return query select r.user_id,
      case r.kind when 'change_shift' then 'a shift change' when 'extra_shift' then 'an extra shift' when 'forgot_clock' then 'a missed clock-in or clock-out' else 'something else' end,
      case r.kind when 'change_shift' then 'Wants the shift on ' || w || coalesce('. Note: ' || nullif(r.details, ''), '')
                  when 'extra_shift' then 'Would like to work an extra shift: ' || w || coalesce('. Note: ' || nullif(r.details, ''), '')
                  when 'forgot_clock' then 'Forgot to clock. Really worked: ' || w || coalesce('. Why: ' || nullif(r.details, ''), '')
                  else coalesce(nullif(r.details, ''), 'A request') end,
      r.status, r.manager_note, r.created_at, r.decided_at, r.decision_token;
  end if;
end $$;

-- ---------- 4. sending the email (through the Google Apps Script web app; never blocks the request) ----------
create or replace function public._pnp_mail(p_to text, p_subject text, p_heading text, p_lines text[], p_token text)
returns void language plpgsql security definer set search_path = public as $$
declare u text; s text;
begin
  select notify_url, notify_secret into u, s from public.notify_config where id = 1;
  if u is null or s is null or coalesce(trim(p_to), '') = '' then return; end if;
  begin
    perform net.http_post(url := u,
      body := jsonb_build_object('secret', s, 'to', p_to, 'subject', p_subject, 'heading', p_heading, 'lines', to_jsonb(p_lines),
        'yes', case when p_token is null then null else 'https://pawsnplay.ca/decide.html?t=' || p_token || '&a=yes' end,
        'no',  case when p_token is null then null else 'https://pawsnplay.ca/decide.html?t=' || p_token || '&a=no' end),
      headers := '{"Content-Type":"application/json"}'::jsonb);
  exception when others then null;
  end;
end $$;

create or replace function public._pnp_trg_new() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; q record; em text;
begin
  begin
    if new.status <> 'pending' then return new; end if;
    k := case TG_TABLE_NAME when 'time_off_requests' then 'time_off' when 'time_corrections' then 'correction' else 'team' end;
    select * into q from public._pnp_req(k, new.id);
    select approver_email into em from public.notify_config where id = 1;
    perform public._pnp_mail(em, 'Paws n'' Play: ' || public._pnp_who(q.user_id) || ' asks for ' || q.label,
      public._pnp_who(q.user_id) || ' asks for ' || q.label, array[q.summary, 'Please tap one of the buttons:'], q.token);
  exception when others then null;
  end;
  return new;
end $$;

create or replace function public._pnp_trg_decided() returns trigger language plpgsql security definer set search_path = public as $$
declare k text; q record; em text;
begin
  begin
    if not (old.status = 'pending' and new.status in ('approved','declined')) then return new; end if;
    if coalesce(new.manager_note, '') in ('Taken back by the worker', 'Replaced by a newer request') then return new; end if;
    k := case TG_TABLE_NAME when 'time_off_requests' then 'time_off' when 'time_corrections' then 'correction' else 'team' end;
    select * into q from public._pnp_req(k, new.id);
    select email into em from public.profiles where id = q.user_id;
    perform public._pnp_mail(em, 'Paws n'' Play: your request was ' || case when new.status = 'approved' then 'approved' else 'not approved' end,
      case when new.status = 'approved' then 'Good news! Your request was approved.' else 'Your request was not approved.' end,
      array[q.summary] || case when coalesce(q.note, '') <> '' then array['Note: ' || q.note] else array[]::text[] end, null);
  exception when others then null;
  end;
  return new;
end $$;

drop trigger if exists pnp_new_time_off on public.time_off_requests;
create trigger pnp_new_time_off after insert on public.time_off_requests for each row execute function public._pnp_trg_new();
drop trigger if exists pnp_new_corr on public.time_corrections;
create trigger pnp_new_corr after insert on public.time_corrections for each row execute function public._pnp_trg_new();
drop trigger if exists pnp_new_team on public.team_requests;
create trigger pnp_new_team after insert on public.team_requests for each row execute function public._pnp_trg_new();
drop trigger if exists pnp_done_time_off on public.time_off_requests;
create trigger pnp_done_time_off after update of status on public.time_off_requests for each row execute function public._pnp_trg_decided();
drop trigger if exists pnp_done_corr on public.time_corrections;
create trigger pnp_done_corr after update of status on public.time_corrections for each row execute function public._pnp_trg_decided();
drop trigger if exists pnp_done_team on public.team_requests;
create trigger pnp_done_team after update of status on public.team_requests for each row execute function public._pnp_trg_decided();

-- ---------- 5. deciding (used by the email buttons and by managers inside the staff area) ----------
create or replace function public._pnp_decide(p_kind text, p_id uuid, p_approve boolean, p_by uuid, p_note text, p_via text)
returns text language plpgsql security definer set search_path = public as $$
declare c record; t record; e public.time_entries; st text := case when p_approve then 'approved' else 'declined' end; s timestamptz; en timestamptz; n text := nullif(trim(coalesce(p_note, '')), '');
begin
  if p_kind = 'time_off' then
    update public.time_off_requests set status = st, decided_by = p_by, decided_at = now(), manager_note = coalesce(n, manager_note) where id = p_id and status = 'pending';
    if not found then raise exception 'That request was already dealt with.'; end if;
    return case when p_approve then 'Approved. It now shows on the schedule.' else 'Not approved. The worker will be told.' end;
  elsif p_kind = 'correction' then
    select * into c from public.time_corrections where id = p_id and status = 'pending' for update;
    if not found then raise exception 'That request was already dealt with.'; end if;
    if p_approve then
      select * into e from public.time_entries where id = c.entry_id;
      if e.id is null then raise exception 'That shift no longer exists.'; end if;
      update public.time_entries set clock_in = c.new_in, clock_out = c.new_out, edited_by = p_by, edited_at = now(), edit_reason = left('Staff correction approved: ' || c.reason, 300) where id = c.entry_id;
      insert into public.time_entry_audit (entry_id, user_id, action, changed_by, old_in, old_out, new_in, new_out, reason)
        values (c.entry_id, c.user_id, 'edit', p_by, e.clock_in, e.clock_out, c.new_in, c.new_out, left('Staff correction approved (' || p_via || '): ' || c.reason, 300));
    end if;
    update public.time_corrections set status = st, decided_by = p_by, decided_at = now(), manager_note = n where id = p_id;
    return case when p_approve then 'Approved. The clock time was changed.' else 'Not approved. The clock time stays as it was.' end;
  else
    select * into t from public.team_requests where id = p_id and status = 'pending' for update;
    if not found then raise exception 'That request was already dealt with.'; end if;
    if p_approve and t.day is not null and t.from_time is not null and t.to_time is not null then
      s := (t.day + t.from_time) at time zone 'America/Vancouver';
      en := (case when t.to_time > t.from_time then t.day + t.to_time else t.day + 1 + t.to_time end) at time zone 'America/Vancouver';
      if t.kind = 'forgot_clock' then
        insert into public.time_entries (user_id, clock_in, clock_out, edited_by, edited_at, edit_reason) values (t.user_id, s, en, p_by, now(), left('Missed clock added (approved): ' || coalesce(t.details, ''), 300)) returning * into e;
        insert into public.time_entry_audit (entry_id, user_id, action, changed_by, new_in, new_out, reason) values (e.id, e.user_id, 'add', p_by, e.clock_in, e.clock_out, left('Missed clock added (' || p_via || '): ' || coalesce(t.details, ''), 300));
      elsif t.kind = 'extra_shift' then
        insert into public.shifts (user_id, start_time, end_time, note, created_by) values (t.user_id, s, en, 'Extra shift (approved)', p_by);
      elsif t.kind = 'change_shift' and t.shift_id is not null and exists (select 1 from public.shifts where id = t.shift_id) then
        update public.shifts set start_time = s, end_time = en where id = t.shift_id;
      end if;
    end if;
    update public.team_requests set status = st, decided_by = p_by, decided_at = now(), manager_note = n where id = p_id;
    return case when p_approve then 'Approved. The schedule was updated.' else 'Not approved. The worker will be told.' end;
  end if;
end $$;

-- a manager deciding inside the staff area
create or replace function public.admin_decide(p_kind text, p_id uuid, p_approve boolean, p_note text default null)
returns text language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Managers only'; end if;
  return public._pnp_decide(p_kind, p_id, p_approve, auth.uid(), p_note, 'app');
end $$;

create or replace function public.admin_decide_time_correction(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Managers only'; end if;
  perform public._pnp_decide('correction', p_id, p_approve, auth.uid(), p_note, 'app');
end $$;

-- the email buttons: no sign-in, the long secret link is the key (it stops working once a decision is made)
create or replace function public._pnp_find(p_token text, out k text, out i uuid) language plpgsql stable security definer set search_path = public as $$
begin
  if p_token is null or length(p_token) < 32 then return; end if;
  select 'time_off', id into k, i from public.time_off_requests where decision_token = p_token;
  if i is null then select 'correction', id into k, i from public.time_corrections where decision_token = p_token; end if;
  if i is null then select 'team', id into k, i from public.team_requests where decision_token = p_token; end if;
end $$;

create or replace function public.decision_info(p_token text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f record; q record;
begin
  select * into f from public._pnp_find(p_token);
  if f.i is null then return jsonb_build_object('found', false); end if;
  select * into q from public._pnp_req(f.k, f.i);
  return jsonb_build_object('found', true, 'who', public._pnp_who(q.user_id), 'label', q.label, 'summary', q.summary, 'status', q.status);
end $$;

create or replace function public.decide_by_token(p_token text, p_approve boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare f record; msg text;
begin
  select * into f from public._pnp_find(p_token);
  if f.i is null then return jsonb_build_object('ok', false, 'message', 'This link is not valid.'); end if;
  msg := public._pnp_decide(f.k, f.i, p_approve, public._pnp_approver(), null, 'email');
  return jsonb_build_object('ok', true, 'message', msg);
exception when others then
  return jsonb_build_object('ok', false, 'message', sqlerrm);
end $$;

-- ---------- 6. what workers can ask for ----------
create or replace function public.request_team_change(p_kind text, p_day date, p_from time, p_to time, p_shift uuid default null, p_details text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare rid uuid; today date := (now() at time zone 'America/Vancouver')::date;
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  if p_kind not in ('change_shift','extra_shift','forgot_clock','other') then raise exception 'Unknown request'; end if;
  if length(coalesce(p_details, '')) > 300 then raise exception 'Please keep the note under 300 characters.'; end if;
  if p_kind = 'other' then
    if length(trim(coalesce(p_details, ''))) < 3 then raise exception 'Please write what you need.'; end if;
  else
    if p_day is null or p_from is null or p_to is null or p_to = p_from then raise exception 'Please fill in the day, the start time and the end time.'; end if;
    if p_kind = 'forgot_clock' and (p_day > today or p_day < today - 14) then raise exception 'Pick a day from the last 2 weeks.'; end if;
    if p_kind <> 'forgot_clock' and p_day < today then raise exception 'That day has already passed. Use "I forgot to clock" instead.'; end if;
  end if;
  if (select count(*) from (select 1 from public.team_requests where user_id = auth.uid() and status = 'pending') x) >= 10 then raise exception 'You have 10 requests waiting. Please wait for answers.'; end if;
  insert into public.team_requests (user_id, kind, day, from_time, to_time, shift_id, details) values (auth.uid(), p_kind, p_day, p_from, p_to, p_shift, nullif(trim(coalesce(p_details, '')), '')) returning id into rid;
  return rid;
end $$;

-- changed my mind: take my own waiting request back
create or replace function public.cancel_my_request(p_kind text, p_id uuid) returns void language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_kind = 'time_off' then update public.time_off_requests set status = 'cancelled', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending';
  elsif p_kind = 'correction' then update public.time_corrections set status = 'declined', manager_note = 'Taken back by the worker', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending';
  else update public.team_requests set status = 'cancelled', decided_at = now() where id = p_id and user_id = auth.uid() and status = 'pending'; end if;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'That request was already answered.'; end if;
end $$;

-- the list shown in the Schedule: mine (everyone on staff) or everybody's (managers)
create or replace function public.request_feed(p_all boolean default false)
returns table (kind text, id uuid, user_id uuid, label text, summary text, status text, note text, created_at timestamptz, decided_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare w interval;
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  if p_all and not public.is_admin() then raise exception 'Managers only'; end if;
  w := case when p_all then interval '7 days' else interval '21 days' end;
  return query
  with ids as (
    select 'time_off'::text k, t.id, t.created_at from public.time_off_requests t where (p_all or t.user_id = auth.uid()) and t.status <> 'cancelled' and (t.status = 'pending' or t.created_at > now() - w)
    union all
    select 'correction', c.id, c.created_at from public.time_corrections c where (p_all or c.user_id = auth.uid()) and (c.status = 'pending' or c.created_at > now() - w)
    union all
    select 'team', r.id, r.created_at from public.team_requests r where (p_all or r.user_id = auth.uid()) and r.status <> 'cancelled' and (r.status = 'pending' or r.created_at > now() - w)
  )
  select i.k, i.id, q.user_id, q.label, q.summary, q.status, q.note, q.created_at, q.decided_at
    from ids i cross join lateral public._pnp_req(i.k, i.id) q
   order by (q.status = 'pending') desc, q.created_at desc limit 60;
end $$;

-- sick days now wait for the yes too (they still show right away to the person who sent them and to managers)
create or replace function public.report_sick(p_date date, p_from time default null, p_to time default null, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid; today date := (now() at time zone 'America/Vancouver')::date;
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  if p_date is null or p_date < today - 2 or p_date > today + 14 then raise exception 'Please pick a day from 2 days ago up to 2 weeks from now.'; end if;
  if (p_from is null) <> (p_to is null) then raise exception 'For part of a day, fill in both the from and to times.'; end if;
  if p_from is not null and p_to <= p_from then raise exception 'The to time must be after the from time.'; end if;
  if length(coalesce(p_note,'')) > 250 then raise exception 'Please keep the note under 250 characters.'; end if;
  insert into public.time_off_requests (user_id, start_date, end_date, reason, status, kind, start_time, end_time)
  values (auth.uid(), p_date, p_date, 'Sick day' || case when nullif(trim(p_note),'') is null then '' else ': ' || trim(p_note) end, 'pending', 'sick', p_from, p_to)
  returning id into rid;
  return rid;
end $$;

-- ---------- 7. managers: who gets the emails ----------
create or replace function public.admin_get_notify() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare n record;
begin
  if not public.is_admin() then raise exception 'Managers only'; end if;
  select * into n from public.notify_config where id = 1;
  return jsonb_build_object('approver_email', n.approver_email, 'email_ready', (n.notify_url is not null and n.notify_secret is not null));
end $$;

create or replace function public.admin_save_approver(p_email text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Managers only'; end if;
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That does not look like an email address.'; end if;
  update public.notify_config set approver_email = lower(trim(p_email)), updated_at = now() where id = 1;
end $$;

-- ---------- 8. who may call what ----------
revoke all on function public._pnp_t(time), public._pnp_ts(timestamptz), public._pnp_d(date), public._pnp_who(uuid), public._pnp_approver(),
  public._pnp_req(text,uuid), public._pnp_mail(text,text,text,text[],text), public._pnp_decide(text,uuid,boolean,uuid,text,text), public._pnp_find(text) from public, anon, authenticated;
revoke all on function public.admin_decide(text,uuid,boolean,text), public.admin_decide_time_correction(uuid,boolean,text), public.request_team_change(text,date,time,time,uuid,text),
  public.cancel_my_request(text,uuid), public.request_feed(boolean), public.report_sick(date,time,time,text), public.admin_get_notify(), public.admin_save_approver(text) from public, anon;
grant execute on function public.admin_decide(text,uuid,boolean,text), public.admin_decide_time_correction(uuid,boolean,text), public.request_team_change(text,date,time,time,uuid,text),
  public.cancel_my_request(text,uuid), public.request_feed(boolean), public.report_sick(date,time,time,text), public.admin_get_notify(), public.admin_save_approver(text) to authenticated;
revoke all on function public.decision_info(text), public.decide_by_token(text,boolean) from public;
grant execute on function public.decision_info(text), public.decide_by_token(text,boolean) to anon, authenticated;
