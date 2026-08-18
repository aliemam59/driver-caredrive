import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Car, CheckCircle2, Wallet, Clock, FileText } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PullToRefresh } from "@/components/PullToRefresh";
import { TripCard } from "@/components/trips/TripCard";
import { TripRequestCard } from "@/components/trips/TripRequestCard";
import { AvailableTripCard } from "@/components/trips/AvailableTripCard";
import { useAuth } from "@/hooks/useAuth";
import { useDriverApplication } from "@/hooks/useDriverApplication";
import { useDriverTrips } from "@/hooks/useTrips";
import { useDriverWallet } from "@/hooks/useWallet";
import { useGeoBroadcast } from "@/hooks/useGeoBroadcast";
import { useAvailableTrips } from "@/hooks/useAvailableTrips";
import { useCurrentPosition } from "@/hooks/useCurrentPosition";
import { updateProfile } from "@/api/auth";
import { groupTrips } from "@/lib/groupTrips";
import { ACTIVE_TRIP_STATUSES } from "@/lib/statusMeta";
import { haversineKm } from "@/lib/geo";
import { cn } from "@/lib/utils";

export default function DriverHome() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const {
    application,
    isFullyApproved,
    isLoading: appLoading,
    refetch: refetchApplication,
  } = useDriverApplication();
  const { trips, isLoading: tripsLoading, refetch: refetchTrips } = useDriverTrips();
  const { wallet, isLoading: walletLoading, refetch: refetchWallet } = useDriverWallet();
  const {
    groups: availableGroups,
    hasActiveTrip,
    hasUpcomingSoon,
    acceptTrip,
    isAccepting,
    acceptingTripIds,
  } = useAvailableTrips();

  const activeTrips = useMemo(
    () => trips.filter((t) => (ACTIVE_TRIP_STATUSES as string[]).includes(t.status)),
    [trips],
  );
  const completedTrips = useMemo(
    () => trips.filter((t) => t.status === "completed").slice(0, 10),
    [trips],
  );

  useGeoBroadcast(activeTrips.map((t) => t.id));

  const activeGroups = useMemo(() => groupTrips(activeTrips), [activeTrips]);

  const showAvailableTrips =
    isFullyApproved && !hasActiveTrip && !hasUpcomingSoon && availableGroups.length > 0;
  const driverPos = useCurrentPosition(showAvailableTrips);
  const vehicleLabel = application?.car_make
    ? [application.car_make, application.car_model].filter(Boolean).join(" ") +
      (application.car_plate ? ` · ${application.car_plate}` : "")
    : undefined;

  async function handleDutyToggle(checked: boolean) {
    try {
      await updateProfile({ is_on_duty: checked });
      await refreshUser();
      toast.success(checked ? "You are now On Duty" : "You are now Off Duty");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update duty status");
    }
  }

  async function handleRefresh() {
    await Promise.all([
      refetchTrips(),
      refetchWallet(),
      refetchApplication(),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  }

  const firstName = (user?.full_name || user?.email || "Driver").split(" ")[0];

  return (
    <PullToRefresh onRefresh={handleRefresh}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-2xl font-bold">Welcome back, {firstName}</h1>
            <p className="text-sm text-muted-foreground">Your driver dashboard</p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                user?.is_on_duty ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  user?.is_on_duty ? "bg-emerald-500" : "bg-muted-foreground",
                )}
              />
              {user?.is_on_duty ? "On Duty" : "Off Duty"}
            </span>
            <Switch checked={!!user?.is_on_duty} onCheckedChange={handleDutyToggle} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={Car} color="text-blue-600" label="Active Trips" value={activeTrips.length} />
          <StatCard icon={CheckCircle2} color="text-emerald-600" label="Completed" value={completedTrips.length} />
          <StatCard
            icon={Wallet}
            color="text-amber-600"
            label="Earnings"
            value={walletLoading ? "…" : Math.round(wallet?.balance ?? 0)}
          />
          <StatCard
            icon={Clock}
            color="text-purple-600"
            label="Pending EGP"
            value={walletLoading ? "…" : Math.round(wallet?.pending_amount ?? 0)}
          />
        </div>

        {!appLoading && !isFullyApproved && (
          <Card className="border-amber-200 bg-amber-50">
            <CardContent className="flex items-center gap-4 p-4">
              <FileText className="h-8 w-8 shrink-0 text-amber-600" />
              <div className="flex-1">
                <p className="font-semibold text-amber-900">Application under review</p>
                <p className="text-sm text-amber-700">
                  You can start accepting and driving trips once your application is fully approved
                  by our team.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => navigate("/driver-apply")}>
                View my application
              </Button>
            </CardContent>
          </Card>
        )}

        {isFullyApproved && <TripRequestCard />}

        {showAvailableTrips && (
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Open for pickup
              </p>
              <h2 className="font-heading text-lg font-bold">Available Trips</h2>
            </div>
            {availableGroups.map((view) => {
              const pickup = view.primaryTrip;
              const distanceKm =
                driverPos && typeof pickup.pickup_lat === "number" && typeof pickup.pickup_lng === "number"
                  ? haversineKm(driverPos.lat, driverPos.lng, pickup.pickup_lat, pickup.pickup_lng)
                  : null;
              return (
                <AvailableTripCard
                  key={view.groupId}
                  view={view}
                  distanceKm={distanceKm}
                  vehicleLabel={vehicleLabel}
                  isAccepting={isAccepting && acceptingTripIds === view.trip_ids}
                  onAccept={() => acceptTrip(view.trip_ids)}
                />
              );
            })}
          </div>
        )}

        {isFullyApproved && !tripsLoading && activeGroups.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-heading text-lg font-bold">Active Trips</h2>
            {activeGroups.map((view) => (
              <TripCard key={view.groupId} view={view} onClick={() => navigate(`/trip/${view.primaryTrip.id}`)} />
            ))}
          </div>
        )}

        {isFullyApproved && !tripsLoading && activeGroups.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
              <Car className="h-10 w-10 text-muted-foreground/50" />
              <p className="font-medium">No active trips yet</p>
              <p className="text-sm text-muted-foreground">
                You'll be notified when a trip is assigned to you.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </PullToRefresh>
  );
}

function StatCard({
  icon: Icon,
  color,
  label,
  value,
}: {
  icon: typeof Car;
  color: string;
  label: string;
  value: string | number;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-1 p-4">
        <Icon className={cn("h-5 w-5", color)} />
        <span className="text-xl font-bold">{value}</span>
        <span className="text-xs text-muted-foreground">{label}</span>
      </CardContent>
    </Card>
  );
}
