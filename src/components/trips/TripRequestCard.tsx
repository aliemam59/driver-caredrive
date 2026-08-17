import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TripRequestItem } from "./TripRequestItem";
import { useNotifications } from "@/hooks/useNotifications";

export function TripRequestCard() {
  const { notifications, acceptTripRequest, declineTripRequest } = useNotifications();
  const tripRequests = notifications.filter((n) => n.message_type === "trip_available");

  if (tripRequests.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Trip Requests</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {tripRequests.map((n) => (
          <TripRequestItem
            key={n.id}
            notification={n}
            onAccept={acceptTripRequest}
            onDecline={declineTripRequest}
          />
        ))}
      </CardContent>
    </Card>
  );
}
