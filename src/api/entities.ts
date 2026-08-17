import { entity } from "@/api/base44";
import type {
  Trip,
  DailyRide,
  DriverApplication,
  Wallet,
  WalletTransaction,
  Notification,
} from "@/types";

export const TripEntity = entity<Trip>("Trip");
export const DailyRideEntity = entity<DailyRide>("DailyRide");
export const DriverApplicationEntity = entity<DriverApplication>("DriverApplication");
export const WalletEntity = entity<Wallet>("Wallet");
export const WalletTransactionEntity = entity<WalletTransaction>("WalletTransaction");
export const NotificationEntity = entity<Notification>("Notification");
