import { Car } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { TripGroupView } from "@/lib/groupTrips";

interface Props {
  view: TripGroupView;
  distanceKm?: number | null;
  vehicleLabel?: string;
  isAccepting?: boolean;
  onAccept: () => void;
}

export function AvailableTripCard({ view, distanceKm, vehicleLabel, isAccepting, onAccept }: Props) {
  const trip = view.primaryTrip;
  const title = view.childNames.join(", ") || (view.isGroup ? `${view.childCount} children` : "Trip");

  return (
    <Card className="overflow-hidden">
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-700">
            Pickup
          </span>
          <div className="text-right">
            <p className="font-heading text-xl font-bold leading-none">{trip.scheduled_time}</p>
            {typeof distanceKm === "number" && (
              <p className="mt-1 text-xs text-muted-foreground">{distanceKm.toFixed(1)} km</p>
            )}
          </div>
        </div>

        <div>
          <p className="font-heading text-lg font-bold">{title}</p>
          <p className="text-sm text-muted-foreground">{trip.pickup_address}</p>
        </div>

        <RoutePreview />

        {vehicleLabel && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Car className="h-4 w-4" />
            {vehicleLabel}
          </div>
        )}

        <Button
          size="lg"
          className="w-full bg-teal-600 hover:bg-teal-700"
          disabled={isAccepting}
          onClick={onAccept}
        >
          {isAccepting ? "Accepting..." : "Accept the trip"}
        </Button>
      </CardContent>
    </Card>
  );
}

/** Purely decorative route illustration — not a real map, just visual flavor. */
function RoutePreview() {
  return (
    <svg viewBox="0 0 400 140" className="h-28 w-full rounded-md" role="presentation" aria-hidden="true">
      <rect width="400" height="140" rx="10" fill="#eef1f4" />
      <rect x="20" y="20" width="70" height="16" rx="4" fill="#e2e6ea" />
      <rect x="230" y="18" width="50" height="34" rx="4" fill="#e2e6ea" />
      <rect x="300" y="70" width="60" height="28" rx="4" fill="#e2e6ea" />
      <rect x="40" y="90" width="90" height="24" rx="4" fill="#e2e6ea" />
      <polyline
        points="30,112 130,96 220,64 300,70 372,32"
        fill="none"
        stroke="#a7e0b4"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="30" cy="112" r="8" fill="#22c55e" stroke="#fff" strokeWidth="2" />
      <circle cx="372" cy="32" r="7" fill="#0d9488" stroke="#fff" strokeWidth="2" />
    </svg>
  );
}
