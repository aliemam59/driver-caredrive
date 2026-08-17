import { useEffect, useRef } from "react";
import { Geolocation } from "@capacitor/geolocation";
import { TripEntity } from "@/api/entities";
import { useWakeLock } from "./useWakeLock";

/**
 * Spec section 5: while the driver has 1+ trips in a live status, poll
 * geolocation every 10s and push driver_lat/lng/speed_kmh/updated_at onto
 * every live trip; hold a wake lock meanwhile; force one immediate push
 * whenever the app returns to the foreground.
 */
export function useGeoBroadcast(liveTripIds: string[]) {
  const idsRef = useRef(liveTripIds);
  idsRef.current = liveTripIds;
  const isActive = liveTripIds.length > 0;

  useWakeLock(isActive);

  useEffect(() => {
    if (!isActive) return;

    const pushLocation = async () => {
      try {
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          maximumAge: 0,
        });
        const { latitude, longitude, speed } = pos.coords;
        const speedKmh = typeof speed === "number" && speed >= 0 ? speed * 3.6 : undefined;
        const now = new Date().toISOString();

        await Promise.all(
          idsRef.current.map((id) =>
            TripEntity.update(id, {
              driver_lat: latitude,
              driver_lng: longitude,
              ...(speedKmh !== undefined ? { driver_speed_kmh: speedKmh } : {}),
              driver_location_updated_at: now,
            }).catch(() => {}),
          ),
        );
      } catch {
        // Best-effort — a missed fix just skips this tick.
      }
    };

    pushLocation();
    const interval = setInterval(pushLocation, 10_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") pushLocation();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isActive]);
}
