# CareDrive Driver App

Standalone React + Capacitor client for the CareDrive **driver** role, talking directly to the
existing Base44 backend over REST (no Base44 SDK, no shared codebase with the parent/admin app).

## Getting started

```bash
npm install
npm run dev       # web dev server at http://localhost:5173
npm run build     # type-check + production build
```

`.env` already contains the confirmed Base44 app ID and server URL (see below). Do not commit real
secrets beyond what's already public in the shipped web bundle.

## Backend contract — confirmed, not guessed

The spec this app was built from flagged several Base44 REST contract details as unconfirmed. They
were resolved by fetching and grepping `caredrive.net`'s own served JS bundle directly (it's the
production Base44-hosted app, not just a marketing site):

- Base URL is the literal default `https://base44.app` — no per-app subdomain. Every call is
  `https://base44.app/api/...` with header `X-App-Id: 6a58abb5f009498216198753`.
- Bearer auth: `Authorization: Bearer <access_token>`.
- Auth endpoints confirmed: `/auth/login`, `/auth/register`, `/auth/verify-otp`, `/auth/resend-otp`,
  `/auth/reset-password-request`, `/auth/reset-password`, Google SSO via
  `/api/apps/auth/login?app_id=...&from_url=...` (note: NOT nested under `/apps/{appId}/` — Base44
  resolves the app from the `app_id` query param for this specific route family), logout via the
  sibling `/api/apps/auth/logout?from_url=...`.
- File upload (used by driver-application photos): `POST /api/apps/{appId}/integration-endpoints/Core/UploadFile`,
  multipart/form-data — this path differs from the original spec's guess
  (`/integrations/Core/UploadFile`).
- Realtime: the bundle does reference a socket-based realtime channel, but its handshake wasn't
  cheaply reverse-engineerable from a minified bundle. Polling is used instead everywhere (10s while
  a trip is live, 30s otherwise) — this is explicitly sanctioned as a low-risk substitute in the
  original spec.

See `src/api/base44.ts` and `src/api/auth.ts` for the implementation and inline citations.

## What's implemented

- Full auth flow: email/password login, Google OAuth via an in-app browser + custom URL scheme
  deep link (`caredrivedriver://auth-callback`), driver registration with email OTP verification,
  forgot/reset password.
- App shell: desktop sidebar, mobile header + drawer + bottom tab bar, notification bell with
  accept/decline trip-request handling (including `group_id` cascade).
- `DriverReadyRoute` gate exactly per spec: role check + all-4-stages-approved `DriverApplication`
  check, client-side only (matches the original app's own behavior).
- Every screen in spec section 7: Home dashboard (duty toggle, stat cards, live GPS broadcast,
  active trips, Force Start/End dialogs), My Trips (Upcoming/Past tabs, grouped trip cards, daily
  recurring ride cards with the daily confirmation gate), Available Trips (off-duty gate, 1-hour
  window filter, overlap/buffer filtering, blocking states), Driver Wallet, Driver Profile, Driver
  Application (intake form + stage tracker + car-details step), Settings (profile edit, notification
  toggles, delete-account flow), Trip Detail.
- Full trip status machine and NFC two-phase tap protocol (`processNfcTap`, HMAC-SHA256 signed with
  the same fixed shared secret the production app uses), including the permanent "Mock Scan" manual
  UID-entry fallback for NFC-less devices.

## Deliberate simplifications / deferred work

These were called out and agreed with the project owner before building, not silent gaps:

1. **Live map modal** — shows the raw GPS fix (lat/lng, speed, last-updated) instead of the full
   Google `DirectionsRenderer` / Leaflet dual-provider map from spec 7.6. `src/components/trips/DriverMapModal.tsx`
   is the drop-in point for that follow-up (wire up `getMapConfig`/`getTripEta`).
2. **Camera safety snapshot** (`DriverSnapshotCapture`, spec 7.10) — not implemented yet. Needs
   `getUserMedia`/`MediaRecorder` + the same upload path proven out in `src/api/base44.ts`'s
   `uploadFile()`.
3. **Native push notifications** — `registerDeviceToken`/`unregisterDeviceToken` calls aren't wired
   up yet; needs a Firebase project from the app owner first.
4. **Actual native projects** — `npx cap add ios/android` hasn't been run in this environment (no
   Xcode/Android Studio available here to verify). `capacitor.config.ts` is ready for it.
   `android/` is gitignored (generated, not committed) — after running `cap add android`, one manual
   manifest edit is required for background location tracking to work (see below), since it isn't
   captured by anything in `capacitor.config.ts` or a plugin's own manifest.

## Background location tracking (active trips only)

`useBackgroundLocationTracking` (used by `DriverHome`/`DriverTrips` in place of the old
`useGeoBroadcast`) replaces a plain JS timer with `@capgo/background-geolocation`, because a JS
`fetch()`/`setInterval` loop stops firing ~5 min after the app backgrounds or the screen locks —
confirmed by direct device testing, not assumed. Delivery instead goes through the plugin's native
`url` POST, which runs outside the WebView and keeps working while backgrounded/locked.

Two things this depends on that aren't captured by regular `cap sync`:

- **Manual manifest permission**: after `npx cap add android`, add
  `<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />` to
  `android/app/src/main/AndroidManifest.xml`. The plugin's own README claims this is only needed for
  geofencing, not plain `start()` — that's incorrect in practice; `start()` throws without it.
- **Base44 backend function `updateDriverLocation`** — external dependency, cannot be created from
  this repo. Must accept `POST /api/apps/{appId}/functions/updateDriverLocation?trip_ids={comma
  separated ids}` (query param, since the plugin's native POST body is a fixed shape — `trip_ids` is
  plural because a driver can have multiple simultaneous live trips, e.g. a grouped/carpool run), the
  same bearer auth as every other function call, and a JSON body of
  `{latitude, longitude, accuracy, altitude, altitudeAccuracy, simulated, bearing, speed, time,
  source}`. For each ID in the list it should verify the trip belongs to the authenticated driver,
  only write while the trip is in a live status, and set `driver_lat`/`driver_lng`/
  `driver_location_updated_at`/`driver_speed_kmh` (same fields the old `useGeoBroadcast` wrote).
5. **Realtime** — polling only, see above.
6. **Per-tab scroll/sub-navigation memory** (`useTabStack` in the source app) — simplified to
   "bottom tabs always reset to their root screen" in `BottomTabBar.tsx`.
7. **i18n / language switcher** — the sidebar has a placeholder slot; the app currently ships
   English-only.

## Still open (cannot be resolved without the Base44 project owner)

- Exact response shapes of `/auth/register` and `/auth/verify-otp` (assumed to return
  `{ access_token }` on verify, matching `/auth/login`'s shape — confirm against a live account).
- `caredrivedriver://auth-callback` must be registered as an allowed OAuth redirect target in the
  Base44 dashboard, or Google sign-in will silently fail to hand back a token.
- `unregisterDeviceToken`'s request body (assumed `{ token }` per its sibling — not yet called from
  this app since push isn't wired up).
- Everything already flagged as open in the original functional spec (server-side approval
  enforcement, `Wallet.pending_amount`/payout write path, iOS NFC entitlement decision) — unchanged,
  since none of it is discoverable from a frontend bundle.
