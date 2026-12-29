-- PAWS N' PLAY - reception chat. Run ONCE in Supabase > SQL Editor > Run. Safe to run twice. Cost: none.
-- Customers on the website write to reception; the team answers in Staff Area > Chats.
-- Visitors never touch the tables directly: they use the five small functions below, with a private random code kept in their own browser.

create table if not exists public.chat_threads (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (char_length(token) between 20 and 80),
  contact text check (contact is null or char_length(contact) <= 200),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  staff_seen_at timestamptz,
  visitor_seen_at timestamptz
);

create table if not exists public.chat_messages (
  id bigint generated always as identity primary key,
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  sender text not null check (sender in ('visitor', 'staff')),
  body text not null check (char_length(body) between 1 and 1000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_thread_idx on public.chat_messages (thread_id, id);

create table if not exists public.chat_settings (
  id int primary key default 1 check (id = 1),
  online_until timestamptz
);
insert into public.chat_settings (id, online_until) values (1, null) on conflict (id) do nothing;

alter table public.chat_threads enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_settings enable row level security;

drop policy if exists chat_threads_staff on public.chat_threads;
create policy chat_threads_staff on public.chat_threads for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());
drop policy if exists chat_messages_staff on public.chat_messages;
create policy chat_messages_staff on public.chat_messages for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());
drop policy if exists chat_settings_staff on public.chat_settings;
create policy chat_settings_staff on public.chat_settings for select to authenticated
  using (public.is_staff() or public.is_admin());

revoke all on public.chat_threads, public.chat_messages, public.chat_settings from public, anon;
grant select, insert, update, delete on public.chat_threads, public.chat_messages to authenticated;
grant select on public.chat_settings to authenticated;

-- 1) the website asks: is reception online right now? (true only while a staff page is open and switched to Online)
create or replace function public.chat_status() returns boolean
language sql security definer set search_path = public stable as $$
  select coalesce((select online_until > now() from public.chat_settings where id = 1), false);
$$;

-- 2) staff pages call this every minute while "Reception online" is on (or with false to go offline)
create or replace function public.chat_heartbeat(p_on boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not (public.is_staff() or public.is_admin()) then raise exception 'Staff only'; end if;
  update public.chat_settings set online_until = case when p_on then now() + interval '100 seconds' else now() - interval '1 second' end where id = 1;
  return p_on;
end $$;

-- 3) a visitor sends a message (the first one starts the conversation)
create or replace function public.chat_send(p_token text, p_body text, p_contact text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare t uuid; b text := btrim(coalesce(p_body, ''));
begin
  if char_length(coalesce(p_token, '')) < 20 or char_length(coalesce(p_token, '')) > 80 then raise exception 'Bad request'; end if;
  if char_length(b) < 1 or char_length(b) > 1000 then raise exception 'Message length'; end if;
  select id into t from public.chat_threads where token = p_token;
  if t is null then
    if (select count(*) from public.chat_threads where created_at > now() - interval '1 hour') >= 80 then raise exception 'Busy, try again soon'; end if;
    insert into public.chat_threads (token) values (p_token) returning id into t;
  end if;
  if (select count(*) from public.chat_messages where thread_id = t and sender = 'visitor' and created_at > now() - interval '1 minute') >= 8 then raise exception 'Slow down'; end if;
  if (select count(*) from public.chat_messages where thread_id = t and sender = 'visitor') >= 300 then raise exception 'Limit reached'; end if;
  insert into public.chat_messages (thread_id, sender, body) values (t, 'visitor', b);
  update public.chat_threads set last_message_at = now(), status = 'open',
    contact = coalesce(nullif(btrim(coalesce(p_contact, '')), ''), contact) where id = t;
  return true;
end $$;

-- 4) the visitor's browser reads its own conversation (marks it as seen by the visitor)
create or replace function public.chat_fetch(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare t public.chat_threads%rowtype;
begin
  if char_length(coalesce(p_token, '')) < 20 or char_length(p_token) > 80 then return jsonb_build_object('messages', '[]'::jsonb, 'seen_at', 0); end if;
  select * into t from public.chat_threads where token = p_token;
  if t.id is null then return jsonb_build_object('messages', '[]'::jsonb, 'seen_at', 0); end if;
  update public.chat_threads set visitor_seen_at = now() where id = t.id;
  return jsonb_build_object(
    'seen_at', coalesce((extract(epoch from t.staff_seen_at) * 1000)::bigint, 0),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'at', (extract(epoch from m.created_at) * 1000)::bigint) order by m.id)
                          from public.chat_messages m where m.thread_id = t.id), '[]'::jsonb));
end $$;

-- 5) the visitor leaves an email or phone number for a reply
create or replace function public.chat_contact(p_token text, p_contact text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if char_length(coalesce(p_token, '')) < 20 or char_length(coalesce(p_contact, '')) < 3 or char_length(p_contact) > 200 then return false; end if;
  update public.chat_threads set contact = btrim(p_contact) where token = p_token;
  return true;
end $$;

revoke all on function public.chat_status(), public.chat_heartbeat(boolean), public.chat_send(text, text, text), public.chat_fetch(text), public.chat_contact(text, text) from public;
grant execute on function public.chat_status(), public.chat_send(text, text, text), public.chat_fetch(text), public.chat_contact(text, text) to anon, authenticated;
grant execute on function public.chat_heartbeat(boolean) to authenticated;
