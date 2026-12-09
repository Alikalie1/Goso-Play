do $$
begin
  create type public.app_role as enum ('user', 'admin', 'super_admin');
exception
  when duplicate_object then null;
end
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  gender text check (gender in ('male', 'female', 'other', 'prefer_not_to_say')),
  role public.app_role not null default 'user',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.curated_playlists (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text not null default '',
  cover_url text,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.curated_playlist_items (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.curated_playlists (id) on delete cascade,
  track_key text not null check (length(trim(track_key)) > 0),
  title text not null check (length(trim(title)) > 0),
  duration_ms bigint not null default 0 check (duration_ms >= 0),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  unique (playlist_id, track_key),
  unique (playlist_id, position)
);

create table if not exists public.app_settings (
  key text primary key check (key ~ '^[a-z][a-z0-9_.-]*$'),
  value jsonb not null,
  description text not null default '',
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  track_key text not null check (length(trim(track_key)) > 0),
  title text not null check (length(trim(title)) > 0),
  artist text,
  duration_ms bigint not null default 0 check (duration_ms >= 0),
  media_type text not null default 'audio' check (media_type in ('audio', 'video')),
  created_at timestamptz not null default now(),
  unique (owner_id, track_key)
);

create table if not exists public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table if not exists public.playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.playlist_items (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references public.playlists (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now(),
  unique (playlist_id, track_id)
);

create table if not exists public.play_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  track_id uuid not null references public.tracks (id) on delete cascade,
  listened_ms bigint not null default 0 check (listened_ms >= 0),
  played_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  volume real not null default 1 check (volume between 0 and 1),
  shuffle boolean not null default false,
  repeat_mode text not null default 'off' check (repeat_mode in ('off', 'all', 'one')),
  active_eq_preset text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_settings
  add column if not exists volume real not null default 1 check (volume between 0 and 1),
  add column if not exists active_eq_preset text;

create table if not exists public.eq_presets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  bands real[] not null default '{}',
  bass_boost real not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists tracks_owner_id_idx on public.tracks (owner_id);
create index if not exists favorites_track_id_idx on public.favorites (track_id);
create index if not exists playlists_user_id_updated_at_idx on public.playlists (user_id, updated_at desc);
create index if not exists playlist_items_playlist_position_idx on public.playlist_items (playlist_id, position);
create index if not exists play_history_user_played_at_idx on public.play_history (user_id, played_at desc);
create index if not exists eq_presets_user_created_at_idx on public.eq_presets (user_id, created_at);

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles as p
  where p.id = (select auth.uid())
  limit 1
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    public.current_app_role() in ('admin'::public.app_role, 'super_admin'::public.app_role),
    false
  )
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end
$$;

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'Profile IDs cannot be changed';
  end if;

  if new.role is distinct from old.role
    and (select auth.uid()) is not null
    and public.current_app_role() is distinct from 'super_admin'::public.app_role then
    raise exception 'Only a super admin can change account roles';
  end if;

  if new.email is distinct from old.email
    and new.email is distinct from (
      select auth_user.email
      from auth.users as auth_user
      where auth_user.id = old.id
    )
    and (select auth.uid()) is not null
    and public.current_app_role() is distinct from 'super_admin'::public.app_role then
    raise exception 'Email addresses must be changed through Supabase Auth';
  end if;

  return new;
end
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  submitted_gender text;
  submitted_name text;
begin
  submitted_gender := new.raw_user_meta_data ->> 'gender';
  submitted_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');

  insert into public.profiles (id, email, full_name, gender)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(submitted_name, nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 'Goso Play user'),
    case
      when submitted_gender in ('male', 'female', 'other', 'prefer_not_to_say') then submitted_gender
      else null
    end
  )
  on conflict (id) do update
  set email = excluded.email,
      updated_at = now();

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
before update on public.profiles
for each row execute function public.guard_profile_update();

