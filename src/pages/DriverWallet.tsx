import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Banknote, Clock, Wallet as WalletIcon, CalendarClock, ArrowDownCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDriverWallet } from "@/hooks/useWallet";
import { WalletTransactionEntity } from "@/api/entities";

export default function DriverWallet() {
  const { wallet, isLoading } = useDriverWallet();

  const txQuery = useQuery({
    queryKey: ["wallet-transactions", wallet?.id],
    queryFn: () =>
      WalletTransactionEntity.list({ wallet_id: wallet!.id }, { sort: "-created_date", limit: 20 }),
    enabled: !!wallet?.id,
  });
  const transactions = txQuery.data ?? [];

  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-bold">Driver Wallet</h1>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="bg-gradient-to-br from-secondary to-secondary/60 border-secondary">
          <CardContent className="flex flex-col gap-1 p-4">
            <Banknote className="h-5 w-5 text-secondary-foreground" />
            <span className="text-2xl font-bold">
              {isLoading ? "…" : Math.round(wallet?.balance ?? 0)} EGP
            </span>
            <span className="text-xs text-secondary-foreground/70">Available</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <Clock className="h-5 w-5 text-amber-600" />
            <span className="text-2xl font-bold">
              {isLoading ? "…" : Math.round(wallet?.pending_amount ?? 0)} EGP
            </span>
            <span className="text-xs text-muted-foreground">Pending Review</span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col gap-1 p-4">
            <WalletIcon className="h-5 w-5 text-blue-600" />
            <span className="text-2xl font-bold">
              {isLoading ? "…" : Math.round(wallet?.total_earned ?? 0)} EGP
            </span>
            <span className="text-xs text-muted-foreground">Total Earned</span>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-secondary/40 border-secondary">
        <CardContent className="flex items-start gap-3 p-4">
          <CalendarClock className="h-5 w-5 shrink-0 text-secondary-foreground" />
          <div>
            <p className="font-semibold">Payout Schedule</p>
            <p className="text-sm text-muted-foreground">
              Payouts are processed by the CareDrive team on a regular schedule.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaction History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {transactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
          ) : (
            transactions.map((tx) => (
              <div key={tx.id} className="flex items-center gap-3 border-b border-border py-3 last:border-0">
                <ArrowDownCircle className="h-8 w-8 shrink-0 rounded-full bg-emerald-100 p-1.5 text-emerald-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{tx.description || tx.type}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.created_date ? format(new Date(tx.created_date), "MMM d, h:mm a") : ""}
                  </p>
                </div>
                <span className="font-bold text-emerald-600">+{tx.amount} EGP</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
