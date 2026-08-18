import { Navigation } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { LiveTripMap } from "./LiveTripMap";
import type { Trip } from "@/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  childLabel?: string;
}

export function DriverMapModal({ open, onOpenChange, trip, childLabel }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Navigation className="h-5 w-5" /> Live Driver Location
          </DialogTitle>
          <DialogDescription>{childLabel ? `${childLabel}'s trip` : "Trip in progress"}</DialogDescription>
        </DialogHeader>

        <LiveTripMap trip={trip} height={360} />
      </DialogContent>
    </Dialog>
  );
}
