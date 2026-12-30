# Task: Prayer Widget (Sun Arc) — Implementation Guide

Client wants the "Sun Arc" prayer widget concept built: a horizon-arc showing progress from the current prayer toward the next, with a mosque's name/distance/Iqamah time underneath. Target surfaces: iOS Lock Screen + Home Screen widget, Android Home Screen widget, Android Lock Screen widget (Samsung One UI only).

## 1. What this actually is

This is an **OS-native widget** (iOS WidgetKit, Android App Widget/Glance) — it does **not** render from the Next.js backend or any web view. It's built with platform code (Swift for iOS, Kotlin for Android) that the Flutter app hosts and feeds data to.

**Current state:** the Flutter app (`islamic_app-main/`) has **no widget infrastructure yet** — no `home_widget` package, no WidgetKit extension, no AppWidgetProvider, no WorkManager setup. This is a new feature end-to-end, not a tweak to something existing.

## 2. Surfaces to build (from the screenshots)

| Surface | Platform | Notes |
|---|---|---|
| Home Screen widget — normal | iOS | Full arc, green, "Xh Xm to [next prayer]" |
| Home Screen widget — warning (≤30 min) | iOS | Same layout, red color scheme, "⚠️ Prayer soon" badge |
| Lock Screen complication | iOS | Compressed circular version of the arc — WidgetKit `accessoryCircular`/`accessoryRectangular` families |
| Lock Screen widget | Android | **Samsung One UI only** — not available on stock Android/Pixel. Flag this limitation to the client; don't promise it universally. |
| Home Screen widget | Android | Same arc design, via Glance or AppWidgetProvider |
| (No lock screen surface on stock Android) | Android | Pixel/stock Android has no lock-screen widget API — closest equivalent is a rich notification, not in scope unless client asks separately |

## 3. Data the widget needs, and where each piece comes from

### Prayer times (Fajr/Dhuhr/Asr/Maghrib/Isha)
Already computed **client-side** in the Flutter app (`lib/common/prayers/prayer_time_calculator.dart` + related files) — astronomical calculation from device location + the user's calculation method/madhab setting. **No backend call needed** for this part; reuse the existing calculation.

### Mosque name / distance / Iqamah time
⚠️ **Open question — resolve with client before starting:** the Flutter app has two separate mosque systems, and it's not yet decided which one feeds the widget:

| Option | Source | Iqamah time available? | Backend work needed |
|---|---|---|---|
| **A — Nearby Mosques** (existing) | Google Places API + the app's own Supabase table `mosque_adjustments` (crowdsourced adhan/iqamah adjustments) | ✅ Yes, already there | **None** — just wire the widget to existing data |
| **B — Claimed/Verified Mosques** | `mosques_metadata` in the `test-admin-supabase` admin backend (the mosque-claim/donation/campaign system) | ❌ No iqamah concept exists there today | New column/table + owner-facing API to set it + a "nearest mosque" lookup endpoint — see §5 |

**Do not start mosque-data wiring until this is confirmed** — it changes which repo and which API the work touches.

## 4. Flutter-side implementation steps

1. **Add `home_widget` package** to `pubspec.yaml` — the standard Flutter↔native bridge for sending data to a widget and triggering updates.
2. **iOS — WidgetKit Extension target** (new Xcode target, Swift/SwiftUI):
   - Build the sun-arc view (progress from current → next prayer as a 0–1 value along an arc path)
   - Implement a `TimelineProvider` — supply a series of future timestamps + the data valid at each, since iOS refreshes on its own schedule, not continuously
   - Build both the home-screen widget and the lock-screen `accessoryCircular`/`accessoryRectangular` families from the same data model
3. **Android — Glance widget** (Kotlin, in `android/app/`):
   - Same arc UI, built with Jetpack Glance (or classic `AppWidgetProvider` + `RemoteViews` if the team prefers)
   - **WorkManager** periodic job (every 15–30 min) to recompute progress and push an update — Android widgets don't auto-refresh continuously, only on each WorkManager tick (this matches the screenshot's own note)
4. **Shared calculation logic** (Dart, reused for both platforms before handing off to native):
   - % progress along the arc = elapsed time since current prayer ÷ (next prayer time − current prayer time)
   - Warning state = `next_prayer_time - now <= 30 minutes` → switch color scheme + show badge
5. **Test on real devices** — widget rendering and WorkManager/Timeline behavior can't be fully verified in the simulator/emulator for refresh timing.

## 5. Backend work (`test-admin-supabase`) — ONLY if Option B is chosen

If the client wants claimed/verified mosques to power the widget instead of the existing Nearby Mosques system:

1. Add iqamah time storage — either a JSON column on `mosques_metadata` or a dedicated table (one row per mosque per prayer, matching the pattern of the Flutter app's own `mosque_adjustments` table)
2. New owner-facing API to set/edit iqamah times (same auth pattern as other owner endpoints — `canManageEvents`/`canManageAnnouncements` style permission)
3. New public API: given lat/long, return the nearest claimed mosque + its iqamah times (needs a distance query — PostGIS or a simple haversine calculation over `mosques_metadata` rows)

None of this exists yet — it would be built fresh, not adapted from something already there.

## 6. Recommended order of work

1. Confirm mosque-data source with client (§3)
2. If Option B: build the backend pieces first (§5) so the Flutter side has a real API to call
3. Build the Dart calculation layer (§4.4) and unit-test it against known prayer times
4. Build Android widget + WorkManager first (faster iteration than Xcode/WidgetKit)
5. Build iOS WidgetKit extension + lock screen complications
6. Wire `home_widget` bridge end-to-end, test refresh timing on real devices
