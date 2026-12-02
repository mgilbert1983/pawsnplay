-- PAWS N' PLAY - profile photos for the menu. Run ONCE in Supabase > SQL Editor > Run. Safe to run twice. Cost: none.
-- Adds a photo field to each account. Pictures are stored in the same private "dog-photos" area, in the person's own folder.
alter table public.profiles add column if not exists avatar_path text check (avatar_path is null or char_length(avatar_path) <= 300);