drop trigger if exists curated_playlists_set_updated_at on public.curated_playlists;
create trigger curated_playlists_set_updated_at
before update on public.curated_playlists
for each row execute function public.set_updated_at();

drop trigger if exists app_settings_set_updated_at on public.app_settings;
create trigger app_settings_set_updated_at
before update on public.app_settings
for each row execute function public.set_updated_at();

drop trigger if exists playlists_set_updated_at on public.playlists;
create trigger playlists_set_updated_at
before update on public.playlists
for each row execute function public.set_updated_at();

drop trigger if exists user_settings_set_updated_at on public.user_settings;
create trigger user_settings_set_updated_at
before update on public.user_settings
for each row execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of email, raw_user_meta_data on auth.users
for each row execute function public.handle_new_user();

insert into public.profiles (id, email, full_name, gender)
select
  auth_user.id,
  coalesce(auth_user.email, ''),
  coalesce(
    nullif(trim(auth_user.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(auth_user.email, ''), '@', 1), ''),
    'Goso Play user'
  ),
  case
    when auth_user.raw_user_meta_data ->> 'gender'
      in ('male', 'female', 'other', 'prefer_not_to_say')
      then auth_user.raw_user_meta_data ->> 'gender'
    else null
  end
from auth.users as auth_user
on conflict (id) do nothing;

insert into public.user_settings (user_id)
select auth_user.id
from auth.users as auth_user
on conflict (user_id) do nothing;

alter table public.profiles enable row level security;
alter table public.curated_playlists enable row level security;
alter table public.curated_playlist_items enable row level security;
alter table public.app_settings enable row level security;
alter table public.tracks enable row level security;
alter table public.favorites enable row level security;
alter table public.playlists enable row level security;
alter table public.playlist_items enable row level security;
alter table public.play_history enable row level security;
alter table public.user_settings enable row level security;
alter table public.eq_presets enable row level security;

drop policy if exists profiles_select_own_or_super_admin on public.profiles;
create policy profiles_select_own_or_super_admin
on public.profiles for select to authenticated
using (id = (select auth.uid()) or public.current_app_role() = 'super_admin'::public.app_role);

drop policy if exists profiles_update_own_or_super_admin on public.profiles;
create policy profiles_update_own_or_super_admin
on public.profiles for update to authenticated
using (id = (select auth.uid()) or public.current_app_role() = 'super_admin'::public.app_role)
with check (id = (select auth.uid()) or public.current_app_role() = 'super_admin'::public.app_role);

drop policy if exists curated_playlists_read_published on public.curated_playlists;
create policy curated_playlists_read_published
on public.curated_playlists for select to anon, authenticated
using (is_published or public.is_admin());

drop policy if exists curated_playlists_admin_insert on public.curated_playlists;
create policy curated_playlists_admin_insert
on public.curated_playlists for insert to authenticated
with check (public.is_admin());

drop policy if exists curated_playlists_admin_update on public.curated_playlists;
create policy curated_playlists_admin_update
on public.curated_playlists for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists curated_playlists_admin_delete on public.curated_playlists;
create policy curated_playlists_admin_delete
on public.curated_playlists for delete to authenticated
using (public.is_admin());

drop policy if exists playlist_items_read_published on public.curated_playlist_items;
create policy playlist_items_read_published
on public.curated_playlist_items for select to anon, authenticated
using (
  public.is_admin()
  or exists (
    select 1
    from public.curated_playlists as playlist
    where playlist.id = playlist_id and playlist.is_published
  )
);

drop policy if exists playlist_items_admin_insert on public.curated_playlist_items;
create policy playlist_items_admin_insert
on public.curated_playlist_items for insert to authenticated
with check (public.is_admin());

drop policy if exists playlist_items_admin_update on public.curated_playlist_items;
create policy playlist_items_admin_update
on public.curated_playlist_items for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists playlist_items_admin_delete on public.curated_playlist_items;
create policy playlist_items_admin_delete
on public.curated_playlist_items for delete to authenticated
using (public.is_admin());

