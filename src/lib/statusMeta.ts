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
