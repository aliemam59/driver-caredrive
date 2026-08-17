import type { Trip } from "@/types";
import { tripChildIds, tripChildNames } from "@/types";

/**
 * Ports src/lib/groupTrips.js's grouping/precedence rules (spec section 8 /
 * 7.9): trips sharing a `group_id` collapse into one aggregate view; trips
 * without one become singleton groups. The aggregate status is the
 * lowest-progress non-cancelled status among the group, EXCEPT `emergency`
 * always wins regardless of rank.
 */
const STATUS_RANK: Record<string, number> = {
  pending_payment: 0,
  scheduled: 1,
  assigned: 1,
  in_the_way: 2,
  ready_for_checkin: 3,
  active: 4,
  ready_for_checkout: 5,
  completed: 6,
  cancelled: 100,
};

const RETURN_STATUS_RANK: Record<string, number> = {
  pending: 0,
  started: 1,
  completed: 2,
};

export interface TripGroupView {
  groupId: string;
  isGroup: boolean;
  trips: Trip[];
  primaryTrip: Trip;
  childNames: string[];
  childCount: number;
  status: Trip["status"];
  return_status?: Trip["return_status"];
  nfc_checked_in: boolean;
  nfc_checked_out: boolean;
  nfc_return_checked_in: boolean;
  nfc_return_checked_out: boolean;
  totalPrice: number;
  trip_ids: string[];
}

function aggregateStatus(trips: Trip[]): Trip["status"] {
  if (trips.some((t) => t.status === "emergency")) return "emergency";
  const nonCancelled = trips.filter((t) => t.status !== "cancelled");
  const pool = nonCancelled.length > 0 ? nonCancelled : trips;
  return pool.reduce((lowest, t) => {
    const rank = STATUS_RANK[t.status] ?? 50;
    const lowestRank = STATUS_RANK[lowest] ?? 50;
    return rank < lowestRank ? t.status : lowest;
  }, pool[0].status);
}

function aggregateReturnStatus(trips: Trip[]): Trip["return_status"] | undefined {
  const withReturn = trips.filter((t) => t.return_status);
  if (withReturn.length === 0) return undefined;
  return withReturn.reduce((lowest, t) => {
    const rank = RETURN_STATUS_RANK[t.return_status!] ?? 0;
    const lowestRank = RETURN_STATUS_RANK[lowest!] ?? 0;
    return rank < lowestRank ? t.return_status : lowest;
  }, withReturn[0].return_status);
}

export function groupTrips(trips: Trip[]): TripGroupView[] {
  const groups = new Map<string, Trip[]>();
  const singles: Trip[] = [];

  for (const trip of trips) {
    if (trip.group_id) {
      const list = groups.get(trip.group_id) ?? [];
      list.push(trip);
      groups.set(trip.group_id, list);
    } else {
      singles.push(trip);
    }
  }

  const views: TripGroupView[] = [];

  for (const [groupId, groupTripsArr] of groups) {
    const childNames = groupTripsArr.flatMap(tripChildNames);
    views.push({
      groupId,
      isGroup: groupTripsArr.length > 1,
      trips: groupTripsArr,
      primaryTrip: groupTripsArr[0],
      childNames,
      childCount: groupTripsArr.reduce((n, t) => n + Math.max(tripChildIds(t).length, 1), 0),
      status: aggregateStatus(groupTripsArr),
      return_status: aggregateReturnStatus(groupTripsArr),
      nfc_checked_in: groupTripsArr.every((t) => !!t.nfc_checked_in),
      nfc_checked_out: groupTripsArr.every((t) => !!t.nfc_checked_out),
      nfc_return_checked_in: groupTripsArr.every((t) => !!t.nfc_return_checked_in),
      nfc_return_checked_out: groupTripsArr.every((t) => !!t.nfc_return_checked_out),
      totalPrice: groupTripsArr.reduce((sum, t) => sum + (t.price ?? 0), 0),
      trip_ids: groupTripsArr.map((t) => t.id),
    });
  }

  for (const trip of singles) {
    views.push({
      groupId: trip.id,
      isGroup: false,
      trips: [trip],
      primaryTrip: trip,
      childNames: tripChildNames(trip),
      childCount: Math.max(tripChildIds(trip).length, 1),
      status: trip.status,
      return_status: trip.return_status,
      nfc_checked_in: !!trip.nfc_checked_in,
      nfc_checked_out: !!trip.nfc_checked_out,
      nfc_return_checked_in: !!trip.nfc_return_checked_in,
      nfc_return_checked_out: !!trip.nfc_return_checked_out,
      totalPrice: trip.price ?? 0,
      trip_ids: [trip.id],
    });
  }

  return views.sort((a, b) => {
    const da = a.primaryTrip.scheduled_date ?? "";
    const db = b.primaryTrip.scheduled_date ?? "";
    if (da !== db) return da.localeCompare(db);
    return (a.primaryTrip.scheduled_time ?? "").localeCompare(b.primaryTrip.scheduled_time ?? "");
  });
}
