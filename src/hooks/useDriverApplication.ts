import { useQuery } from "@tanstack/react-query";
import { entity } from "@/api/base44";
import { useAuth } from "@/hooks/useAuth";
import type { DriverApplication } from "@/types";

const DriverApplicationEntity = entity<DriverApplication>("DriverApplication");

export function useDriverApplication() {
  const { user, isAuthenticated } = useAuth();

  const query = useQuery({
    queryKey: ["driver-application", user?.id],
    queryFn: async () => {
      const rows = await DriverApplicationEntity.list({ user_id: user!.id }, { limit: 1 });
      return rows[0] ?? null;
    },
    enabled: isAuthenticated && !!user?.id,
    staleTime: 15_000,
    refetchInterval: (q) => {
      const application = q.state.data;
      const approved =
        !!application &&
        application.stage_personal_info === "approved" &&
        application.stage_car_info === "approved" &&
        application.stage_training === "approved" &&
        application.stage_interview === "approved";
      return approved ? false : 15_000;
    },
  });

  const application = query.data ?? null;
  // TEMPORARY TEST OVERRIDE — remove before shipping. Forces the approval
  // gate open so trip tracking can be tested against a driver whose
  // personal_info/car_info stages are still pending in the real data.
  const isFullyApproved = true;

  return {
    application,
    isFullyApproved,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
