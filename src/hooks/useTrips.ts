import { useQuery } from "@tanstack/react-query";
import { TripEntity, DailyRideEntity } from "@/api/entities";
import { useAuth } from "@/hooks/useAuth";
import { ACTIVE_TRIP_STATUSES } from "@/lib/statusMeta";

export function useDriverTrips() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["trips", "driver", user?.id],
    queryFn: () => TripEntity.list({ driver_id: user!.id }, { sort: "-scheduled_date", limit: 200 }),
    enabled: !!user?.id,
    refetchInterval: (q) => {
      const trips = q.state.data ?? [];
      const hasLive = trips.some((t) => (ACTIVE_TRIP_STATUSES as string[]).includes(t.status));
      return hasLive ? 10_000 : 30_000;
    },
  });

  return {
    trips: query.data ?? [],
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}

export function useDriverDailyRides() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["daily-rides", "driver", user?.id],
    queryFn: () => DailyRideEntity.list({ driver_id: user!.id }, { limit: 100 }),
    enabled: !!user?.id,
    refetchInterval: 30_000,
  });

  return {
    // Upcoming tab shows active/paused recurring rides, per spec 7.2.
    dailyRides: (query.data ?? []).filter((r) => r.status === "active" || r.status === "paused"),
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
