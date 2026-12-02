-- PAWS N' PLAY - the system cancels free play-gym time by itself. Run ONCE in Supabase > SQL Editor, AFTER play-gym.sql. Safe to run twice.
--  1. A fully refunded purchase cancels its free 30 minutes automatically, if the dog has not gone in yet.
--     (A partial refund keeps the free time. Time already started or used is left alone.)
--  2. Any session someone forgot to End is closed by the system 2 hours after it ran out. Any "more time" request on a closed
--     session is declined. This tidy-up runs by itself each time a team member has the Staff Area open.
create or replace function public._cancel_gift_on_refund() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'refunded' and old.status is distinct from 'refunded' then
    update public.play_sessions set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Cancelled automatically: purchase refunded.'
     where purchase_id = new.id and status = 'ready';
  end if;
  return new;
end $$;
drop trigger if exists cancel_gift_on_refund on public.purchases;
create trigger cancel_gift_on_refund after update of status on public.purchases for each row execute function public._cancel_gift_on_refund();

create or replace function public.play_tidy() returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; k int;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  update public.play_sessions s set status = 'cancelled', ended_at = now(), note = coalesce(note,'') || 'Cancelled automatically: purchase refunded.'
    from public.purchases p where s.purchase_id = p.id and s.status = 'ready' and p.status = 'refunded';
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
