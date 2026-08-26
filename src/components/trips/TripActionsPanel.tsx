import { useState } from "react";
import { AlertOctagon, MapPin, Navigation, LogIn, LogOut, Nfc, ShieldAlert, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTripActions, openDirections } from "@/hooks/useTripActions";
import { NfcScannerDialog, type NfcAction } from "./NfcScannerDialog";
import { ForceStartDialog } from "./ForceStartDialog";
import { ForceEndDialog } from "./ForceEndDialog";
import { SnapshotCapture } from "./SnapshotCapture";
import type { TripGroupView } from "@/lib/groupTrips";
import { tripChildIds, tripChildNames } from "@/types";

interface Props {
  view: TripGroupView;
  isDailyRide?: boolean;
}

/**
 * Renders the exact button matrix from spec section 7.2. `emergency` is a
 * real Trip.status value (not an overlay flag) with no separate
 * "status before emergency" field on the entity, so which action set to
 * show while emergency is active is inferred from the NFC progress flags
 * instead — flagged here as a deliberate, spec-driven judgment call.
 */
export function TripActionsPanel({ view, isDailyRide }: Props) {
  const {
    startDriving,
    markArrived,
    arrivedAtDestination,
    reportEmergency,
    startReturnTrip,
    forceStart,
    forceEnd,
  } = useTripActions();

  const [nfcAction, setNfcAction] = useState<NfcAction | null>(null);
  const [forceStartOpen, setForceStartOpen] = useState(false);
  const [forceEndOpen, setForceEndOpen] = useState(false);

  const trip = view.primaryTrip;
  const target = { tripIds: view.trip_ids, isDailyRide };
  const checkoutMethod = trip.checkout_method ?? "parent_app";
  const isTurnaround = trip.trip_type === "turnaround";
  const status = view.status;

  const children = view.trips.flatMap((t) =>
    tripChildIds(t).map((id, i) => ({ id, name: tripChildNames(t)[i] ?? "Child" })),
  );

  const canEmergency = !["emergency", "completed", "cancelled", "pending_payment"].includes(status);

  const emergencyButton = canEmergency && (
    <Button
      variant="outline"
      size="sm"
      className="border-destructive text-destructive hover:bg-destructive/10"
      disabled={reportEmergency.isPending}
      onClick={() => reportEmergency.mutate(target)}
    >
      <AlertOctagon className="h-4 w-4" /> Emergency
    </Button>
  );

  const directionsButton = (destLat?: number, destLng?: number, destAddress?: string) => (
    <Button
      variant="outline"
      size="sm"
      onClick={() => openDirections(destLat, destLng, destAddress)}
    >
      <MapPin className="h-4 w-4" /> Get Directions
    </Button>
  );

  let mainButtons: React.ReactNode = null;
  // For an `emergency` status we don't know which stage it was flagged
  // from, so infer it from NFC progress instead of trusting `status`.
  const effectiveStage =
    status === "emergency"
      ? !view.nfc_checked_in
        ? "ready_for_checkin"
        : !view.nfc_checked_out
          ? "active"
          : "ready_for_checkout"
      : status;

  if (status === "scheduled" || status === "assigned") {
    mainButtons = (
      <Button
        size="sm"
        className="bg-sky-600 hover:bg-sky-700"
        disabled={startDriving.isPending}
        onClick={() => startDriving.mutate(target)}
      >
        <Navigation className="h-4 w-4" /> Start Driving
      </Button>
    );
  } else if (effectiveStage === "in_the_way") {
    mainButtons = (
      <>
        {directionsButton(trip.pickup_lat, trip.pickup_lng, trip.pickup_address)}
        <Button
          size="sm"
          className="bg-violet-600 hover:bg-violet-700"
          disabled={markArrived.isPending}
          onClick={() => markArrived.mutate(target)}
        >
          <LogIn className="h-4 w-4" /> I've Arrived
        </Button>
        {emergencyButton}
      </>
    );
  } else if (effectiveStage === "ready_for_checkin") {
    mainButtons = (
      <>
        {directionsButton(trip.pickup_lat, trip.pickup_lng, trip.pickup_address)}
        <Button size="sm" onClick={() => setNfcAction("checkin")}>
          <Nfc className="h-4 w-4" /> Check-in
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-amber-400 text-amber-700 hover:bg-amber-50"
          onClick={() => setForceStartOpen(true)}
        >
          <ShieldAlert className="h-4 w-4" /> Force Trip Start
        </Button>
        {emergencyButton}
      </>
    );
  } else if (effectiveStage === "active") {
    mainButtons = (
      <>
        {directionsButton(trip.dropoff_lat, trip.dropoff_lng, trip.dropoff_address)}
        <Button
          size="sm"
          className="bg-purple-600 hover:bg-purple-700"
          disabled={arrivedAtDestination.isPending}
          onClick={() => arrivedAtDestination.mutate({ ...target, isTurnaround })}
        >
          <LogOut className="h-4 w-4" /> Arrived at Destination
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="border-destructive text-destructive hover:bg-destructive/10"
          onClick={() => setForceEndOpen(true)}
        >
          <LogOut className="h-4 w-4" /> Force End Trip
        </Button>
        {emergencyButton}
        <SnapshotCapture trip={trip} />
      </>
    );
  } else if (effectiveStage === "ready_for_checkout") {
    mainButtons = (
      <>
        {directionsButton(trip.dropoff_lat, trip.dropoff_lng, trip.dropoff_address)}
        {isTurnaround ? (
          checkoutMethod === "parent_app" ? (
            <p className="text-sm text-muted-foreground">Waiting for parent's return confirmation</p>
          ) : (
            <Button size="sm" onClick={() => setNfcAction("checkout")}>
              <Nfc className="h-4 w-4" /> NFC Dropoff
            </Button>
          )
        ) : (
          // One-way trips complete immediately from "Arrived at Destination"
          // now, but a trip already sitting here from before that change (or
          // from a stale client) had no button to move past the old
          // wait-for-parent/NFC-checkout step — this finishes it the same way.
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700"
            disabled={arrivedAtDestination.isPending}
            onClick={() => arrivedAtDestination.mutate({ ...target, isTurnaround: false })}
          >
            <LogOut className="h-4 w-4" /> Complete Trip
          </Button>
        )}
        {emergencyButton}
        <SnapshotCapture trip={trip} />
      </>
    );
  }

  let returnButtons: React.ReactNode = null;
  if (isTurnaround && view.nfc_checked_out && view.return_status === "pending") {
    returnButtons =
      checkoutMethod === "parent_app" ? (
        <Button
          variant="outline"
          size="sm"
          className="border-emerald-400 text-emerald-700 hover:bg-emerald-50"
          disabled={startReturnTrip.isPending}
          onClick={() => startReturnTrip.mutate(target)}
        >
          <RotateCcw className="h-4 w-4" /> Start Return Trip
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="border-emerald-400 text-emerald-700 hover:bg-emerald-50"
          onClick={() => setNfcAction("return_checkin")}
        >
          <Nfc className="h-4 w-4" /> Start Return Pickup
        </Button>
      );
  } else if (isTurnaround && view.return_status === "started" && !view.nfc_return_checked_out) {
    returnButtons =
      checkoutMethod === "parent_app" ? (
        <p className="text-sm text-muted-foreground">Waiting for parent's return confirmation</p>
      ) : (
        <Button size="sm" onClick={() => setNfcAction("return_checkout")}>
          <Nfc className="h-4 w-4" /> NFC Return Dropoff
        </Button>
      );
  }

  if (!mainButtons && !returnButtons) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {mainButtons}
      {returnButtons}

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
      <ForceStartDialog
        open={forceStartOpen}
        onOpenChange={setForceStartOpen}
        isPending={forceStart.isPending}
        onConfirm={() => {
          forceStart.mutate(target);
          setForceStartOpen(false);
        }}
      />
      <ForceEndDialog
        open={forceEndOpen}
        onOpenChange={setForceEndOpen}
        isPending={forceEnd.isPending}
        onConfirm={() => {
          forceEnd.mutate(target);
          setForceEndOpen(false);
        }}
      />
    </div>
  );
}
