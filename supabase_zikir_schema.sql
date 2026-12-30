-- ========== Admin content ==========
create table public.zikir_categories (
  id text primary key,                    -- slug, e.g. 'after_salah'
  time_label text not null,               -- 'AFTER FAJR UNTIL SUNRISE'
  title text not null,
  description text not null default '',
  icon_key text not null default 'general',
  recommend_from_hour smallint check (recommend_from_hour between 0 and 23),
  recommend_to_hour smallint check (recommend_to_hour between 0 and 23), -- exclusive
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((recommend_from_hour is null) = (recommend_to_hour is null))
);

create table public.zikir_items (
  id text primary key,                    -- slug, e.g. 'subhanallah'
  arabic text not null,
  transliteration text not null,
  meaning text not null,
  target int not null check (target between 1 and 10000),
  source text not null,                   -- 'Sahih Muslim 597'
  audio_url text,                         -- null = no audio yet
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One dhikr can be in several categories (Ayatul Kursi is in three)
create table public.zikir_category_items (
  category_id text not null references public.zikir_categories(id) on delete cascade,
  item_id text not null references public.zikir_items(id) on delete cascade,
  sort_order int not null default 0,
  primary key (category_id, item_id)
);
create index on public.zikir_category_items (item_id);

create table public.zikir_quotes (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  source text not null,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ========== User data ==========
create table public.zikir_user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  daily_goal int not null default 33 check (daily_goal between 1 and 10000),
  sound_enabled boolean not null default true,
  vibration_enabled boolean not null default true,
  reflection_enabled boolean not null default true,
  waterings int not null default 0 check (waterings >= 0),
  updated_at timestamptz not null default now()
);

create table public.zikir_daily_counts (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                      -- the user's local date
  count int not null default 0 check (count >= 0),
  primary key (user_id, day)
);

-- Remembers processed requests so a retry never counts twice
create table public.zikir_progress_requests (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

create table public.zikir_custom_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  arabic text not null default '',
  transliteration text not null check (length(trim(transliteration)) > 0),
  meaning text not null default '',
  target int not null default 33 check (target between 1 and 10000),
  source text not null default '',
  created_at timestamptz not null default now()
);
create index on public.zikir_custom_items (user_id, created_at desc);

-- A favourite points to a built-in dhikr OR a custom one
create table public.zikir_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text references public.zikir_items(id) on delete cascade,
  custom_item_id uuid references public.zikir_custom_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (num_nonnulls(item_id, custom_item_id) = 1),
  unique (user_id, item_id),
  unique (user_id, custom_item_id)
);

create table public.zikir_reflections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  text text not null check (length(trim(text)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.zikir_reflections (user_id, created_at desc);

-- ========== Save progress (atomic, safe to retry) ==========
create or replace function public.zikir_apply_progress(
  p_user_id uuid, p_request_id uuid, p_day date,
  p_count_delta int, p_waterings_delta int
) returns void language plpgsql set search_path = '' as $$
begin
  insert into public.zikir_progress_requests (user_id, request_id)
  values (p_user_id, p_request_id) on conflict do nothing;
  if not found then return; end if;       -- already processed

  insert into public.zikir_daily_counts as d (user_id, day, count)
  values (p_user_id, p_day, greatest(p_count_delta, 0))
  on conflict (user_id, day)
  do update set count = greatest(d.count + p_count_delta, 0);

  insert into public.zikir_user_state as s (user_id, waterings)
  values (p_user_id, greatest(p_waterings_delta, 0))
  on conflict (user_id)
  do update set waterings = greatest(s.waterings + p_waterings_delta, 0),
                updated_at = now();
end $$;

-- ========== Security: only the backend (service role) has access ==========
do $$
declare t text;
begin
  foreach t in array array[
    'zikir_categories','zikir_items','zikir_category_items','zikir_quotes',
    'zikir_user_state','zikir_daily_counts','zikir_progress_requests',
    'zikir_custom_items','zikir_favorites','zikir_reflections'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

revoke execute on function public.zikir_apply_progress(uuid, uuid, date, int, int)
  from public, anon, authenticated;
grant execute on function public.zikir_apply_progress(uuid, uuid, date, int, int)
  to service_role;
