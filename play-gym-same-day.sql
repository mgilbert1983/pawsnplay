-- PAWS N' PLAY - free play-gym time is only good on the day it was earned. Run ONCE in Supabase > SQL Editor, AFTER play-gym.sql and play-gym-auto-cancel.sql. Safe to run twice.
-- "Day" means the Vancouver calendar day. At midnight unused free time is gone and can no longer be started. Time already running is not affected.
create or replace function public.staff_start_play_session(p_id uuid, p_dog text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if exists (select 1 from public.play_sessions where id = p_id and status = 'ready'
             and (created_at at time zone 'America/Vancouver')::date < (now() at time zone 'America/Vancouver')::date) then
    update public.play_sessions set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Expired: free time is only good on the day of purchase.' where id = p_id;
    raise exception 'That free time expired. It was only good on the day of the purchase.';
  end if;
  update public.play_sessions set status = 'running', started_at = now(), started_by = auth.uid(), dog_name = coalesce(nullif(trim(p_dog),''), dog_name),
         ends_at = now() + make_interval(mins => base_minutes + extra_minutes)
   where id = p_id and status = 'ready';
  if not found then raise exception 'That time was already started or cancelled.'; end if;
end $$;

create or replace function public.play_tidy() returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; k int;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  update public.play_sessions s set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Cancelled automatically: purchase refunded.'
    from public.purchases p where s.purchase_id = p.id and s.status = 'ready' and p.status = 'refunded';
  get diagnostics k = row_count; n := n + k;
  update public.play_sessions set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Expired: free time is only good on the day of purchase.'
   where status = 'ready' and (created_at at time zone 'America/Vancouver')::date < (now() at time zone 'America/Vancouver')::date;
  get diagnostics k = row_count; n := n + k;
  update public.play_sessions set status = 'finished', ended_at = ends_at, note = coalesce(note,'') || 'Closed automatically (not ended by staff).'
   where status = 'running' and ends_at < now() - interval '2 hours';
  get diagnostics k = row_count; n := n + k;
  update public.play_requests r set status = 'declined', decided_at = now()
    from public.play_sessions s where r.session_id = s.id and r.status = 'pending' and s.status <> 'running';
  return n;
end $$;
revoke all on function public.play_tidy() from public, anon;
grant execute on function public.play_tidy() to authenticated;
-- clear out anything already stale
update public.play_sessions set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Expired: free time is only good on the day of purchase.'
 where status = 'ready' and (created_at at time zone 'America/Vancouver')::date < (now() at time zone 'America/Vancouver')::date;
