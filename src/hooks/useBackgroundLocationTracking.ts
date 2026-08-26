import { useEffect } from "react";
import { BackgroundGeolocation } from "@capgo/background-geolocation";
import { APP_ID, SERVER_URL, getToken } from "@/api/base44";
import { useWakeLock } from "./useWakeLock";

const LOCATION_INTERVAL_MS = 10_000;

/**
 * Replaces useGeoBroadcast's JS-timer transport. Empirically, Android
 * throttles WebView fetch() calls ~5 min after the app backgrounds/locks,
 * so a plain interval + TripEntity.update() silently stops mid-trip.
 * Delivery instead goes through the plugin's native `url` POST, which runs
 * outside the WebView (a foreground service on Android) and keeps firing
 * indefinitely while backgrounded. Scoped to live trip statuses only, per
 * spec — starts when `liveTripIds` goes non-empty, stops when it's empty.
 */
export function useBackgroundLocationTracking(liveTripIds: string[]) {
  const idsKey = [...liveTripIds].sort().join(",");
  useWakeLock(!!idsKey);

  useEffect(() => {
    if (!idsKey) return;
    let cancelled = false;

    (async () => {
      const token = await getToken();
      if (cancelled || !token) return;

      const url = `${SERVER_URL}/api/apps/${APP_ID}/functions/updateDriverLocation?trip_ids=${encodeURIComponent(idsKey)}`;

      try {
        await BackgroundGeolocation.start(
          {
            backgroundTitle: "CareDrive",
            backgroundMessage: "Tracking your trip for child safety",
            requestPermissions: true,
            distanceFilter: 0,
            minIntervalMs: LOCATION_INTERVAL_MS,
            url,
            headers: {
              Authorization: `Bearer ${token}`,
              "X-App-Id": APP_ID,
            },
          },
          (_, error) => {
            if (error) console.error("[location] background tracking error:", error.message);
          },
        );
      } catch (err) {
        console.error("[location] failed to start background tracking:", err);
      }
    })();

    return () => {
      cancelled = true;
      BackgroundGeolocation.stop().catch(() => {});
    };
  }, [idsKey]);
}
