import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, CheckCircle2, Car } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { TripCard } from "@/components/trips/TripCard";
import { DailyRideCard } from "@/components/trips/DailyRideCard";
import { useDriverTrips, useDriverDailyRides } from "@/hooks/useTrips";
import { useBackgroundLocationTracking } from "@/hooks/useBackgroundLocationTracking";
import { groupTrips } from "@/lib/groupTrips";
import { ACTIVE_TRIP_STATUSES } from "@/lib/statusMeta";

const UPCOMING_STATUSES = ["pending_payment", "scheduled", "assigned", ...ACTIVE_TRIP_STATUSES];

export default function DriverTrips() {
  const navigate = useNavigate();
  const { trips, isLoading } = useDriverTrips();
  const { dailyRides } = useDriverDailyRides();

  const upcomingTrips = useMemo(
    () => trips.filter((t) => (UPCOMING_STATUSES as string[]).includes(t.status)),
    [trips],
  );
  const pastTrips = useMemo(
    () => trips.filter((t) => t.status === "completed" || t.status === "cancelled"),
    [trips],
  );

  const liveTripIds = useMemo(
    () => trips.filter((t) => (ACTIVE_TRIP_STATUSES as string[]).includes(t.status)).map((t) => t.id),
    [trips],
  );
  useBackgroundLocationTracking(liveTripIds);

  const upcomingGroups = useMemo(() => groupTrips(upcomingTrips), [upcomingTrips]);
  const pastGroups = useMemo(() => groupTrips(pastTrips), [pastTrips]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold">My Trips</h1>
        <p className="text-sm text-muted-foreground">Manage assigned trips</p>
      </div>

      <Tabs defaultValue="upcoming">
        <TabsList>
          <TabsTrigger value="upcoming">
            <Clock className="h-4 w-4" /> Upcoming ({upcomingGroups.length + dailyRides.length})
          </TabsTrigger>
          <TabsTrigger value="past">
            <CheckCircle2 className="h-4 w-4" /> Past ({pastGroups.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-3">
          {!isLoading && upcomingGroups.length === 0 && dailyRides.length === 0 ? (
            <EmptyState label="No upcoming trips" />
          ) : (
            <>
              {dailyRides.map((ride) => (
                <DailyRideCard key={ride.id} ride={ride} />
              ))}
              {upcomingGroups.map((view) => (
                <TripCard
                  key={view.groupId}
                  view={view}
                  onClick={() => navigate(`/trip/${view.primaryTrip.id}`)}
                />
              ))}
            </>
          )}
        </TabsContent>

        <TabsContent value="past" className="space-y-3">
          {!isLoading && pastGroups.length === 0 ? (
            <EmptyState label="No past trips" />
          ) : (
            pastGroups.map((view) => (
              <TripCard
                key={view.groupId}
                view={view}
                onClick={() => navigate(`/trip/${view.primaryTrip.id}`)}
              />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmptyState({ label }: { label: string }) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <Car className="h-10 w-10 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
