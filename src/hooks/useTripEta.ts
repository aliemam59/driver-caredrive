import { useEffect, useState } from "react";
import { getNextStop } from "@/lib/statusMeta";
import type { Trip } from "@/types";

export interface TripEta {
  distanceKm: number;
  etaMinutes: number;
  /** HH:MM, local time — spec's "Arrival Time HH:MM". */
  arrivalTime: string;
  path: google.maps.LatLngLiteral[];
}

function formatArrivalTime(etaMinutes: number): string {
  const arrival = new Date(Date.now() + etaMinutes * 60_000);
  return arrival.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Live remaining distance/ETA/arrival-time for the trip's current next stop
 * (pickup or destination, per getNextStop). Recomputes whenever the
 * driver's broadcast position changes — same ~10s cadence as
 * useGeoBroadcast, no separate polling loop of its own.
 */
export function useTripEta(trip: Trip, isLoaded: boolean) {
  const [eta, setEta] = useState<TripEta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextStop = getNextStop(trip);
  const originLat = trip.driver_lat;
  const originLng = trip.driver_lng;
  const destLat = nextStop.lat;
  const destLng = nextStop.lng;

  useEffect(() => {
    if (!isLoaded || typeof originLat !== "number" || typeof originLng !== "number") return;
    if (typeof destLat !== "number" || typeof destLng !== "number") return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    const directionsService = new google.maps.DirectionsService();
    directionsService.route(
      {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (cancelled) return;
        setIsLoading(false);
        if (status !== google.maps.DirectionsStatus.OK || !result?.routes[0]?.legs[0]) {
          setError("Could not calculate route");
          return;
        }
        const leg = result.routes[0].legs[0];
        const etaMinutes = Math.round((leg.duration?.value ?? 0) / 60);
        setEta({
          distanceKm: Math.round(((leg.distance?.value ?? 0) / 1000) * 10) / 10,
          etaMinutes,
          arrivalTime: formatArrivalTime(etaMinutes),
          path: result.routes[0].overview_path.map((p) => ({ lat: p.lat(), lng: p.lng() })),
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [isLoaded, originLat, originLng, destLat, destLng]);

  return { eta, nextStop, isLoading, error };
}
