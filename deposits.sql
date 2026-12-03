-- PAWS N' PLAY - deposits must not earn the free 30 play-gym minutes. Run ONCE in Supabase > SQL Editor. Safe to run twice.
-- A purchase whose items include the word "deposit" (Grooming deposit, Birthday party deposit, Deposit) is skipped by the free-time gift.
create or replace function public._gift_play_time() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) e where lower(coalesce(e->>'name','')) like '%deposit%') then
    return new;
  end if;
  insert into public.play_sessions (purchase_id, owner_email, owner_name, base_minutes)
  values (new.id, nullif(lower(trim(coalesce(new.buyer_email,''))),''), new.buyer_name, 30)
  on conflict (purchase_id) do nothing;
  return new;
end $$;
