import { CheckCircle2, XCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import type { Notification } from "@/types";

interface Props {
  notification: Notification;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}

export function TripRequestItem({ notification, onAccept, onDecline }: Props) {
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-sm font-semibold">New Trip Available</p>
      <p className="whitespace-pre-line text-sm text-muted-foreground">{notification.message}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {notification.created_date
          ? formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })
          : ""}
      </p>
      <div className="mt-2 flex gap-2">
        <Button size="sm" variant="success" className="flex-1" onClick={() => onAccept(notification.id)}>
          <CheckCircle2 className="h-4 w-4" /> Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="flex-1"
          onClick={() => onDecline(notification.id)}
        >
          <XCircle className="h-4 w-4" /> Decline
        </Button>
      </div>
    </div>
  );
}
