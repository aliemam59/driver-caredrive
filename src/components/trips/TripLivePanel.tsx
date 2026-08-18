import { useState } from "react";
import { Navigation, MapPinned, Banknote, Wallet, Baby } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DriverMapModal } from "./DriverMapModal";
import { LiveTripMap } from "./LiveTripMap";
import { useGoogleMapsLoader } from "@/lib/googleMaps";
import { useTripEta } from "@/hooks/useTripEta";
import { getStudentStatus } from "@/lib/statusMeta";
import type { Trip } from "@/types";

/**
 * No per-trip earning field exists yet (WalletTransaction only records
 * driver_earnings after a trip completes) — shown as a clearly-labeled
 * estimate until a real Trip.driver_earning field is added Base44-side.
 */
const ESTIMATED_DRIVER_SHARE = 0.8;

export function TripLivePanel({ trip, childLabel }: { trip: Trip; childLabel?: string }) {
  const [mapOpen, setMapOpen] = useState(false);
  const { isLoaded } = useGoogleMapsLoader();
  const { eta, nextStop } = useTripEta(trip, isLoaded);
  const studentStatus = getStudentStatus(trip);

  const studentStatusClass =
    studentStatus === "Onboard"
      ? "bg-emerald-100 text-emerald-700"
      : studentStatus === "Dropped Off"
        ? "bg-gray-100 text-gray-600"
        : "bg-amber-100 text-amber-700";

  return (
    <div className="mt-3 space-y-3 rounded-md bg-sky-50 p-3">
      <button
        type="button"
        className="block w-full text-left"
        onClick={() => setMapOpen(true)}
        aria-label="Open full-screen map"
      >
        <LiveTripMap trip={trip} height={160} />
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-medium text-sky-700">
          <MapPinned className="h-3.5 w-3.5" />
          Next: {nextStop.label}
        </span>
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${studentStatusClass}`}>
          <Baby className="h-3.5 w-3.5" />
          {studentStatus}
        </span>
      </div>

      {eta && (
        <p className="text-xs text-sky-900">
          {eta.distanceKm} km · {eta.etaMinutes} min · arriving ~{eta.arrivalTime}
        </p>
      )}

      <div className="flex items-center gap-4 text-xs">
        {typeof trip.price === "number" && trip.price > 0 && (
          <span className="flex items-center gap-1 font-semibold text-foreground">
            <Banknote className="h-3.5 w-3.5" /> {Math.round(trip.price)} EGP
          </span>
        )}
        {typeof trip.price === "number" && trip.price > 0 && (
          <span className="flex items-center gap-1 text-muted-foreground">
            <Wallet className="h-3.5 w-3.5" />
            ~{Math.round(trip.price * ESTIMATED_DRIVER_SHARE)} EGP earning (estimated)
          </span>
        )}
      </div>

      <Button size="sm" variant="secondary" className="w-full" onClick={() => setMapOpen(true)}>
        <Navigation className="h-4 w-4" /> Expand Map
      </Button>

      <DriverMapModal open={mapOpen} onOpenChange={setMapOpen} trip={trip} childLabel={childLabel} />
    </div>
  );
}