drop policy if exists app_settings_read_public on public.app_settings;
create policy app_settings_read_public
on public.app_settings for select to anon, authenticated
using (true);

drop policy if exists app_settings_admin_insert on public.app_settings;
create policy app_settings_admin_insert
on public.app_settings for insert to authenticated
with check (public.is_admin());

drop policy if exists app_settings_admin_update on public.app_settings;
create policy app_settings_admin_update
on public.app_settings for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists app_settings_admin_delete on public.app_settings;
create policy app_settings_admin_delete
on public.app_settings for delete to authenticated
using (public.is_admin());

drop policy if exists tracks_owner_all on public.tracks;
create policy tracks_owner_all
on public.tracks for all to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists tracks_owner_restrictive on public.tracks;
create policy tracks_owner_restrictive
on public.tracks as restrictive for all to public
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

drop policy if exists favorites_owner_all on public.favorites;
create policy favorites_owner_all
on public.favorites for all to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists favorites_owner_restrictive on public.favorites;
create policy favorites_owner_restrictive
on public.favorites as restrictive for all to public
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
)
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists playlists_owner_all on public.playlists;
create policy playlists_owner_all
on public.playlists for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists playlists_owner_restrictive on public.playlists;
create policy playlists_owner_restrictive
on public.playlists as restrictive for all to public
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists playlist_items_owner_all on public.playlist_items;
create policy playlist_items_owner_all
on public.playlist_items for all to authenticated
using (
  exists (
    select 1 from public.playlists as playlist
    where playlist.id = playlist_id and playlist.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.playlists as playlist
    where playlist.id = playlist_id and playlist.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists playlist_items_owner_restrictive on public.playlist_items;
create policy playlist_items_owner_restrictive
on public.playlist_items as restrictive for all to public
using (
  exists (
    select 1 from public.playlists as playlist
    where playlist.id = playlist_id and playlist.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.playlists as playlist
    where playlist.id = playlist_id and playlist.user_id = (select auth.uid())
  )
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists play_history_owner_all on public.play_history;
create policy play_history_owner_all
on public.play_history for all to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists play_history_owner_restrictive on public.play_history;
create policy play_history_owner_restrictive
on public.play_history as restrictive for all to public
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.tracks as track
    where track.id = track_id and track.owner_id = (select auth.uid())
  )
);

drop policy if exists user_settings_owner_all on public.user_settings;
create policy user_settings_owner_all
on public.user_settings for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists user_settings_owner_restrictive on public.user_settings;
create policy user_settings_owner_restrictive
on public.user_settings as restrictive for all to public
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists eq_presets_owner_all on public.eq_presets;
create policy eq_presets_owner_all
on public.eq_presets for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists eq_presets_owner_restrictive on public.eq_presets;
create policy eq_presets_owner_restrictive
on public.eq_presets as restrictive for all to public
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

grant usage on schema public to anon, authenticated;
grant usage on type public.app_role to authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant select on public.curated_playlists, public.curated_playlist_items, public.app_settings
to anon, authenticated;
grant insert, update, delete on public.curated_playlists, public.curated_playlist_items, public.app_settings
to authenticated;
grant select, insert, update, delete on public.tracks, public.favorites, public.playlists,
  public.playlist_items, public.play_history, public.user_settings, public.eq_presets to authenticated;
revoke all on function public.current_app_role() from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.guard_profile_update() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;

insert into public.app_settings (key, value, description)
values
  ('auth_tagline', to_jsonb('Your music. Your moments.'::text), 'Tagline shown on authentication screens'),
  ('home_announcement', to_jsonb(''::text), 'Optional announcement shown above the device library')
on conflict (key) do nothing;

-- After applying this schema, copy the following statement into SQL Editor,
-- replace the email, and run it to bootstrap the first super admin:
-- update public.profiles
-- set role = 'super_admin'
-- where email = 'your-admin-email@example.com'
-- returning id, email, role;
