-- Goso Play website: releases and free downloads
-- Run in the Supabase SQL editor. Requires public.is_admin() from the main schema.

create table if not exists public.app_releases (
  id uuid primary key default gen_random_uuid(),
  version text not null unique,
  version_code integer not null unique,
  channel text not null default 'stable' check (channel in ('stable','beta')),
  released_at date not null default current_date,
  apk_url text,
  apk_size_mb numeric(6,1),
  sha256 text,
  min_android text not null default 'Android 7.0 or newer',
  is_critical boolean not null default false,
  is_published boolean not null default false,
  notes jsonb not null default '[]'::jsonb,   -- [{"type":"new|improved|fixed|security","text":"..."}]
  created_at timestamptz not null default now()
);

create table if not exists public.media_downloads (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('audio','video')),
  title text not null check (length(trim(title)) > 0),
  artist text,
  description text,
  file_url text not null,
  cover_url text,
  size_mb numeric(7,1),
  duration_s integer,
  license text not null check (license in ('own','cc0','cc-by','licensed')),
  credit text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.app_releases enable row level security;
alter table public.media_downloads enable row level security;

drop policy if exists releases_read on public.app_releases;
create policy releases_read on public.app_releases for select to anon, authenticated
  using (is_published or public.is_admin());
drop policy if exists releases_write on public.app_releases;
create policy releases_write on public.app_releases for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists media_read on public.media_downloads;
create policy media_read on public.media_downloads for select to anon, authenticated
  using (is_published or public.is_admin());
drop policy if exists media_write on public.media_downloads;
create policy media_write on public.media_downloads for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select on public.app_releases, public.media_downloads to anon, authenticated;
grant insert, update, delete on public.app_releases, public.media_downloads to authenticated;

-- Public buckets: APK files and free downloads
insert into storage.buckets (id, name, public) values ('releases','releases',true), ('downloads','downloads',true)
on conflict (id) do nothing;

drop policy if exists "admins manage releases files" on storage.objects;
create policy "admins manage releases files" on storage.objects for all to authenticated
  using (bucket_id in ('releases','downloads') and public.is_admin())
  with check (bucket_id in ('releases','downloads') and public.is_admin());

-- Example release (edit the URL, size and checksum, then set is_published = true)
insert into public.app_releases (version, version_code, released_at, apk_url, apk_size_mb, sha256, is_published, notes)
values ('1.0.0', 1, current_date,
  'https://YOUR-PROJECT.supabase.co/storage/v1/object/public/releases/GosoPlay-1.0.0.apk', 60.0, '',
  false,
  '[{"type":"new","text":"First public release of Goso Play."},{"type":"new","text":"Music and video player with a five-band equalizer."}]'::jsonb)
on conflict (version) do nothing;
