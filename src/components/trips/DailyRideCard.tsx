import { useMemo } from "react";
import { Baby, Repeat, RotateCcw, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "./StatusBadge";
import { TripLivePanel } from "./TripLivePanel";
import { TripActionsPanel } from "./TripActionsPanel";
import { useTripActions } from "@/hooks/useTripActions";
import { isLiveStatus } from "@/lib/statusMeta";
import { cn } from "@/lib/utils";
import type { DailyRide, Trip } from "@/types";
import type { TripGroupView } from "@/lib/groupTrips";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function rideToTripView(ride: DailyRide): TripGroupView {
  const syntheticTrip: Trip = {
    id: ride.id,
    child_id: ride.child_id,
    child_name: ride.child_name,
    parent_id: ride.parent_id,
    driver_id: ride.driver_id,
    driver_name: ride.driver_name,
    pickup_address: ride.pickup_address,
    pickup_lat: ride.pickup_lat,
    pickup_lng: ride.pickup_lng,
    dropoff_address: ride.dropoff_address,
    dropoff_lat: ride.dropoff_lat,
    dropoff_lng: ride.dropoff_lng,
    scheduled_time: ride.scheduled_time,
    return_time: ride.return_time,
    trip_type: ride.trip_type,
    checkout_method: ride.checkout_method,
    km_distance: ride.km_distance,
    status: ride.trip_status,
    // DailyRide's schema doesn't track per-tap NFC booleans (single child,
    // no multi-child progress needed) — defaulted false, which only
    // affects the emergency-status bucket heuristic in TripActionsPanel.
    nfc_checked_in: false,
    nfc_checked_out: false,
  };
  return {
    groupId: ride.id,
    isGroup: false,
    trips: [syntheticTrip],
    primaryTrip: syntheticTrip,
    childNames: ride.child_name ? [ride.child_name] : [],
    childCount: 1,
    status: ride.trip_status,
    nfc_checked_in: false,
    nfc_checked_out: false,
    nfc_return_checked_in: false,
    nfc_return_checked_out: false,
    totalPrice: 0,
    trip_ids: [ride.id],
  };
}

export function DailyRideCard({ ride }: { ride: DailyRide }) {
  const { confirmDailyRide } = useTripActions();
  const today = new Date();
  const todayStr = format(today, "yyyy-MM-dd");
  const isToday = (ride.days_of_week ?? []).includes(today.getDay());
  const needsConfirmation =
    isToday &&
    (ride.driver_confirmed_for_date !== todayStr || ride.driver_confirmation_status === "pending");

  const view = useMemo(() => rideToTripView(ride), [ride]);
  const isLive = isLiveStatus(view.status);

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
              <Baby className="h-5 w-5" />
            </div>
            <div>
              <p className="font-heading font-semibold">{ride.child_name}</p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
                  <Repeat className="h-3 w-3" /> Recurring
                </span>
                {ride.trip_type === "turnaround" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                    <RotateCcw className="h-3 w-3" /> Round Trip
                  </span>
                )}
                {ride.leg_type && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium",
                      ride.leg_type === "forward"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-emerald-100 text-emerald-700",
                    )}
                  >
                    {ride.leg_type === "forward" ? "Forward" : "Return"}
                  </span>
                )}
                {isToday && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Today
                  </span>
                )}
              </div>
            </div>
          </div>
          <StatusBadge status={isToday ? view.status : "scheduled"} />
        </div>

        <p className="mt-3 text-sm text-muted-foreground">
          {ride.scheduled_time}
          {ride.trip_type === "turnaround" && ride.return_time && (
            <span className="text-emerald-600"> · Returns {ride.return_time}</span>
          )}
        </p>

        <div className="mt-3 space-y-2 pl-1">
          <div className="flex items-start gap-2 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-secondary-foreground/40" />
            <span className="text-muted-foreground">{ride.pickup_address}</span>
          </div>
          <div className="flex items-start gap-2 text-sm">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-destructive/60" />
            <span className="text-muted-foreground">{ride.dropoff_address}</span>
          </div>
        </div>

        <div className="mt-3 flex gap-1">
          {DAY_LABELS.map((label, i) => (
            <span
              key={i}
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold",
                (ride.days_of_week ?? []).includes(i)
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {label}
            </span>
          ))}
        </div>

        {isLive ? (
          <TripLivePanel trip={view.primaryTrip} childLabel={ride.child_name} isDailyRide tripIds={view.trip_ids} />
        ) : needsConfirmation ? (
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              variant="success"
              className="flex-1"
              onClick={() => confirmDailyRide.mutate({ rideId: ride.id, status: "confirmed", today: todayStr })}
            >
              <CheckCircle2 className="h-4 w-4" /> I'll be there
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="flex-1 border-destructive text-destructive hover:bg-destructive/10"
              onClick={() => confirmDailyRide.mutate({ rideId: ride.id, status: "declined", today: todayStr })}
            >
              <XCircle className="h-4 w-4" /> Can't make it
            </Button>
          </div>
        ) : (
          isToday && <TripActionsPanel view={view} isDailyRide />
        )}
      </CardContent>
    </Card>
  );
}
