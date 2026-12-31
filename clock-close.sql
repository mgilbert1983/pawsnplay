-- Paws n' Play: shifts close at the store's closing time (5:00 pm Vancouver).
-- 1) a plain clock-out after closing is recorded as closing time
-- 2) any shift still open after closing is closed at closing time (every 10 min, and when Time clock opens)
-- 3) a manager edit (edited_by / edited_at set) is never capped = the "special permission" for late nights
-- Closing time is set in pnp_close_time() below. To change it, re-run that one function with a new time.

create or replace function public.pnp_close_time() returns time language sql immutable as $$
  select time '17:00';
$$;

create or replace function public.tc_cap_close() returns trigger language plpgsql as $$
declare cutoff timestamptz;
begin
  if new.clock_out is not null and new.edited_by is null and new.edited_at is null then
    cutoff := (((new.clock_in at time zone 'America/Vancouver')::date + public.pnp_close_time()) at time zone 'America/Vancouver');
    if new.clock_in < cutoff and new.clock_out > cutoff then
      new.clock_out := cutoff;
      new.note := left(coalesce(nullif(new.note,'') || ' - ', '') || 'Closed at store closing time', 300);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists tc_cap_close on public.time_entries;
create trigger tc_cap_close before insert or update on public.time_entries for each row execute function public.tc_cap_close();

create or replace function public.close_stale_shifts() returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update public.time_entries e
     set clock_out = (((e.clock_in at time zone 'America/Vancouver')::date + public.pnp_close_time()) at time zone 'America/Vancouver'),
         note = left(coalesce(nullif(e.note,'') || ' - ', '') || 'Auto-closed at store closing time', 300)
   where e.clock_out is null
     and e.clock_in < (((e.clock_in at time zone 'America/Vancouver')::date + public.pnp_close_time()) at time zone 'America/Vancouver')
     and now() >= (((e.clock_in at time zone 'America/Vancouver')::date + public.pnp_close_time()) at time zone 'America/Vancouver');
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public.close_stale_shifts() to authenticated;

do $$ begin
  create extension if not exists pg_cron with schema pg_catalog;
  perform cron.unschedule(jobid) from cron.job where jobname = 'pnp-close-shifts';
  perform cron.schedule('pnp-close-shifts', '*/10 * * * *', 'select public.close_stale_shifts()');
exception when others then raise notice 'pg_cron not set up: %', sqlerrm;
end $$;

select public.close_stale_shifts() as closed_now;
