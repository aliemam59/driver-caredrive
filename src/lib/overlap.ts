import type { Trip } from "@/types";

const DEFAULT_DURATION_MIN = 45;

function tripWindow(trip: Trip): { start: number; end: number } | null {
  if (!trip.scheduled_date || !trip.scheduled_time) return null;
  const start = new Date(`${trip.scheduled_date}T${trip.scheduled_time}:00`).getTime();
  if (Number.isNaN(start)) return null;
  const durationMin = trip.duration_minutes || DEFAULT_DURATION_MIN;
  return { start, end: start + durationMin * 60_000 };
}

/**
 * Spec section 7.3: two trips "conflict" if their scheduled windows
 * (± a buffer applied on both sides) overlap at all.
 */
export function tripsOverlap(a: Trip, b: Trip, bufferMinutes: number): boolean {
  const wa = tripWindow(a);
  const wb = tripWindow(b);
  if (!wa || !wb) return false;
  const bufferMs = bufferMinutes * 60_000;
  const aStart = wa.start - bufferMs;
  const aEnd = wa.end + bufferMs;
  return aStart < wb.end && wb.start < aEnd;
}

export function conflictsWithAny(candidate: Trip, existing: Trip[], bufferMinutes: number): boolean {
  return existing.some((t) => tripsOverlap(candidate, t, bufferMinutes));
}
