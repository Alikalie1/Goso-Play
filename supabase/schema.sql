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
    and public.current_app_role() is distinct from 'super_admin'::public.app_role then
    raise exception 'Only a super admin can change account roles';
  end if;

  if new.email is distinct from old.email
    and new.email is distinct from (
      select auth_user.email
      from auth.users as auth_user
      where auth_user.id = old.id
    )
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

alter table public.profiles enable row level security;
alter table public.curated_playlists enable row level security;
alter table public.curated_playlist_items enable row level security;
alter table public.app_settings enable row level security;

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

grant usage on schema public to anon, authenticated;
grant usage on type public.app_role to authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant select on public.curated_playlists, public.curated_playlist_items, public.app_settings
to anon, authenticated;
grant insert, update, delete on public.curated_playlists, public.curated_playlist_items, public.app_settings
to authenticated;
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
