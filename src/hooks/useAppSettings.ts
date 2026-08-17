import { useQuery } from "@tanstack/react-query";
import { entity } from "@/api/base44";

interface AppSetting {
  id: string;
  key: string;
  value: unknown;
}

const AppSettingsEntity = entity<AppSetting>("AppSettings");

const DEFAULT_TRIP_BUFFER_MINUTES = 15;

export function useTripBufferMinutes(): number {
  const query = useQuery({
    queryKey: ["app-settings", "trip_buffer_minutes"],
    queryFn: async () => {
      const rows = await AppSettingsEntity.list({ key: "trip_buffer_minutes" }, { limit: 1 });
      const raw = rows[0]?.value;
      const parsed = typeof raw === "number" ? raw : Number(raw);
      return Number.isFinite(parsed) ? parsed : DEFAULT_TRIP_BUFFER_MINUTES;
    },
    staleTime: 5 * 60_000,
  });

  return query.data ?? DEFAULT_TRIP_BUFFER_MINUTES;
}
