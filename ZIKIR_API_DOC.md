# Zikir API Reference

**Base URL:** `https://test-admin-supabase-kappa.vercel.app`

---

## Conventions

**Headers**

```
Content-Type: application/json
Authorization: Bearer <supabase_access_token>   // only on routes marked "Login: Yes"
```

**Success response**

```json
{ "success": true, "data": { ... } }
```

`data` is always an object.

**Error response**

```json
{ "success": false, "message": "human readable reason" }
```

| Status | Meaning |
|---|---|
| 400 | Invalid body, bad parameter, or a rule was broken (see `message`) |
| 401 | Missing or invalid token |
| 403 | Logged in but not allowed (admin routes) |
| 404 | Item not found, or it belongs to another user |
| 500 | Server error. Retry later |

**Dates:** `YYYY-MM-DD`. Always send the user's **local** date for `day` and `today`. Do not use the server date.

**IDs:** Built-in category and dhikr IDs are lowercase slugs (e.g. `subhanallah`, `morning`). Custom dhikr IDs are UUIDs.

---

## Endpoint summary

| Method | Path | Login | Purpose |
|---|---|---|---|
| GET | `/api/zikir/catalog` | No | All categories, dhikr, quotes |
| GET | `/api/zikir/me?today=YYYY-MM-DD` | Yes | User's settings, counts, streak, custom dhikr, favourites |
| POST | `/api/zikir/progress` | Yes | Add counts and waterings |
| PATCH | `/api/zikir/settings` | Yes | Change goal or switches |
| POST | `/api/zikir/custom` | Yes | Create a custom dhikr |
| DELETE | `/api/zikir/custom/:id` | Yes | Delete a custom dhikr |
| PUT | `/api/zikir/favorites/:id` | Yes | Add a favourite |
| DELETE | `/api/zikir/favorites/:id` | Yes | Remove a favourite |
| POST | `/api/zikir/reflections` | Yes | Save a private reflection |

---

## 1. GET /api/zikir/catalog

Public. Call it on app start and keep a copy on the phone for offline use.

Only active rows are returned. Categories are sorted by `sort_order`. Each dhikr appears once in `items`. A category lists its dhikr by ID in `item_ids`, in display order.

**Response**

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

**Notes**

- `icon_key` is one of `after_salah`, `morning`, `evening`, `bedtime`, `general`. Use `general` for any unknown value.
- `recommend_from_hour` / `recommend_to_hour` may both be `null`. The "to" hour is **exclusive**, and a range can cross midnight (`21` to `4`).
- If no category matches the current time, show `after_salah`.
- `audio_url` is `null` when no audio exists. Play it from the Listen button only when it is set.

---

## 2. GET /api/zikir/me

Login: Yes.

