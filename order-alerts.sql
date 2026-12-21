-- PAWS N' PLAY - instant email alerts for every online order and every new waiver, plus the email-list tables.
-- Run ONCE in Supabase > SQL Editor. Safe to run twice. No cost.
-- Needs: approvals.sql already run (it created notify_config and the email sender), and purchases.sql / pending-waivers.sql.
-- Emails go out through the SAME Google Apps Script already set up for approvals, so nothing new to deploy.

-- ---------- 1. where the staff alerts go ----------
alter table public.notify_config add column if not exists staff_email text default 'pawsnplayvancouver@gmail.com';
update public.notify_config set staff_email = 'pawsnplayvancouver@gmail.com' where id = 1 and coalesce(staff_email, '') = '';

-- ---------- 2. every ONLINE order sends an email the moment it is saved ----------
create or replace function public._pnp_trg_order() returns trigger language plpgsql security definer set search_path = public as $$
declare cfg record; its text; cake boolean; head text; lines text[]; subj text;
begin
  begin
    if coalesce(new.source, 'web') = 'counter' then return new; end if;               -- register sales: staff were there
    if new.paid_at < now() - interval '3 days' then return new; end if;                -- old orders re-imported by a catch-up: stay quiet
    select * into cfg from public.notify_config where id = 1;
    select string_agg((coalesce(i->>'qty', '1')) || ' x ' || coalesce(i->>'name', 'item') ||
           case when coalesce(i->>'variation', '') <> '' then ' (' || (i->>'variation') || ')' else '' end, ', ')
      into its from jsonb_array_elements(coalesce(new.items, '[]'::jsonb)) i;
    cake := coalesce(its, '') ilike '%cake%' or coalesce(new.pickup_date, '') <> '';
    head := case when cake then 'New CAKE order: pickup ' || coalesce(nullif(new.pickup_date, ''), 'date not given') else 'New online order' end;
    subj := case when cake then 'CAKE ORDER - pickup ' || coalesce(nullif(new.pickup_date, ''), '?') || ' - ' || coalesce(nullif(new.buyer_name, ''), 'website customer')
                 else 'New online order - ' || coalesce(nullif(new.buyer_name, ''), 'website customer') end;
    lines := array[
      'Customer: ' || coalesce(nullif(new.buyer_name, ''), 'not given') || case when coalesce(new.buyer_email, '') <> '' then '  (' || new.buyer_email || ')' else '' end,
      'Items: ' || coalesce(its, 'see the Purchases tab'),
      case when coalesce(new.pickup_date, '') <> '' then 'Pickup date: ' || new.pickup_date else 'Pickup: no date chosen' end,
      case when coalesce(new.notes, '') <> '' then 'Cake / order notes: ' || new.notes else 'No notes were left.' end,
      'Paid online: $' || to_char(new.total_cents / 100.0, 'FM999990.00') || ' (tax included)',
      case when coalesce(new.pickup_date, '') ~ '^\d{4}-\d{2}-\d{2}$'
        then 'Add to Google Calendar: https://calendar.google.com/calendar/render?action=TEMPLATE&text=' || replace(regexp_replace('PICKUP ' || coalesce(new.buyer_name, '') || ' ' || coalesce(its, ''), '[^A-Za-z0-9 ]', '', 'g'), ' ', '+')
             || '&dates=' || to_char(new.pickup_date::date, 'YYYYMMDD') || '/' || to_char(new.pickup_date::date + 1, 'YYYYMMDD')
        else 'No pickup date, so nothing to add to the calendar.' end,
      'It is also in the Staff Area under Purchases. The customer gets their Square receipt by email automatically.'
    ];
    perform public._pnp_mail(cfg.staff_email, subj, head, lines, null);
    if coalesce(cfg.approver_email, '') <> '' and lower(cfg.approver_email) <> lower(coalesce(cfg.staff_email, '')) then
      perform public._pnp_mail(cfg.approver_email, subj, head, lines, null);
    end if;
  exception when others then null;                                                     -- an email problem must never stop an order from saving
  end;
  return new;
