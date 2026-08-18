import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useDriverTrips } from "@/hooks/useTrips";
import { useTripBufferMinutes } from "@/hooks/useAppSettings";
import { TripEntity } from "@/api/entities";
import { callFunction } from "@/api/base44";
import { groupTrips } from "@/lib/groupTrips";
import { conflictsWithAny } from "@/lib/overlap";
import { ACTIVE_TRIP_STATUSES } from "@/lib/statusMeta";

const ONE_HOUR_MS = 60 * 60_000;

/**
 * Shared between the dedicated "Available Trips" page and the Home
 * dashboard's trip cards — same unassigned-trips-within-the-hour query,
 * conflict filtering, and accept mutation, one source of truth for both.
 */
export function useAvailableTrips() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const bufferMinutes = useTripBufferMinutes();
  const { trips: myTrips } = useDriverTrips();

  const availableQuery = useQuery({
    queryKey: ["trips", "available"],
    queryFn: async () => {
      const rows = await TripEntity.list({ status: "scheduled" }, { sort: "scheduled_date", limit: 200 });
      return rows.filter((t) => !t.driver_id);
    },
    enabled: !!user?.is_on_duty,
    refetchInterval: 30_000,
  });

  const now = Date.now();

  const withinNextHour = useMemo(() => {
    return (availableQuery.data ?? []).filter((t) => {
      if (!t.scheduled_date || !t.scheduled_time) return false;
      const start = new Date(`${t.scheduled_date}T${t.scheduled_time}:00`).getTime();
      return start >= now && start <= now + ONE_HOUR_MS;
    });
  }, [availableQuery.data, now]);

  const myActiveOrUpcoming = useMemo(
    () =>
      myTrips.filter((t) =>
        (["scheduled", "assigned", ...ACTIVE_TRIP_STATUSES] as string[]).includes(t.status),
      ),
    [myTrips],
  );

  const { qualifying, hiddenCount } = useMemo(() => {
    let hidden = 0;
    const qualified = withinNextHour.filter((t) => {
      const conflicts = conflictsWithAny(t, myActiveOrUpcoming, bufferMinutes);
      if (conflicts) hidden += 1;
      return !conflicts;
    });
    return { qualifying: qualified, hiddenCount: hidden };
  }, [withinNextHour, myActiveOrUpcoming, bufferMinutes]);

  const hasActiveTrip = myTrips.some((t) => (ACTIVE_TRIP_STATUSES as string[]).includes(t.status));
  const hasUpcomingSoon = myTrips.some((t) => {
    if (t.status !== "scheduled" && t.status !== "assigned") return false;
    if (!t.scheduled_date || !t.scheduled_time) return false;
    const start = new Date(`${t.scheduled_date}T${t.scheduled_time}:00`).getTime();
    return start >= now && start <= now + ONE_HOUR_MS;
  });

  const groups = useMemo(() => groupTrips(qualifying), [qualifying]);

  const acceptMutation = useMutation({
    mutationFn: async (tripIds: string[]) => {
      const candidate = qualifying.find((t) => tripIds.includes(t.id));
      if (candidate && conflictsWithAny(candidate, myActiveOrUpcoming, bufferMinutes)) {
        throw new Error("This trip now conflicts with your schedule");
      }
      await callFunction("acceptTrip", { trip_ids: tripIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      toast.success("Trip accepted — heading to pickup!");
      navigate("/home");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to accept trip");
    },
  });

  return {
    isOnDuty: !!user?.is_on_duty,
    isLoading: availableQuery.isLoading,
    bufferMinutes,
    hiddenCount,
    hasActiveTrip,
    hasUpcomingSoon,
    groups,
    acceptTrip: acceptMutation.mutate,
    isAccepting: acceptMutation.isPending,
    acceptingTripIds: acceptMutation.variables,
  };
}