Query: `today=YYYY-MM-DD` (user's local date). Optional. Defaults to the server's UTC date if omitted, so always send it.

A new user has no data yet. The response still returns defaults, not 404.

**Response**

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

**Notes**

- `daily_counts`: the 28 days ending on `today`. Days with no count may be missing.
- `all_time_count`: total of every day.
- `streak`: consecutive days with count above 0. If today is still 0, the streak starts from yesterday.
- `custom_items`: newest first.
- `favorite_ids`: contains both built-in IDs and custom UUIDs. Check membership with a single set.

---

## 3. POST /api/zikir/progress

Login: Yes.

Send taps in batches, not one request per tap.

**Body**

```json
{
  "request_id": "7e0a1f64-3c57-4c0e-9b7d-1f2a3b4c5d6e",
  "day": "2026-12-26",
  "count_delta": 33,
  "waterings_delta": 1
}
```

| Field | Type | Rules |
|---|---|---|
| `request_id` | UUID | Required. New UUID per batch. **Reuse the same ID when retrying that batch.** |
| `day` | string | Required. `YYYY-MM-DD`, not more than 1 day ahead of UTC |
| `count_delta` | int | Required. -10000 to 10000. Negative values are allowed (undo) |
| `waterings_delta` | int | Required. -1000 to 1000. One completed session = 1 watering |

**Response**

```json
{ "success": true, "data": { "day": "2026-12-26", "count": 99, "waterings": 5 } }
```

`count` is the new total for that day. `waterings` is the new total for the user.

**Important**

- Retrying with the same `request_id` does **not** count twice. It is safe to retry after a network error.
- Only generate a new `request_id` after the previous batch succeeded.

---

## 4. PATCH /api/zikir/settings

Login: Yes.

Send only the fields that changed. Creates the row if it does not exist.

**Body**

```json
{ "daily_goal": 100, "sound_enabled": false }
```

| Field | Type | Rules |
|---|---|---|
| `daily_goal` | int | 1 to 10000 |
| `sound_enabled` | bool | |
| `vibration_enabled` | bool | |
| `reflection_enabled` | bool | |

**Response**

```json
{
  "success": true,
  "data": {
    "settings": {
      "daily_goal": 100,
      "sound_enabled": false,
      "vibration_enabled": true,
      "reflection_enabled": true
    }
  }
}
```

Allowed `daily_goal` values in the app: 33, 100, 300, 500, 1000. The API accepts any value from 1 to 10000.

---

## 5. POST /api/zikir/custom

Login: Yes.

Creates a personal dhikr. Only `transliteration` is required.

**Body**

```json
{
  "arabic": "",
  "transliteration": "Ya Rahman",
  "meaning": "",
  "target": 100,
  "source": ""
}
```

| Field | Type | Required | Rules |
|---|---|---|---|
| `transliteration` | string | Yes | Not empty, max 200 |
| `arabic` | string | No | Max 1000. Default `""` |
| `meaning` | string | No | Max 1000. Default `""` |
| `target` | int | No | 1 to 10000. Default 33 |
| `source` | string | No | Max 300. Default `""` |

**Response (201)**

```json
{
  "success": true,
  "data": {
    "item": {
      "id": "0d3f0f0e-7c0b-4f0b-8a52-2a3b1c9d4e5f",
      "arabic": "",
      "transliteration": "Ya Rahman",
      "meaning": "",
      "target": 100,
      "source": ""
    }
  }
}
```

---

## 6. DELETE /api/zikir/custom/:id

Login: Yes.

Deletes one of the user's own custom dhikr. Also removes it from favourites.

**Response**

```json
{ "success": true, "data": { "deleted_id": "0d3f0f0e-7c0b-4f0b-8a52-2a3b1c9d4e5f" } }
```

**Errors:** 404 if the ID does not exist or belongs to another user.

---

## 7. PUT /api/zikir/favorites/:id

Login: Yes.

Adds a favourite. `:id` is a built-in dhikr ID (e.g. `subhanallah`) or a custom dhikr UUID.

Calling it again for an existing favourite still returns success.

**Response**

```json
{ "success": true, "data": { "id": "subhanallah", "is_favorite": true } }
```

**Errors:** 404 if the built-in dhikr does not exist or is inactive, or if the custom dhikr does not belong to the user.

---

## 8. DELETE /api/zikir/favorites/:id

Login: Yes.

Removes a favourite. Calling it again still returns success.

**Response**

```json
{ "success": true, "data": { "id": "subhanallah", "is_favorite": false } }
```

---

## 9. POST /api/zikir/reflections

Login: Yes.

Saves a private reflection. Only the user can see it. Admins cannot.

Only send this when the user's `reflection_enabled` setting is `true`.

**Body**

```json
{ "text": "Felt calm after Fajr." }
```

| Field | Type | Rules |
|---|---|---|
| `text` | string | Required. Not empty after trimming. Max 2000 |

**Response (201)**

```json
{
  "success": true,
  "data": {
    "reflection": { "id": "3f2a1b4c-...", "created_at": "2026-12-26T05:12:00.000Z" }
  }
}
```

---

## Unfinished sessions

Unfinished counts are kept only on the phone. No API call is needed for them. Send them with `/progress` when the session is complete or when the user saves.

---

## Suggested app flow

1. App start: `GET /catalog`, save it locally.
2. After login: `GET /me?today=<local date>`.
3. Each batch of taps: `POST /progress` with a new `request_id`. Retry with the same `request_id` on failure.
4. Settings switch: `PATCH /settings`.
5. Favourite toggle: `PUT` or `DELETE /favorites/:id`.

---

## Quick Flutter example

```dart
final res = await http.post(
  Uri.parse('$baseUrl/api/zikir/progress'),
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $accessToken',
  },
  body: jsonEncode({
    'request_id': requestId, // keep this same on retry
    'day': localDay,         // 'YYYY-MM-DD' in the user's local time
    'count_delta': 33,
    'waterings_delta': 1,
  }),
);

final body = jsonDecode(res.body);
if (body['success'] == true) {
  final data = body['data'];
} else {
  final message = body['message'];
}
```

---

## Not in this document

Admin routes (`/api/admin/zikir/...`) are for the admin panel only. The app does not call them.
