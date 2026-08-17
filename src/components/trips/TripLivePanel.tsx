import { useState } from "react";
import { Gauge, Navigation } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { DriverMapModal } from "./DriverMapModal";
import type { Trip } from "@/types";

export function TripLivePanel({ trip, childLabel }: { trip: Trip; childLabel?: string }) {
  const [mapOpen, setMapOpen] = useState(false);
  const hasFix = typeof trip.driver_lat === "number" && typeof trip.driver_lng === "number";

  return (
    <div className="mt-3 space-y-2 rounded-md bg-sky-50 p-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 text-xs font-medium text-sky-700">
          <Gauge className="h-3.5 w-3.5" />
          {trip.driver_speed_kmh ? `${Math.round(trip.driver_speed_kmh)} km/h` : "Speed N/A"}
        </span>
        <Button size="sm" variant="secondary" onClick={() => setMapOpen(true)}>
          <Navigation className="h-4 w-4" /> {hasFix ? "See on Map" : "No GPS yet"}
        </Button>
      </div>
      {trip.driver_location_updated_at && (
        <p className="text-xs text-sky-700/70">
          Driver location updated{" "}
          {formatDistanceToNow(new Date(trip.driver_location_updated_at), { addSuffix: true })}
        </p>
      )}
      <DriverMapModal open={mapOpen} onOpenChange={setMapOpen} trip={trip} childLabel={childLabel} />
    </div>
  );
}
