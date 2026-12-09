alter table public.user_settings
  add column if not exists volume real not null default 1 check (volume between 0 and 1);
