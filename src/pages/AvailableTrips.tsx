import { toast } from "sonner";
import { Zap, ShieldOff, AlertCircle, CalendarClock, Car, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TripCard } from "@/components/trips/TripCard";
import { useAuth } from "@/hooks/useAuth";
import { useAvailableTrips } from "@/hooks/useAvailableTrips";
import { updateProfile } from "@/api/auth";

export default function AvailableTrips() {
  const { user, refreshUser } = useAuth();
  const {
    isOnDuty,
    bufferMinutes,
    hiddenCount,
    hasActiveTrip,
    hasUpcomingSoon,
    groups,
    acceptTrip,
    isAccepting,
    acceptingTripIds,
  } = useAvailableTrips();

  async function handleGoOnDuty(checked: boolean) {
    try {
      await updateProfile({ is_on_duty: checked });
      await refreshUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update duty status");
    }
  }

  if (!isOnDuty) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-8 text-center">
        <ShieldOff className="h-10 w-10 text-amber-600" />
        <p className="font-semibold text-amber-900">You are currently off duty</p>
        <p className="text-sm text-amber-700">
          Switch on duty to start seeing and accepting available trips.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="text-sm font-medium">Go On Duty</span>
          <Switch checked={!!user?.is_on_duty} onCheckedChange={handleGoOnDuty} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <Zap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-heading text-2xl font-bold">Available Now</h1>
          <p className="text-sm text-muted-foreground">Unassigned trips starting within the next hour</p>
        </div>
      </div>

      <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
        Overlap check includes a <strong>{bufferMinutes}-min buffer</strong> between trips.
      </p>

      {hiddenCount > 0 && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-700">
          {hiddenCount} trip{hiddenCount > 1 ? "s" : ""} hidden due to scheduling conflicts with your
          existing rides.
        </p>
      )}

      {hasActiveTrip ? (
        <BlockedState
          icon={AlertCircle}
          color="text-blue-600"
          title="You have an active trip in progress"
          subtitle="New trips will appear here once your current ride is completed."
        />
      ) : hasUpcomingSoon ? (
        <BlockedState
          icon={CalendarClock}
          color="text-purple-600"
          title="You have a scheduled trip coming up soon"
          subtitle="No new trips can be accepted until your upcoming ride begins."
        />
      ) : groups.length === 0 ? (
        <BlockedState
          icon={Car}
          color="text-muted-foreground"
          title="No trips available right now"
          subtitle="Check back soon — new rides appear here automatically."
        />
      ) : (
        <div className="space-y-3">
          {groups.map((view) => (
            <div key={view.groupId} className="relative">
              <TripCard view={{ ...view, status: "scheduled" }} hideActions />
              <div className="px-4 pb-4">
                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700"
                  disabled={isAccepting && acceptingTripIds === view.trip_ids}
                  onClick={() => acceptTrip(view.trip_ids)}
                >
                  <CheckCircle2 className="h-4 w-4" /> Accept Trip
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function BlockedState({
  icon: Icon,
  color,
  title,
  subtitle,
}: {
  icon: typeof AlertCircle;
  color: string;
  title: string;
  subtitle: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <Icon className={`h-10 w-10 ${color}`} />
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
}
