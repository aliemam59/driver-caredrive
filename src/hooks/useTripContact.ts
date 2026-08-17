import { useQuery } from "@tanstack/react-query";
import { callFunction } from "@/api/base44";

export function useTripContact(tripId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["trip-contact", tripId],
    queryFn: () => callFunction<{ phone: string; name: string }>("getTripContact", { trip_id: tripId }),
    enabled: enabled && !!tripId,
    staleTime: 5 * 60_000,
    retry: false,
  });
}
