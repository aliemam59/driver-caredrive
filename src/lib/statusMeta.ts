import type { LucideIcon } from "lucide-react";
import {
  CreditCard,
  Calendar,
  Navigation,
  LogIn,
  Car,
  AlertOctagon,
  LogOut,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import type { Trip } from "@/types";
import { tripChildIds } from "@/types";

export type TripStatus =
  | "pending_payment"
  | "scheduled"
  | "assigned"
  | "in_the_way"
  | "ready_for_checkin"
  | "active"
  | "emergency"
  | "ready_for_checkout"
  | "completed"
  | "cancelled";

export const LIVE_STATUSES: TripStatus[] = [
  "in_the_way",
  "ready_for_checkin",
  "active",
  "emergency",
  "ready_for_checkout",
];

export const ACTIVE_TRIP_STATUSES: TripStatus[] = [
  "in_the_way",
  "ready_for_checkin",
  "active",
  "emergency",
  "ready_for_checkout",
];

/**
 * Spec AC8.1 — a driver may not accept/start another trip while one is
 * already anywhere between Accepted and Child offboarding. Client-side
 * (advisory) guard only; see plan notes on server-side enforcement.
 */
export const ONE_TRIP_LOCK_STATUSES: TripStatus[] = ["scheduled", "assigned", ...ACTIVE_TRIP_STATUSES];

interface StatusMeta {
  label: string;
  className: string;
  icon: LucideIcon;
}

export const STATUS_META: Record<TripStatus, StatusMeta> = {
  pending_payment: {
    label: "Pending Payment",
    className: "bg-amber-100 text-amber-700 border-amber-200",
    icon: CreditCard,
  },
  scheduled: {
    label: "Scheduled",
    className: "bg-blue-100 text-blue-700 border-blue-200",
    icon: Calendar,
  },
  assigned: {
    label: "Scheduled",
    className: "bg-blue-100 text-blue-700 border-blue-200",
    icon: Calendar,
  },
  in_the_way: {
    label: "On The Way",
    className: "bg-sky-100 text-sky-700 border-sky-200",
    icon: Navigation,
  },
  ready_for_checkin: {
    label: "Ready for Check-In",
    className: "bg-violet-100 text-violet-700 border-violet-200",
    icon: LogIn,
  },
  active: {
    label: "Active",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: Car,
  },
  emergency: {
    label: "Emergency",
    className: "bg-red-100 text-red-700 border-red-200",
    icon: AlertOctagon,
  },
  ready_for_checkout: {
    label: "Ready for Check-Out",
    className: "bg-purple-100 text-purple-700 border-purple-200",
    icon: LogOut,
  },
  completed: {
    label: "Completed",
    className: "bg-emerald-100 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-gray-100 text-gray-600 border-gray-200",
    icon: XCircle,
  },
};

export function isLiveStatus(status: string): boolean {
  return (LIVE_STATUSES as string[]).includes(status);
}

const PICKUP_PHASE_STATUSES: TripStatus[] = [
  "pending_payment",
  "scheduled",
  "assigned",
  "in_the_way",
  "ready_for_checkin",
];

export interface NextStop {
  label: "Pickup" | "Destination";
  lat?: number;
  lng?: number;
  address?: string;
}

/**
 * Trip mapping PDF's "Next stop" — pickup while heading there / checking
 * children in, destination from `active` onward. `emergency` inherits
 * whichever leg was in progress via NFC progress, same as
 * TripActionsPanel's `effectiveStage`.
 */
export function getNextStop(trip: Trip): NextStop {
  const stillHeadingToPickup =
    (PICKUP_PHASE_STATUSES as string[]).includes(trip.status) ||
    (trip.status === "emergency" && !trip.nfc_checked_in);

  if (stillHeadingToPickup) {
    return { label: "Pickup", lat: trip.pickup_lat, lng: trip.pickup_lng, address: trip.pickup_address };
  }
  return { label: "Destination", lat: trip.dropoff_lat, lng: trip.dropoff_lng, address: trip.dropoff_address };
}

export type StudentStatus = "Waiting" | "Onboard" | "Dropped Off";

/** Derived from existing NFC flags — spec 2's "Student status", no new field. */
export function getStudentStatus(trip: Trip): StudentStatus {
  if (trip.nfc_checked_out) return "Dropped Off";
  if (trip.nfc_checked_in) return "Onboard";
  return "Waiting";
}

/**
 * Plain-language status (AC2.1/AC2.2), including the PDF's "Child
 * onboarding"/"Child offboarding" sub-labels — derived from in-progress NFC
 * scan counts while the persisted `status` is still ready_for_checkin /
 * ready_for_checkout, mirroring NfcScannerDialog's own progress tracking.
 */
export function getPlainStatusLabel(trip: Trip): string {
  const totalChildren = tripChildIds(trip).length || 1;
  const scannedIn = trip.nfc_checked_in_ids?.length ?? 0;

  if (trip.status === "ready_for_checkin" && scannedIn > 0 && scannedIn < totalChildren) {
    return `Child Onboarding (${scannedIn}/${totalChildren})`;
  }
  if (trip.status === "ready_for_checkout" && trip.nfc_checked_in && !trip.nfc_checked_out) {
    return "Child Offboarding";
  }
  return STATUS_META[trip.status]?.label ?? trip.status;
}
