import { useEffect, useState } from "react";
import { Geolocation } from "@capacitor/geolocation";

/** One-off best-effort GPS fix — not a live subscription. Silently yields
 * null on denial/error so callers can just omit distance-dependent UI. */
export function useCurrentPosition(enabled: boolean) {
  const [position, setPosition] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    Geolocation.getCurrentPosition({ enableHighAccuracy: false })
      .then((pos) => {
        if (!cancelled) setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return position;
}
