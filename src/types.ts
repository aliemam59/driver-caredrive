export interface Trip {
  id: string;
  trip_code?: string;
  group_id?: string | null;
  round_trip_id?: string | null;
  recurring_id?: string | null;
  leg_type?: "forward" | "return" | null;
  child_ids?: string[];
  child_names?: string[];
  child_human_ids?: string[];
  child_id?: string;
  child_name?: string;
  parent_id?: string;
  driver_id?: string | null;
  driver_name?: string | null;
  pickup_address?: string;
  pickup_lat?: number;
  pickup_lng?: number;
  dropoff_address?: string;
  dropoff_lat?: number;
  dropoff_lng?: number;
  scheduled_date?: string;
  scheduled_time?: string;
  return_time?: string;
  trip_type?: "direct" | "turnaround";
  status:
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
  return_status?: "pending" | "started" | "completed";
  nfc_checked_in?: boolean;
  nfc_checked_out?: boolean;
  nfc_return_checked_in?: boolean;
  nfc_return_checked_out?: boolean;
  nfc_checked_in_ids?: string[];
  checkout_method?: "child_nfc" | "parent_app";
  force_started?: boolean;
  force_started_at?: string;
  force_started_by?: string;
  force_completed?: boolean;
  force_completed_at?: string;
  force_completed_by?: string;
  km_distance?: number;
  duration_minutes?: number;
  price?: number;
  started_at?: string;
  completed_at?: string;
  return_started_at?: string;
  return_completed_at?: string;
  driver_lat?: number;
  driver_lng?: number;
  driver_speed_kmh?: number;
  driver_location_updated_at?: string;
  camera_snapshot_url?: string;
  camera_snapshot_at?: string;
  snapshot_requested_at?: string;
  snapshot_accepted?: boolean;
  snapshot_response_at?: string;
  created_date?: string;
}

export interface DailyRide {
  id: string;
  child_id?: string;
  child_name?: string;
  parent_id?: string;
  round_trip_id?: string | null;
  leg_type?: "forward" | "return" | null;
  driver_id?: string;
  driver_name?: string;
  pickup_address?: string;
  pickup_lat?: number;
  pickup_lng?: number;
  dropoff_address?: string;
  dropoff_lat?: number;
  dropoff_lng?: number;
  trip_type?: "direct" | "turnaround";
  scheduled_time?: string;
  return_time?: string;
  days_of_week?: number[];
  start_date?: string;
  end_date?: string;
  checkout_method?: "child_nfc" | "parent_app";
  km_distance?: number;
  status: "active" | "paused" | "cancelled";
  trip_status: Trip["status"];
  next_ride_date?: string;
  driver_confirmed_for_date?: string;
  driver_confirmation_status?: "pending" | "confirmed" | "declined";
}

export interface DriverApplication {
  id: string;
  user_id: string;
  full_name?: string;
  mobile?: string;
  age?: number;
  national_id?: string;
  photo_url?: string;
  national_id_photo_url?: string;
  national_id_back_photo_url?: string;
  driving_license_photo_url?: string;
  address?: string;
  has_nfc_phone?: string;
  car_make?: string;
  car_model?: string;
  car_year?: number;
  car_plate?: string;
  car_photo_url?: string;
  car_licence_photo_front_url?: string;
  car_licence_photo_back_url?: string;
  status: "pending" | "approved" | "rejected";
  stage: "personal_info" | "car_info" | "training" | "interview" | "completed";
  stage_personal_info: "pending" | "approved" | "rejected";
  stage_car_info: "pending" | "not_submitted" | "approved" | "rejected";
  stage_training: "pending" | "not_started" | "approved" | "rejected";
  stage_interview: "pending" | "not_started" | "approved" | "rejected";
  admin_note?: string;
  reviewed_by?: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  wallet_type: "parent_km" | "driver_earnings";
  balance: number;
  total_earned: number;
  total_spent: number;
  pending_amount: number;
  last_payout_at?: string;
}

export interface WalletTransaction {
  id: string;
  wallet_id: string;
  user_id: string;
  type: "topup" | "subscription" | "trip_deduction" | "trip_earning" | "payout" | "adjustment";
  amount: number;
  description?: string;
  trip_id?: string;
  balance_after?: number;
  created_date?: string;
}

export interface Notification {
  id: string;
  user_id: string;
  trip_id?: string;
  child_name?: string;
  message_type:
    | "in_the_way"
    | "ready_for_checkin"
    | "active"
    | "ready_for_checkout"
    | "emergency"
    | "arrived"
    | "returned_home"
    | "speed_alert"
    | "trip_available"
    | "application_update"
    | "application_approved"
    | "registration_complete";
  message: string;
  read: boolean;
  created_date?: string;
}

export function tripChildNames(trip: Trip): string[] {
  if (trip.child_names?.length) return trip.child_names;
  if (trip.child_name) return [trip.child_name];
  return [];
}

export function tripChildIds(trip: Trip): string[] {
  if (trip.child_ids?.length) return trip.child_ids;
  if (trip.child_id) return [trip.child_id];
  return [];
}
