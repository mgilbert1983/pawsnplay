-- Customer comments shown on the website. Run once in the Supabase SQL editor (safe to run again).
-- Visitors send a comment through the contact form (topic "Leave a comment"); it waits as 'pending'
-- until staff approve it in the Staff Area (Customers > Customer comments). Approved comments replace
-- the sample comments on the home page, newest first, up to six.

create table if not exists public.site_reviews (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author text not null,
  body text not null,
  stars int not null default 5 check (stars between 1 and 5),
  email text,
  source text not null default 'website',
  status text not null default 'pending' check (status in ('pending','approved','hidden'))
);
alter table public.site_reviews enable row level security;
drop policy if exists reviews_staff_all on public.site_reviews;
create policy reviews_staff_all on public.site_reviews for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Visitors can only add a pending comment, through this function.
create or replace function public.submit_review(p_name text, p_body text, p_email text, p_stars int)
returns boolean language plpgsql security definer set search_path = public as $$
declare nm text := left(trim(coalesce(p_name, '')), 60); bd text := trim(coalesce(p_body, ''));
begin
  if length(bd) < 15 or length(bd) > 700 then return false; end if;
  if nm = '' then nm := 'A happy customer'; end if;
  if (select count(*) from public.site_reviews where status = 'pending' and created_at > now() - interval '1 hour') > 30 then return false; end if;
  insert into public.site_reviews(author, body, stars, email, source, status)
  values (nm, bd, greatest(1, least(5, coalesce(p_stars, 5))), nullif(left(trim(coalesce(p_email, '')), 120), ''), 'website', 'pending');
  return true;
end $$;
grant execute on function public.submit_review(text, text, text, int) to anon, authenticated;

-- What the home page shows: approved comments only, newest first.
create or replace function public.public_reviews()
returns table(author text, body text, stars int) language sql security definer set search_path = public as $$
  select author, body, stars from public.site_reviews where status = 'approved' order by created_at desc limit 6;
$$;
grant execute on function public.public_reviews() to anon, authenticated;
