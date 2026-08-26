import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { TripEntity, DailyRideEntity } from "@/api/entities";
import { callFunction } from "@/api/base44";
import { useAuth } from "@/hooks/useAuth";
import { ONE_TRIP_LOCK_STATUSES } from "@/lib/statusMeta";
import type { Trip } from "@/types";

export interface TripActionTarget {
  tripIds: string[];
  isDailyRide?: boolean;
  isTurnaround?: boolean;
}

function invalidateTrips(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["trips"] });
  queryClient.invalidateQueries({ queryKey: ["daily-rides"] });
}

function patchCachedTrips(
  queryClient: ReturnType<typeof useQueryClient>,
  rootKey: "trips" | "daily-rides",
  ids: string[],
  data: Partial<Trip>,
) {
  queryClient.setQueriesData<Trip[]>({ queryKey: [rootKey] }, (old) =>
    Array.isArray(old) ? old.map((t) => (ids.includes(t.id) ? { ...t, ...data } : t)) : old,
  );
}

/**
 * Encodes the non-NFC halves of the trip status machine (spec section 7.2):
 * every driver-initiated status change here fires `notifyTripCompleted`
 * fire-and-forget immediately after, per spec 6.3 #5. NFC-driven
 * transitions (checkin/checkout) are handled entirely server-side inside
 * `processNfcTap` — see NfcScannerDialog — so they aren't duplicated here.
 */
export function useTripActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { user } = useAuth();

  const updateAll = async (target: TripActionTarget, data: Partial<Trip>) => {
    if (target.isDailyRide) {
      // DailyRide has no lifecycle `status` field of its own (that's
      // active/paused/cancelled for the recurring schedule) — today's live
      // state lives in `trip_status` instead, so remap rather than spread.
      const { status, ...rest } = data as Partial<Trip>;
      const field = status ? { ...rest, trip_status: status } : rest;
      await Promise.all(target.tripIds.map((id) => DailyRideEntity.update(id, field as any)));
      patchCachedTrips(queryClient, "daily-rides", target.tripIds, field as Partial<Trip>);
      return;
    }
    await Promise.all(target.tripIds.map((id) => TripEntity.update(id, data)));
    // Patch the cached list in place instead of relying solely on the
    // post-mutation refetch: Base44 is an external service and a refetch
    // fired immediately after the write can still race its read-after-write
    // consistency, momentarily returning the pre-update status and leaving
    // a finished trip stuck in the home page's Active Trips list.
    patchCachedTrips(queryClient, "trips", target.tripIds, data);
  };

  /**
   * Advisory-only client-side check for AC8.1 (one active trip at a time) —
   * a race-condition-proof guarantee would need server-side validation on
   * the Base44 side, which isn't reachable from this app.
   */
  const assertNoConflictingTrip = async (target: TripActionTarget) => {
    if (target.isDailyRide || !user) return;
    const driverTrips = await TripEntity.list({ driver_id: user.id });
    const conflicting = driverTrips.some(
      (t) => !target.tripIds.includes(t.id) && (ONE_TRIP_LOCK_STATUSES as string[]).includes(t.status),
    );
    if (conflicting) {
      throw new Error("You already have an active trip — finish it before starting another.");
    }
  };

  const notify = (target: TripActionTarget, messageType: string) => {
    const body = target.isDailyRide
      ? { daily_ride_id: target.tripIds[0], message_type: messageType }
      : { trip_id: target.tripIds[0], message_type: messageType };
    callFunction("notifyTripCompleted", body).catch(() => {});
  };

  const startDriving = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      await assertNoConflictingTrip(target);
      await updateAll(target, { status: "in_the_way" });
      notify(target, "in_the_way");
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.success("Started driving — redirecting to dashboard");
      navigate("/home");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to start driving");
    },
  });

  const markArrived = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      await updateAll(target, { status: "ready_for_checkin" });
      notify(target, "ready_for_checkin");
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.success("Marked as arrived — waiting for check-in");
    },
  });

  const arrivedAtDestination = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      // Turnaround trips still need their return leg (Start Return Trip /
      // return checkout) before they're truly done, so they keep the
      // existing ready_for_checkout handoff. A one-way trip has nothing
      // left to do once the driver arrives, so it completes immediately
      // instead of waiting on a parent-app confirmation or NFC checkout tap.
      if (target.isTurnaround) {
        await updateAll(target, { status: "ready_for_checkout" });
        notify(target, "ready_for_checkout");
        return;
      }
      const now = new Date().toISOString();
      await updateAll(target, { status: "completed", completed_at: now });
      notify(target, "arrived");
    },
    onSuccess: (_data, target) => {
      invalidateTrips(queryClient);
      toast.success(target.isTurnaround ? "Marked arrived at destination" : "Trip completed");
    },
  });

  const reportEmergency = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      await updateAll(target, { status: "emergency" });
      notify(target, "emergency");
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.error("Emergency reported! Admin has been notified.");
    },
  });

  const startReturnTrip = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      await updateAll(target, {
        return_status: "started",
        return_started_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.success("Return trip started");
    },
  });

  const forceStart = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      const now = new Date().toISOString();
      await updateAll(target, {
        status: "active",
        started_at: now,
        force_started: true,
        force_started_at: now,
        force_started_by: user?.id,
      });
      notify(target, "active");
      await callFunction("notifyAdmins", {
        trip_id: target.tripIds[0],
        message_type: "force_start",
        message: `⚠️ Force Start: ${user?.full_name ?? "A driver"} bypassed NFC check-in on trip. Trip is now active.`,
      }).catch(() => {});
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.warning("Trip force-started — admin & parent notified");
    },
  });

  const forceEnd = useMutation({
    mutationFn: async (target: TripActionTarget) => {
      const now = new Date().toISOString();
      await updateAll(target, {
        status: "completed",
        completed_at: now,
        force_completed: true,
        force_completed_at: now,
        force_completed_by: user?.id,
      });
      notify(target, "arrived");
      await callFunction("notifyAdmins", {
        trip_id: target.tripIds[0],
        message_type: "force_end",
        message: `⚠️ Force End: ${user?.full_name ?? "A driver"} bypassed NFC checkout on trip. Trip is now completed.`,
      }).catch(() => {});
    },
    onSuccess: () => {
      invalidateTrips(queryClient);
      toast.success("Trip force-ended — admin & parent notified");
    },
  });

  const confirmDailyRide = useMutation({
    mutationFn: async ({
      rideId,
      status,
      today,
    }: {
      rideId: string;
      status: "confirmed" | "declined";
      today: string;
    }) => {
      await DailyRideEntity.update(rideId, {
        driver_confirmation_status: status,
        driver_confirmed_for_date: today,
      });
    },
    onSuccess: (_data, vars) => {
      invalidateTrips(queryClient);
      toast[vars.status === "confirmed" ? "success" : "info"](
        vars.status === "confirmed" ? "You're confirmed for today's ride" : "Marked as unavailable today",
      );
    },
  });

  return {
    startDriving,
    markArrived,
    arrivedAtDestination,
    reportEmergency,
    startReturnTrip,
    forceStart,
    forceEnd,
    confirmDailyRide,
  };
}

export function openDirections(lat?: number, lng?: number, address?: string) {
  const dest = lat && lng ? `${lat},${lng}` : address ? encodeURIComponent(address) : "";
  if (!dest) return;
  window.open(`https://www.google.com/maps/dir/?api=1&destination=${dest}`, "_blank");
}
