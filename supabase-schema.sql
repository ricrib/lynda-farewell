-- Supabase setup for Lynda's temporary contribution collection.
-- Run this in the Supabase SQL Editor.
-- IMPORTANT: keep Row Level Security enabled. Never put the service_role key in website files.

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  message text not null check (char_length(message) between 1 and 3000),
  photo_path text,
  gif_url text,
  music_url text,
  created_at timestamptz not null default now()
);

alter table public.contributions enable row level security;

-- Anyone can submit a contribution. Public reads are deliberately not enabled here;
-- the public static site will be generated from an export once the collection closes.
create policy "Anyone can submit a contribution"
on public.contributions for insert
to anon, authenticated
with check (
  char_length(trim(name)) between 1 and 80
  and char_length(trim(message)) between 1 and 3000
);

-- Only authenticated administrators can view and delete contributions.
create policy "Authenticated admins can view contributions"
on public.contributions for select
to authenticated
using (true);

create policy "Authenticated admins can delete contributions"
on public.contributions for delete
to authenticated
using (true);

-- Create a Storage bucket for optional images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'contribution-photos',
  'contribution-photos',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do nothing;

-- Anyone can upload a photo; only authenticated admins can remove uploaded files.
create policy "Anyone can upload contribution photos"
on storage.objects for insert
to anon, authenticated
with check (bucket_id = 'contribution-photos');

create policy "Authenticated admins can delete contribution photos"
on storage.objects for delete
to authenticated
using (bucket_id = 'contribution-photos');

-- Admin users should be created in Supabase Authentication manually.
-- Do not enable public sign-ups for this project.
