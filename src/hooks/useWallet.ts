import { useQuery } from "@tanstack/react-query";
import { WalletEntity } from "@/api/entities";
import { useAuth } from "@/hooks/useAuth";

export function useDriverWallet() {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ["wallet", user?.id],
    queryFn: async () => {
      const rows = await WalletEntity.list(
        { user_id: user!.id, wallet_type: "driver_earnings" },
        { limit: 1 },
      );
      if (rows[0]) return rows[0];
      return WalletEntity.create({
        user_id: user!.id,
        wallet_type: "driver_earnings",
        balance: 0,
        total_earned: 0,
        total_spent: 0,
        pending_amount: 0,
      });
    },
    enabled: !!user?.id,
    staleTime: 15_000,
  });

  return {
    wallet: query.data,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
