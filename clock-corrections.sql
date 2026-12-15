-- Paws n' Play: "Fix my time" (staff correct a clock-in / clock-out time)
-- Run ONCE in Supabase > SQL Editor > New query > paste all > Run.
-- Needs the time clock (timeclock.sql) to be set up already.

do $$ begin
  if (select data_type from information_schema.columns where table_schema='public' and table_name='time_entries' and column_name='id') <> 'uuid' then
    raise exception 'time_entries.id is not a uuid - tell Claude before running this';
  end if;
end $$;

create table if not exists public.time_corrections (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null,
  user_id uuid not null,
  old_in timestamptz,
  old_out timestamptz,
  new_in timestamptz not null,
  new_out timestamptz,
  reason text not null,
  status text not null default 'pending' check (status in ('pending','approved','declined')),
  manager_note text,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.time_corrections enable row level security;
drop policy if exists tcorr_read on public.time_corrections;
create policy tcorr_read on public.time_corrections for select using (user_id = auth.uid() or public.is_admin());

-- Staff: ask for a correction on their OWN shift from the last 14 days.
create or replace function public.request_time_correction(p_entry uuid, p_in timestamptz, p_out timestamptz, p_reason text)
returns uuid language plpgsql security definer set search_path = public as $$
declare e record; nid uuid;
begin
  if auth.uid() is null or not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  select * into e from public.time_entries where id = p_entry;
  if not found or e.user_id <> auth.uid() then raise exception 'That is not your shift'; end if;
  if e.clock_in < now() - interval '14 days' then raise exception 'That shift is too old. Please ask a manager.'; end if;
  if p_in is null or p_in > now() + interval '5 minutes' then raise exception 'The clock-in time cannot be in the future'; end if;
  if p_out is not null and (p_out <= p_in or p_out > now() + interval '5 minutes') then raise exception 'Check the clock-out time'; end if;
  if p_out is not null and p_out - p_in > interval '16 hours' then raise exception 'That shift is longer than 16 hours. Please check the times.'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'Please say why'; end if;
  update public.time_corrections set status = 'declined', manager_note = 'Replaced by a newer request', decided_at = now()
    where entry_id = p_entry and status = 'pending';
  insert into public.time_corrections(entry_id,user_id,old_in,old_out,new_in,new_out,reason)
    values (p_entry, auth.uid(), e.clock_in, e.clock_out, p_in, p_out, trim(p_reason)) returning id into nid;
  return nid;
end $$;

-- Manager: approve (changes the shift, written to the change log) or decline.
create or replace function public.admin_decide_time_correction(p_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not public.is_admin() then raise exception 'Managers only'; end if;
  select * into c from public.time_corrections where id = p_id and status = 'pending';
  if not found then raise exception 'That request was already dealt with'; end if;
  if p_approve then
    perform public.admin_save_entry(c.entry_id, c.user_id, c.new_in, c.new_out, 'Staff correction approved: ' || c.reason);
  end if;
  update public.time_corrections set status = case when p_approve then 'approved' else 'declined' end,
    manager_note = nullif(trim(coalesce(p_note,'')),''), decided_by = auth.uid(), decided_at = now() where id = p_id;
end $$;

grant execute on function public.request_time_correction(uuid,timestamptz,timestamptz,text) to authenticated;
grant execute on function public.admin_decide_time_correction(uuid,boolean,text) to authenticated;
