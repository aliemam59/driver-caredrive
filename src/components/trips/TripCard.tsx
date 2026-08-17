import { Baby, Users, RotateCcw, ArrowRight, Banknote, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "./StatusBadge";
import { TripLivePanel } from "./TripLivePanel";
import { TripActionsPanel } from "./TripActionsPanel";
import { isLiveStatus } from "@/lib/statusMeta";
import { useTripContact } from "@/hooks/useTripContact";
import type { TripGroupView } from "@/lib/groupTrips";
import { cn } from "@/lib/utils";

interface Props {
  view: TripGroupView;
  onClick?: () => void;
  isDailyRide?: boolean;
  /** Available Trips renders its own single "Accept Trip" button instead of the status-driven action matrix. */
  hideActions?: boolean;
}

/**
 * Renders both spec 7.9 card variants from one component: single-trip
 * `TripCard` visuals when `view.isGroup` is false, `GroupedTripCard`
 * visuals (Users icon, "{n} children" heading, aggregated status/price)
 * when true — they share every other row, so branching avoids duplicating
 * the whole shell for a handful of differing lines.
 */
export function TripCard({ view, onClick, isDailyRide, hideActions }: Props) {
  const trip = view.primaryTrip;
  const isGroup = view.isGroup;
  const isLive = isLiveStatus(view.status);

  const contactQuery = useTripContact(trip.id, !!trip.driver_id && !isDailyRide);
  const contact = contactQuery.data;

  return (
    <Card className={cn("overflow-hidden", onClick && "cursor-pointer hover:shadow-md")} onClick={onClick}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
              {isGroup ? <Users className="h-5 w-5" /> : <Baby className="h-5 w-5" />}
            </div>
            <div>
              <p className="font-heading font-semibold">
                {isGroup ? `${view.childCount} children` : view.childNames.join(", ") || "Trip"}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                    trip.trip_type === "turnaround"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-blue-100 text-blue-700",
                  )}
                >
                  {trip.trip_type === "turnaround" ? (
                    <>
                      <RotateCcw className="h-3 w-3" /> Round Trip
                    </>
                  ) : (
                    <>
                      <ArrowRight className="h-3 w-3" /> One-Way
                    </>
                  )}
                </span>
                {trip.leg_type && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      trip.leg_type === "forward"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-emerald-100 text-emerald-700",
                    )}
                  >
                    {trip.leg_type === "forward" ? "Forward" : "Return"}
                  </span>
                )}
              </div>
            </div>
          </div>
          <StatusBadge status={view.status} />
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          {trip.scheduled_date} at {trip.scheduled_time}
          {trip.trip_type === "turnaround" && trip.return_time && (
            <span className="text-emerald-600"> · Returns {trip.return_time}</span>
          )}
        </p>

        <div className="relative mt-3 space-y-2 pl-1">
          <div className="flex items-start gap-2 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-secondary-foreground/40" />
            <span className="text-muted-foreground">{trip.pickup_address}</span>
          </div>
          {trip.trip_type === "turnaround" && (
            <div className="ml-[3px] border-l border-dashed border-border pl-3 text-xs text-muted-foreground">
              ↕ round trip
            </div>
          )}
          <div className="flex items-start gap-2 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-destructive/60" />
            <span className="text-muted-foreground">{trip.dropoff_address}</span>
          </div>
        </div>

        {(trip.km_distance || trip.duration_minutes || view.totalPrice > 0) && (
          <div className="mt-3 flex items-center gap-4 rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
            {trip.km_distance && <span>{trip.km_distance} km</span>}
            {trip.duration_minutes && <span>{trip.duration_minutes} min</span>}
            {view.totalPrice > 0 && (
              <span className="ml-auto flex items-center gap-1 font-bold text-foreground">
                <Banknote className="h-3.5 w-3.5" /> {view.totalPrice} EGP
              </span>
            )}
          </div>
        )}

        {contact?.phone && (
          <a
            href={`tel:${contact.phone}`}
            className="mt-3 flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700"
            onClick={(e) => e.stopPropagation()}
          >
            <Phone className="h-4 w-4" /> Call parent: {contact.phone}
          </a>
        )}

        {isLive && <TripLivePanel trip={trip} childLabel={view.childNames[0]} />}

        {!hideActions && (
          <div onClick={(e) => e.stopPropagation()}>
            <TripActionsPanel view={view} isDailyRide={isDailyRide} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export { TripCard as GroupedTripCard };
