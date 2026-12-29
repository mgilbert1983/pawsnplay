-- PAWS N' PLAY - staff notes, documents and "no login" customers. Run ONCE in Supabase > SQL Editor > Run. Safe to run twice. Cost: none.
-- 1) staff_customers: people the team adds by hand WITHOUT sending any email (no login is created).
-- 2) customer_notes: a private note and/or an uploaded document on any customer (with or without a login).
-- 3) a private storage area "customer-files" for the uploaded documents. Staff and admins only.

create table if not exists public.staff_customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(full_name) between 1 and 120),
  email text check (email is null or char_length(email) <= 200),
  phone text check (phone is null or char_length(phone) <= 40),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.customer_notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  walkin_id uuid references public.staff_customers(id) on delete cascade,
  note text check (note is null or char_length(note) <= 4000),
  file_path text check (file_path is null or char_length(file_path) <= 300),
  file_name text check (file_name is null or char_length(file_name) <= 200),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((owner_id is not null)::int + (walkin_id is not null)::int = 1),
  check (note is not null or file_path is not null)
);
create index if not exists customer_notes_owner_idx on public.customer_notes (owner_id);
create index if not exists customer_notes_walkin_idx on public.customer_notes (walkin_id);

alter table public.staff_customers enable row level security;
alter table public.customer_notes enable row level security;

drop policy if exists staff_customers_all on public.staff_customers;
create policy staff_customers_all on public.staff_customers for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());

drop policy if exists customer_notes_all on public.customer_notes;
create policy customer_notes_all on public.customer_notes for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());

revoke all on public.staff_customers, public.customer_notes from public, anon;
grant select, insert, update, delete on public.staff_customers, public.customer_notes to authenticated;

-- private file area (25 MB per file; PDF, images, Word)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('customer-files', 'customer-files', false, 26214400,
        array['application/pdf','image/jpeg','image/png','image/webp','image/heic','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do nothing;

drop policy if exists customer_files_staff on storage.objects;
create policy customer_files_staff on storage.objects for all to authenticated
  using (bucket_id = 'customer-files' and (public.is_staff() or public.is_admin()))
  with check (bucket_id = 'customer-files' and (public.is_staff() or public.is_admin()));
