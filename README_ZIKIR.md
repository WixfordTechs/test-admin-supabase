# Zikir module: UI, Supabase and API

The Zikir UI is finished in the Flutter app (`lib/features/zikir/`). All content is hardcoded, and user progress is lost when the app restarts. This file describes what the UI does and what the backend must build: Supabase tables, an app API and an admin API.

1. [What the UI has](#1-what-the-ui-has)
2. [Who controls what](#2-who-controls-what)
3. [Supabase tables](#3-supabase-tables)
4. [App API](#4-app-api)
5. [Admin API and admin panel](#5-admin-api-and-admin-panel)
6. [Rules](#6-rules)
7. [Starter data](#7-starter-data)
8. [Checklist](#8-checklist)

## 1. What the UI has

The app's main Home screen has a **Zikir card** showing today's count against the daily goal. It opens the module, which has four tabs.

### Home tab

- Greeting with today's date, Hijri date, a daily quote, and today's dhikr progress
- "My date palm" garden, which grows as the user completes sessions
- Shortcuts: Start Dhikr, Morning Adhkar, Evening Adhkar, My Tasbeeh
- Continue Session card, when a count is unfinished
- "Recommended now": one category chosen by the time of day
- Favourite dhikr list

### Tasbeeh tab

- Tap counter with count and target, for example `12 / 33`
- Arabic text, transliteration, meaning and source
- Undo and Reset. Reset clears the current counter but keeps the daily total
- Previous and Next in a guided session ("Step 2 of 7")
- Favourite, sound and vibration buttons
- **Listen** button, which only shows "coming soon" because there is no audio yet
- Session complete sheet, with an optional reflection note

### Adhkar tab

- Five categories: After Salah, Morning, Evening, Bedtime, General
- Category page: list of dhikr and a "Begin guided session" button
- My Tasbeeh: the user creates, starts and deletes their own dhikr

### Progress tab

- Today, day streak and all-time totals
- Bar chart for the last 7 days or the last 4 weeks
- Daily goal: 33, 100, 300, 500 or 1000
- Switch to turn reflections on or off

### Date palm stages

These stay in the app. The backend stores only the number of waterings; one completed session is one watering.

| Stage | Waterings needed |
| --- | --- |
| Seedling | 0 |
| Roots | 3 |
| Young | 10 |
| Strong | 25 |
| Dates | 50 |

## 2. Who controls what

| Data | Changed by | Table |
| --- | --- | --- |
| Categories | Admin | `zikir_categories` |
| Dhikr text, target, source, audio | Admin | `zikir_items` |
| Which dhikr is in which category, and the order | Admin | `zikir_category_items` |
| Daily quotes | Admin | `zikir_quotes` |
| Daily goal, sound, vibration, reflection switch, waterings | User | `zikir_user_state` |
| Count per day | User | `zikir_daily_counts` |
| My Tasbeeh | User | `zikir_custom_items` |
| Favourites | User | `zikir_favorites` |
| Reflections (private) | User | `zikir_reflections` |

`zikir_progress_requests` is internal. It stops a retried request from being counted twice.

## 3. Supabase tables

Run this in the Supabase SQL editor. Only the backend, using the service role key, can access these tables. The app and the admin panel always go through the API.

```sql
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
```

For audio, create a public-read Supabase Storage bucket named `zikir-audio`.

## 4. App API

Build these in the existing admin backend, the one that serves `/api/mosques/...`.

- **Auth:** `Authorization: Bearer <supabase access token>`. Take the user ID from the verified token, never from the request body.
- **Success:** `{ "success": true, "data": { ... } }`. `data` is always an object.
- **Error:** `{ "success": false, "message": "..." }` with status 400, 401, 403, 404 or 500.

| Method | Path | Purpose | Login |
| --- | --- | --- | --- |
| GET | `/api/zikir/catalog` | All categories, dhikr and quotes | No |
| GET | `/api/zikir/me` | All of the user's Zikir data | Yes |
| POST | `/api/zikir/progress` | Add counts and waterings | Yes |
| PATCH | `/api/zikir/settings` | Change goal or switches | Yes |
| POST | `/api/zikir/custom` | Create a custom dhikr | Yes |
| DELETE | `/api/zikir/custom/:id` | Delete a custom dhikr | Yes |
| PUT | `/api/zikir/favorites/:id` | Add a favourite | Yes |
| DELETE | `/api/zikir/favorites/:id` | Remove a favourite | Yes |
| POST | `/api/zikir/reflections` | Save a reflection | Yes |

### GET /api/zikir/catalog

Return active rows only, sorted by `sort_order`. `items` holds each dhikr once; a category lists its dhikr by ID.

```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "morning",
        "time_label": "AFTER FAJR UNTIL SUNRISE",
        "title": "Morning Adhkar",
        "description": "Begin the day protected with these remembrances.",
        "icon_key": "morning",
        "recommend_from_hour": 4,
        "recommend_to_hour": 11,
        "item_ids": ["ayatul_kursi", "asbahna"]
      }
    ],
    "items": [
      {
        "id": "subhanallah",
        "arabic": "سُبْحَانَ اللَّهِ",
        "transliteration": "SubhanAllah",
        "meaning": "Glory be to Allah.",
        "target": 33,
        "source": "Sahih Muslim 597",
        "audio_url": null
      }
    ],
    "quotes": [
      {
        "id": "5b0c8a52-6f0e-4a43-9d59-0c1f6f1f7a10",
        "text": "Remember Me; I will remember you.",
        "source": "Al-Baqarah 2:152"
      }
    ]
  }
}
```

### GET /api/zikir/me?today=2026-12-26

`today` is the user's local date. A new user has no rows yet, so return the default values, not a 404.

```json
{
  "success": true,
  "data": {
    "settings": {
      "daily_goal": 33,
      "sound_enabled": true,
      "vibration_enabled": true,
      "reflection_enabled": true
    },
    "waterings": 4,
    "all_time_count": 1520,
    "streak": 6,
    "daily_counts": [{ "day": "2026-12-26", "count": 66 }],
    "custom_items": [
      {
        "id": "0d3f0f0e-7c0b-4f0b-8a52-2a3b1c9d4e5f",
        "arabic": "",
        "transliteration": "Ya Rahman",
        "meaning": "",
        "target": 100,
        "source": ""
      }
    ],
    "favorite_ids": ["subhanallah", "0d3f0f0e-7c0b-4f0b-8a52-2a3b1c9d4e5f"]
  }
}
```

- `daily_counts`: the 28 days ending on `today`; days with no count can be left out
- `all_time_count`: the sum of every day
- `streak`: consecutive days with a count above 0. If today is still 0, start from yesterday
- `custom_items`: newest first

### POST /api/zikir/progress

The app collects taps and sends them together, not one request per tap. Call the SQL function `zikir_apply_progress` here.

```json
{
  "request_id": "7e0a1f64-3c57-4c0e-9b7d-1f2a3b4c5d6e",
  "day": "2026-12-26",
  "count_delta": 33,
  "waterings_delta": 1
}
```

- The app creates a new `request_id` for each batch and reuses it when retrying that batch
- Deltas can be negative, because the user can undo
- Return the new values: `{ "day": "2026-12-26", "count": 99, "waterings": 5 }` inside `data`

### PATCH /api/zikir/settings

Send only the fields that changed. Create the row if it does not exist. Return the full `settings` object.

```json
{ "daily_goal": 100, "sound_enabled": false }
```

### POST /api/zikir/custom

Only `transliteration` is required. Return the created row, including its `id`, as `data.item`.

```json
{
  "arabic": "",
  "transliteration": "Ya Rahman",
  "meaning": "",
  "target": 100,
  "source": ""
}
```

### PUT and DELETE /api/zikir/favorites/:id

`:id` is a built-in ID (`subhanallah`) or a custom dhikr UUID. If it is a UUID, check that the custom dhikr belongs to this user, then save it in `custom_item_id`; otherwise save it in `item_id`. Repeating the same call must still succeed.

### POST /api/zikir/reflections

```json
{ "text": "Felt calm after Fajr." }
```

## 5. Admin API and admin panel

Every route needs a logged-in admin. Check admin access on the server with the same check the admin panel already uses.

| Method | Path | Purpose |
| --- | --- | --- |
| GET, POST | `/api/admin/zikir/categories` | List all, create |
| PATCH, DELETE | `/api/admin/zikir/categories/:id` | Edit, delete |
| PUT | `/api/admin/zikir/categories/:id/items` | Set the dhikr in a category, in order |
| GET, POST | `/api/admin/zikir/items` | List all, create |
| PATCH, DELETE | `/api/admin/zikir/items/:id` | Edit, delete |
| POST | `/api/admin/zikir/items/:id/audio` | Upload audio, save `audio_url` |
| GET, POST | `/api/admin/zikir/quotes` | List all, create |
| PATCH, DELETE | `/api/admin/zikir/quotes/:id` | Edit, delete |

Lists include inactive rows. Set `updated_at` on every edit. To set a category's dhikr, send the full ordered list and replace the old one in a single transaction:

```json
{ "item_ids": ["astaghfirullah", "antas_salam", "subhanallah"] }
```

### Admin panel pages

| Page | Fields and actions |
| --- | --- |
| Categories | Title, time label, description, icon, recommended hours, active switch, drag to reorder |
| Category detail | Add or remove dhikr, drag to reorder |
| Dhikr | Arabic (right to left), transliteration, meaning, target, source, audio, active switch, search |
| Quotes | Text, source, active switch, reorder |

`icon_key` must be one of these, because the icons are inside the app: `after_salah`, `morning`, `evening`, `bedtime`, `general`. The app will use `general` for any other value.

## 6. Rules

- **IDs:** category and dhikr IDs are lowercase slugs (`a-z`, `0-9`, `_`). Never change one after creating it, because favourites depend on it.
- **Hide, don't delete:** use `is_active = false` for normal removal. Deleting a dhikr also deletes users' favourites of it.
- **Keep the IDs `morning` and `evening`:** the Home tab shortcuts open these two categories.
- **Target:** 1 to 10000.
- **Source:** required for admin dhikr, optional for custom dhikr.
- **Day:** use the date sent by the app, not the server date. Reject a date more than one day ahead of UTC.
- **Recommended hours:** the "to" hour is not included. `21` to `4` passes midnight. If no category matches, the app shows `after_salah`, so keep that ID too.
- **Privacy:** never show reflections in the admin panel.
- **Ownership:** the service role bypasses row level security, so every user query must filter by the `user_id` from the token.
- **Unfinished sessions:** these stay on the phone. No API is needed.

## 7. Starter data

This is the content in the app today: 5 categories, 24 dhikr, 33 category links and 4 quotes. Run it once, after the tables are created.

```sql
insert into public.zikir_categories
  (id, time_label, title, description, icon_key, recommend_from_hour, recommend_to_hour, sort_order)
values
('after_salah', 'POST-PRAYER REMEMBRANCE', 'After Salah', 'The guided sequence the Prophet ﷺ taught after each obligatory prayer.', 'after_salah', null, null, 1),
('morning', 'AFTER FAJR UNTIL SUNRISE', 'Morning Adhkar', 'Begin the day protected with these remembrances.', 'morning', 4, 11, 2),
('evening', 'AFTER ASR UNTIL MAGHRIB', 'Evening Adhkar', 'Close the day in peace and protection.', 'evening', 15, 19, 3),
('bedtime', 'BEFORE SLEEP', 'Bedtime', 'Prophetic remembrances to recite as you lie down to rest.', 'bedtime', 21, 4, 4),
('general', 'ANY TIME OF DAY', 'General Dhikr', 'Beloved words of remembrance for every moment.', 'general', null, null, 5);

insert into public.zikir_items
  (id, arabic, transliteration, meaning, target, source)
values
('subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 33, 'Sahih Muslim 597'),
('alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is due to Allah.', 33, 'Sahih Muslim 597'),
('allahu_akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the Greatest.', 34, 'Sahih Muslim 597 (34 times per narration of Ka''b ibn ''Ujrah, Muslim 596)'),
('astaghfirullah', 'أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'I seek the forgiveness of Allah.', 3, 'Sahih Muslim 591'),
('ayatul_kursi', 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ', 'Ayatul Kursi', 'Allah — there is no deity except Him, the Ever-Living, the Sustainer of existence. Neither drowsiness overtakes Him nor sleep… He is the Most High, the Most Great.', 1, 'Al-Baqarah 2:255; an-Nasa''i, al-Kubra 9928'),
('sayyidul_istighfar', 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', 'Sayyidul Istighfar', 'O Allah, You are my Lord, there is no deity except You. You created me and I am Your servant… so forgive me, for none forgives sins except You.', 1, 'Sahih al-Bukhari 6306'),
('bismillahilladhi', 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ، وَهُوَ السَّمِيعُ الْعَلِيمُ', 'Bismillahilladhi la yadurru…', 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.', 3, 'Sunan Abi Dawud 5088; Jami'' at-Tirmidhi 3388'),
('subhanallahi_wa_bihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory be to Allah and praise be to Him.', 100, 'Sahih Muslim 2692'),
('antas_salam', 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', 'Allahumma antas-salam…', 'O Allah, You are Peace and from You is peace. Blessed are You, O Possessor of majesty and honour.', 1, 'Sahih Muslim 591'),
('tahlil_complete', 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', 'La ilaha illallahu wahdahu la sharika lah…', 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and His is the praise, and He is over all things competent.', 1, 'Sahih Muslim 597'),
('asbahna', 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 'Asbahna wa asbahal-mulku lillah…', 'We have entered the morning and the dominion belongs to Allah. Praise is for Allah; none has the right to be worshipped but Allah alone.', 1, 'Sahih Muslim 2723'),
('allahumma_bika_asbahna', 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', 'Allahumma bika asbahna…', 'O Allah, by You we enter the morning and by You we enter the evening, by You we live and by You we die, and to You is the resurrection.', 1, 'Jami'' at-Tirmidhi 3391'),
('raditu_billahi', 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', 'Raditu billahi rabba…', 'I am pleased with Allah as my Lord, with Islam as my religion and with Muhammad ﷺ as my Prophet.', 3, 'Sunan Abi Dawud 5072'),
('amsayna', 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', 'Amsayna wa amsal-mulku lillah…', 'We have entered the evening and the dominion belongs to Allah. Praise is for Allah; none has the right to be worshipped but Allah alone.', 1, 'Sahih Muslim 2723'),
('allahumma_bika_amsayna', 'اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ', 'Allahumma bika amsayna…', 'O Allah, by You we enter the evening and by You we enter the morning, by You we live and by You we die, and to You is the final return.', 1, 'Jami'' at-Tirmidhi 3391'),
('audhu_bikalimatillah', 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', 'A''udhu bikalimatillahit-tammati…', 'I seek refuge in the perfect words of Allah from the evil of what He has created.', 3, 'Sahih Muslim 2709'),
('bismika_amutu', 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', 'Bismika Allahumma amutu wa ahya', 'In Your name, O Allah, I die and I live.', 1, 'Sahih al-Bukhari 6324'),
('bedtime_subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 33, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('bedtime_alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is due to Allah.', 33, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('bedtime_allahu_akbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the Greatest.', 34, 'Sahih al-Bukhari 5362; Sahih Muslim 2727'),
('subhanallahi_wa_bihamdihi_adheem', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', 'SubhanAllahi wa bihamdihi, SubhanAllahil-''Adheem', 'Glory be to Allah and praise be to Him; glory be to Allah, the Most Great.', 33, 'Sahih al-Bukhari 6406; Sahih Muslim 2694'),
('la_ilaha_illallah', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illallah', 'There is no deity worthy of worship except Allah.', 100, 'Jami'' at-Tirmidhi 3383 (hasan)'),
('la_hawla', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la quwwata illa billah', 'There is no might nor power except with Allah.', 33, 'Sahih al-Bukhari 6384; Sahih Muslim 2704'),
('salawat', 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ', 'Allahumma salli ''ala Muhammad wa ''ala ali Muhammad', 'O Allah, send blessings upon Muhammad and the family of Muhammad.', 10, 'Sahih al-Bukhari 3370; Sahih Muslim 408');

insert into public.zikir_category_items (category_id, item_id, sort_order)
values
('after_salah', 'astaghfirullah', 1),
('after_salah', 'antas_salam', 2),
('after_salah', 'subhanallah', 3),
('after_salah', 'alhamdulillah', 4),
('after_salah', 'allahu_akbar', 5),
('after_salah', 'tahlil_complete', 6),
('after_salah', 'ayatul_kursi', 7),
('morning', 'ayatul_kursi', 1),
('morning', 'asbahna', 2),
('morning', 'allahumma_bika_asbahna', 3),
('morning', 'sayyidul_istighfar', 4),
('morning', 'bismillahilladhi', 5),
('morning', 'raditu_billahi', 6),
('morning', 'subhanallahi_wa_bihamdihi', 7),
('evening', 'ayatul_kursi', 1),
('evening', 'amsayna', 2),
('evening', 'allahumma_bika_amsayna', 3),
('evening', 'sayyidul_istighfar', 4),
('evening', 'bismillahilladhi', 5),
('evening', 'audhu_bikalimatillah', 6),
('evening', 'subhanallahi_wa_bihamdihi', 7),
('bedtime', 'bismika_amutu', 1),
('bedtime', 'bedtime_subhanallah', 2),
('bedtime', 'bedtime_alhamdulillah', 3),
('bedtime', 'bedtime_allahu_akbar', 4),
('general', 'subhanallahi_wa_bihamdihi_adheem', 1),
('general', 'la_ilaha_illallah', 2),
('general', 'la_hawla', 3),
('general', 'salawat', 4),
('general', 'astaghfirullah', 5),
('general', 'subhanallah', 6),
('general', 'alhamdulillah', 7),
('general', 'allahu_akbar', 8);

insert into public.zikir_quotes (text, source, sort_order)
values
('Keep your tongue moist with the remembrance of Allah.', 'Tirmidhi 3375', 1),
('Verily, in the remembrance of Allah do hearts find rest.', 'Ar-Ra''d 13:28', 2),
('Remember Me; I will remember you.', 'Al-Baqarah 2:152', 3),
('Two words light on the tongue, heavy on the scale: SubhanAllahi wa bihamdihi, SubhanAllahil-''Adheem.', 'Bukhari 6406', 4);
```

## 8. Checklist

**Backend**

- [ ] Run the table SQL, then the starter data
- [ ] Create the `zikir-audio` bucket
- [ ] Build the app API
- [ ] Build the admin API and pages
- [ ] Test: the same `request_id` sent twice counts once
- [ ] Test: one user cannot read or delete another user's data
- [ ] Test: a non-admin gets 403 on every admin route

**App, after the API is ready**

- [ ] Load content from `/catalog` and keep a copy on the phone for offline use
- [ ] Load user data from `/me`
- [ ] Send progress, settings, favourites, custom dhikr and reflections
- [ ] Play `audio_url` from the Listen button

**To decide**

- [ ] Can users who are not logged in use Zikir? Suggested: yes, with progress kept only on the phone
