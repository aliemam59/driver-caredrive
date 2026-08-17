import { MapPin, Navigation } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { Trip } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  childLabel?: string;
}

/**
 * Placeholder live map — spec section 7.6 calls for a full Google
 * DirectionsRenderer / Leaflet dual-provider map via getMapConfig +
 * getTripEta. Deferred per the approved plan; this shows the raw GPS fix
 * (lat/lng + speed) so the panel is still functionally useful in the
 * meantime, and is a contained drop-in point for the real map later.
 */
export function DriverMapModal({ open, onOpenChange, trip, childLabel }: Props) {
  const hasFix = typeof trip.driver_lat === "number" && typeof trip.driver_lng === "number";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" /> Live Driver Location
          </DialogTitle>
          <DialogDescription>{childLabel ? `${childLabel}'s trip` : "Trip in progress"}</DialogDescription>
        </DialogHeader>

        {hasFix ? (
          <div className="space-y-3 rounded-md bg-accent/50 p-4 text-sm">
            <p>
              🚗 {trip.driver_lat?.toFixed(5)}, {trip.driver_lng?.toFixed(5)}
            </p>
            <p>Speed: {trip.driver_speed_kmh ? `${Math.round(trip.driver_speed_kmh)} km/h` : "N/A"}</p>
            {trip.driver_location_updated_at && (
              <p className="text-xs text-muted-foreground">
                Updated {formatDistanceToNow(new Date(trip.driver_location_updated_at), { addSuffix: true })}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              (Full map rendering is a follow-up — see project README.)
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-md bg-accent/50 p-8 text-center text-muted-foreground">
            <MapPin className="h-8 w-8" />
            <p className="text-sm">No GPS signal yet — waiting for driver's location…</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
