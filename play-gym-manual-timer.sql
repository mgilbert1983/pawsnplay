-- PAWS N' PLAY - start a play-gym timer by hand, right now, for anyone (a cafe guest, a booking, a walk-in). Run ONCE in Supabase > SQL Editor > Run. Safe to run twice. Cost: none.
create or replace function public.staff_start_timer_now(p_name text, p_dog text default null, p_minutes int default 30) returns uuid
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  if not public.is_staff() then raise exception 'Staff only'; end if;
  if p_minutes is null or p_minutes < 5 or p_minutes > 240 then raise exception 'Choose between 5 and 240 minutes.'; end if;
  if nullif(trim(coalesce(p_name,'')),'') is null and nullif(trim(coalesce(p_dog,'')),'') is null then raise exception 'Please type a name or the dog''s name.'; end if;
  insert into public.play_sessions (owner_name, dog_name, base_minutes, status, started_at, ends_at, started_by, note)
  values (nullif(trim(p_name),''), nullif(trim(p_dog),''), p_minutes, 'running', now(), now() + make_interval(mins => p_minutes), auth.uid(), 'Started by hand.')
  returning id into rid;
  return rid;
end $$;
revoke all on function public.staff_start_timer_now(text, text, int) from public, anon;
grant execute on function public.staff_start_timer_now(text, text, int) to authenticated;