end $$;
drop trigger if exists pnp_order_alert on public.purchases;
create trigger pnp_order_alert after insert on public.purchases for each row execute function public._pnp_trg_order();

-- ---------- 3. every waiver that reaches the database sends the team an email ----------
create or replace function public._pnp_trg_waiver() returns trigger language plpgsql security definer set search_path = public as $$
declare cfg record; a jsonb; who text; lines text[];
begin
  begin
    select * into cfg from public.notify_config where id = 1;
    a := coalesce(new.answers, '{}'::jsonb);
    who := coalesce(nullif(new.signed_name, ''), a->>'Owner / Handler Name', 'a customer');
    lines := array[
      'Owner: ' || who || ' - ' || coalesce(a->>'Owner Email', '') || ' - ' || coalesce(a->>'Owner Phone', ''),
      'Dog: ' || coalesce(a->>'Dog Name', '?') || ' (' || coalesce(a->>'Dog Breed', 'breed not given') || ')   Licence tag: ' || coalesce(a->>'Dog Licence Tag Number', '?'),
      'Interested in: ' || coalesce(nullif(a->>'Interested In', ''), a->>'Intended Service', 'not said'),
      'Reminder: the vaccine records (rabies and kennel cough) still need to be checked and marked as received in the Staff Area, Waivers & vaccinations tab.'
    ];
    perform public._pnp_mail(cfg.staff_email, 'New waiver: ' || who || ' - ' || coalesce(a->>'Dog Name', 'dog'), 'New dog owner waiver', lines, null);
  exception when others then null;
  end;
  return new;
end $$;
do $$ begin
  if to_regclass('public.pending_waivers') is not null then
    drop trigger if exists pnp_waiver_alert on public.pending_waivers;
    create trigger pnp_waiver_alert after insert on public.pending_waivers for each row execute function public._pnp_trg_waiver();
  end if;
  if to_regclass('public.waivers') is not null then
    drop trigger if exists pnp_waiver_alert on public.waivers;
    create trigger pnp_waiver_alert after insert on public.waivers for each row execute function public._pnp_trg_waiver();
  end if;
end $$;

-- ---------- 4. the email list: who is interested in what (only people who said yes to emails) ----------
create table if not exists public.marketing_contacts (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and char_length(email) between 5 and 200),
  name text,
  phone text,
  interests text[] not null default '{}',
  source text,
  consent_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.marketing_contacts enable row level security;
drop policy if exists marketing_staff_read on public.marketing_contacts;
create policy marketing_staff_read on public.marketing_contacts for select to authenticated using (public.is_staff());
revoke all on public.marketing_contacts from public, anon, authenticated;
grant select on public.marketing_contacts to authenticated;

-- The website calls this (no sign-in needed) when someone ticks "email me news and offers". It can only ADD or widen a contact.
create or replace function public.add_marketing_contact(p_email text, p_name text, p_phone text, p_interests text[], p_source text)
returns boolean language plpgsql security definer set search_path = public as $$
declare e text := lower(trim(coalesce(p_email, ''))); ints text[];
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(e) > 200 then return false; end if;
  select coalesce(array_agg(distinct left(trim(x), 40)) filter (where trim(x) <> ''), '{}') into ints from unnest(coalesce(p_interests, '{}')) x;
  ints := ints[1:12];
  insert into public.marketing_contacts (email, name, phone, interests, source)
    values (e, left(trim(coalesce(p_name, '')), 120), left(trim(coalesce(p_phone, '')), 40), ints, left(coalesce(p_source, 'website'), 40))
  on conflict (email) do update set
    interests = (select coalesce(array_agg(distinct v), '{}') from unnest(public.marketing_contacts.interests || excluded.interests) v),
    name = coalesce(nullif(public.marketing_contacts.name, ''), excluded.name),
    phone = coalesce(nullif(public.marketing_contacts.phone, ''), excluded.phone),
    unsubscribed_at = null, updated_at = now();
  return true;
end $$;
revoke all on function public.add_marketing_contact(text, text, text, text[], text) from public;
grant execute on function public.add_marketing_contact(text, text, text, text[], text) to anon, authenticated;
