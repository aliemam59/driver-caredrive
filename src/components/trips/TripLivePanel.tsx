import { useState } from "react";
import { Navigation, Phone, AlertOctagon, Nfc } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiveTripMap } from "./LiveTripMap";
import { NfcScannerDialog, type NfcAction } from "./NfcScannerDialog";
import { useGoogleMapsLoader } from "@/lib/googleMaps";
import { useTripEta } from "@/hooks/useTripEta";
import { useTripActions, type TripActionTarget } from "@/hooks/useTripActions";
import { useTripContact } from "@/hooks/useTripContact";
import { getStudentStatus } from "@/lib/statusMeta";
import { tripChildIds, tripChildNames } from "@/types";
import type { Trip } from "@/types";
import { cn } from "@/lib/utils";

interface Props {
  trip: Trip;
  childLabel?: string;
  isDailyRide?: boolean;
  tripIds?: string[];
  price?: number;
}

export function TripLivePanel({ trip, childLabel, isDailyRide, tripIds, price }: Props) {
  const { isLoaded } = useGoogleMapsLoader();
  const { eta } = useTripEta(trip, isLoaded);
  const { markArrived, arrivedAtDestination, reportEmergency } = useTripActions();
  const contactQuery = useTripContact(trip.id, !!trip.driver_id && !isDailyRide);
  const contact = contactQuery.data;

  const [nfcAction, setNfcAction] = useState<NfcAction | null>(null);

  const target: TripActionTarget = { tripIds: tripIds ?? [trip.id], isDailyRide };
  const isTurnaround = trip.trip_type === "turnaround";
  const checkoutMethod = trip.checkout_method ?? "parent_app";
  const studentStatus = getStudentStatus(trip);
  const studentStatusClass =
    studentStatus === "Onboard"
      ? "text-emerald-600"
      : studentStatus === "Dropped Off"
        ? "text-muted-foreground"
        : "text-emerald-600";

  const effectiveStage =
    trip.status === "emergency"
      ? !trip.nfc_checked_in
        ? "ready_for_checkin"
        : !trip.nfc_checked_out
          ? "active"
          : "ready_for_checkout"
      : trip.status;

  const canEmergency = !["emergency", "completed", "cancelled", "pending_payment"].includes(trip.status);

  const children = tripChildIds(trip).map((id, i) => ({ id, name: tripChildNames(trip)[i] ?? "Child" }));

  let primaryAction: React.ReactNode = null;
  if (effectiveStage === "in_the_way") {
    primaryAction = (
      <Button
        size="lg"
        className="w-full rounded-full bg-teal-600 hover:bg-teal-700"
        disabled={markArrived.isPending}
        onClick={() => markArrived.mutate(target)}
      >
        <Navigation className="h-4 w-4" /> I've Arrived
      </Button>
    );
  } else if (effectiveStage === "ready_for_checkin") {
    primaryAction = (
      <Button size="lg" className="w-full rounded-full bg-teal-600 hover:bg-teal-700" onClick={() => setNfcAction("checkin")}>
        <Nfc className="h-4 w-4" /> Check-In
      </Button>
    );
  } else if (effectiveStage === "active") {
    primaryAction = (
      <Button
        size="lg"
        className="w-full rounded-full bg-teal-600 hover:bg-teal-700"
        disabled={arrivedAtDestination.isPending}
        onClick={() => arrivedAtDestination.mutate({ ...target, isTurnaround })}
      >
        <Navigation className="h-4 w-4" /> Arrived at Destination
      </Button>
    );
  } else if (effectiveStage === "ready_for_checkout") {
    if (isTurnaround) {
      primaryAction =
        checkoutMethod === "parent_app" ? (
          <p className="text-center text-sm text-muted-foreground">Waiting for parent's return confirmation</p>
        ) : (
          <Button size="lg" className="w-full rounded-full bg-teal-600 hover:bg-teal-700" onClick={() => setNfcAction("checkout")}>
            <Nfc className="h-4 w-4" /> NFC Dropoff
          </Button>
        );
    } else {
      primaryAction = (
        <Button
          size="lg"
          className="w-full rounded-full bg-teal-600 hover:bg-teal-700"
          disabled={arrivedAtDestination.isPending}
          onClick={() => arrivedAtDestination.mutate({ ...target, isTurnaround: false })}
        >
          <Navigation className="h-4 w-4" /> Complete Trip
        </Button>
      );
    }
  }

  return (
    <div className="space-y-2">
      <div className="-mx-4 -mt-4">
        <LiveTripMap trip={trip} height={300} className="rounded-none" />
      </div>

      <div className="grid grid-cols-3 divide-x rounded-xl border border-border">
        <div className="px-3 py-2.5 text-center">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Remaining</p>
          <p className="font-heading text-base font-bold">{eta?.distanceKm ?? trip.km_distance ?? 0} km</p>
        </div>
        <div className="px-3 py-2.5 text-center">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">ETA</p>
          <p className="font-heading text-base font-bold">{eta?.etaMinutes ?? trip.duration_minutes ?? 0} min</p>
        </div>
        <div className="px-3 py-2.5 text-center">
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Student</p>
          <p className={cn("font-heading text-base font-bold", studentStatusClass)}>{studentStatus}</p>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5">
        <div>
          <p className="font-heading font-semibold">{childLabel ?? tripChildNames(trip)[0] ?? "Trip"}</p>
          <p className="text-xs text-muted-foreground">{trip.dropoff_address}</p>
        </div>
        {typeof price === "number" && price > 0 && (
          <p className="font-heading font-bold text-teal-600">EGP {Math.round(price)}</p>
        )}
        {typeof price !== "number" && typeof trip.price === "number" && trip.price > 0 && (
          <p className="font-heading font-bold text-teal-600">EGP {Math.round(trip.price)}</p>
        )}
      </div>

      <div onClick={(e) => e.stopPropagation()} className="space-y-3">
        {primaryAction}

        <div className="flex gap-2">
          <Button variant="outline" size="lg" className="flex-1 rounded-full" disabled={!contact?.phone} asChild={!!contact?.phone}>
            {contact?.phone ? (
              <a href={`tel:${contact.phone}`}>
                <Phone className="h-4 w-4" /> Call parent
              </a>
            ) : (
              <>
                <Phone className="h-4 w-4" /> Call parent
              </>
            )}
          </Button>
          {canEmergency && (
            <Button
              size="lg"
              className="flex-1 rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={reportEmergency.isPending}
              onClick={() => reportEmergency.mutate(target)}
            >
              <AlertOctagon className="h-4 w-4" /> Emergency
            </Button>
          )}
        </div>
      </div>

      {nfcAction && (
        <NfcScannerDialog
          open={!!nfcAction}
          onOpenChange={(v) => !v && setNfcAction(null)}
          tripId={trip.id}
          action={nfcAction}
          children={children}
          alreadyScannedIds={trip.nfc_checked_in_ids ?? []}
        />
      )}
    </div>
  );
}
