import { Bell } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { useNotifications } from "@/hooks/useNotifications";
import { TripRequestItem } from "@/components/trips/TripRequestItem";

export function NotificationBell() {
  const { notifications, unreadCount, markRead, acceptTripRequest, declineTripRequest } =
    useNotifications();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-h-96 overflow-y-auto p-2">
        {notifications.length === 0 ? (
          <p className="p-4 text-center text-sm text-muted-foreground">No new trip requests</p>
        ) : (
          <div className="flex flex-col gap-2">
            {notifications.map((n) =>
              n.message_type === "trip_available" ? (
                <TripRequestItem
                  key={n.id}
                  notification={n}
                  onAccept={acceptTripRequest}
                  onDecline={declineTripRequest}
                />
              ) : (
                <div key={n.id} className="rounded-md border border-border p-3">
                  <p className="text-sm">{n.message}</p>
                  <button
                    className="mt-1 text-xs font-medium text-primary"
                    onClick={() => markRead(n.id)}
                  >
                    Dismiss
                  </button>
                </div>
              ),
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
