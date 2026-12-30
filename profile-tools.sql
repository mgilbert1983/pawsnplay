-- PAWS N' PLAY - edit profiles by hand, add people and dogs by hand. Run ONCE in Supabase > SQL Editor > Run. Safe to run twice. No cost.
-- Part 1: staff can fix details on existing customer and dog profiles.
-- Part 2: people added by hand (no login) can have dogs, photos and vaccination records, so they show in the Dog Gallery too.

drop policy if exists dogs_staff_insert on public.dogs;
create policy dogs_staff_insert on public.dogs for insert to authenticated
  with check (public.is_staff() or public.is_admin());
drop policy if exists dogs_staff_update on public.dogs;
create policy dogs_staff_update on public.dogs for update to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());

-- staff may change details (name, phone, emergency contact...) of CUSTOMER profiles only, never team accounts or roles
drop policy if exists profiles_update_staff_customers on public.profiles;
create policy profiles_update_staff_customers on public.profiles for update to authenticated
  using ((public.is_staff() or public.is_admin()) and role = 'customer')
  with check ((public.is_staff() or public.is_admin()) and role = 'customer');

-- staff may add/replace a dog's photo in the private photo area
drop policy if exists dogphoto_staff_add on storage.objects;
create policy dogphoto_staff_add on storage.objects for insert to authenticated
  with check (bucket_id = 'dog-photos' and (public.is_staff() or public.is_admin()));
drop policy if exists dogphoto_staff_update on storage.objects;
create policy dogphoto_staff_update on storage.objects for update to authenticated
  using (bucket_id = 'dog-photos' and (public.is_staff() or public.is_admin()))
  with check (bucket_id = 'dog-photos' and (public.is_staff() or public.is_admin()));

alter table public.staff_customers add column if not exists emergency_name text;
alter table public.staff_customers add column if not exists emergency_phone text;

create table if not exists public.staff_dogs (
  id uuid primary key default gen_random_uuid(),
  walkin_id uuid not null references public.staff_customers(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  breed text, licence_tag text, vet_name text, vet_phone text, photo_path text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.staff_dog_vax (
  id uuid primary key default gen_random_uuid(),
  dog_id uuid not null references public.staff_dogs(id) on delete cascade,
  vaccine text not null check (vaccine in ('rabies', 'bordetella')),
  expiry_date date not null,
  file_path text, file_name text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.staff_dogs enable row level security;
alter table public.staff_dog_vax enable row level security;
drop policy if exists staff_dogs_all on public.staff_dogs;
create policy staff_dogs_all on public.staff_dogs for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());
drop policy if exists staff_dog_vax_all on public.staff_dog_vax;
create policy staff_dog_vax_all on public.staff_dog_vax for all to authenticated
  using (public.is_staff() or public.is_admin()) with check (public.is_staff() or public.is_admin());
revoke all on public.staff_dogs, public.staff_dog_vax from public, anon;
grant select, insert, update, delete on public.staff_dogs, public.staff_dog_vax to authenticated;
