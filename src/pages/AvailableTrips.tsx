import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Zap, ShieldOff, AlertCircle, CalendarClock, Car, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { TripCard } from "@/components/trips/TripCard";
import { useAuth } from "@/hooks/useAuth";
import { useDriverTrips } from "@/hooks/useTrips";
import { useTripBufferMinutes } from "@/hooks/useAppSettings";
import { TripEntity } from "@/api/entities";
import { callFunction } from "@/api/base44";
import { updateProfile } from "@/api/auth";
import { groupTrips } from "@/lib/groupTrips";
import { conflictsWithAny } from "@/lib/overlap";
import { ACTIVE_TRIP_STATUSES } from "@/lib/statusMeta";
import type { Trip } from "@/types";

const ONE_HOUR_MS = 60 * 60_000;

export default function AvailableTrips() {
  const { user, refreshUser } = useAuth();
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

  async function handleGoOnDuty(checked: boolean) {
    try {
      await updateProfile({ is_on_duty: checked });
      await refreshUser();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update duty status");
    }
  }

  async function handleAccept(tripIds: string[]) {
    const candidate = qualifying.find((t) => tripIds.includes(t.id));
    if (candidate && conflictsWithAny(candidate, myActiveOrUpcoming, bufferMinutes)) {
      toast.error("This trip now conflicts with your schedule");
      return;
    }
    try {
      await callFunction("acceptTrip", { trip_ids: tripIds });
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      toast.success("Trip accepted — heading to pickup!");
      navigate("/home");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept trip");
    }
  }

  if (!user?.is_on_duty) {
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
                  onClick={() => handleAccept(view.trip_ids)}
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
