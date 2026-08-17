import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { NotificationEntity, TripEntity } from "@/api/entities";
import { useAuth } from "@/hooks/useAuth";

export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const query = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () =>
      NotificationEntity.list(
        { user_id: user!.id, read: false },
        { sort: "-created_date", limit: 30 },
      ),
    enabled: !!user?.id,
    refetchInterval: 30_000,
  });

  const notifications = query.data ?? [];
  const unreadCount = notifications.length;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] });
    queryClient.invalidateQueries({ queryKey: ["trips"] });
  };

  const markRead = useMutation({
    mutationFn: (id: string) => NotificationEntity.update(id, { read: true }),
    onSuccess: invalidate,
  });

  const acceptTripRequest = useMutation({
    mutationFn: async (notificationId: string) => {
      const notif = notifications.find((n) => n.id === notificationId);
      if (!notif?.trip_id) throw new Error("Notification has no trip");

      const trip = await TripEntity.get(notif.trip_id);
      if (trip.driver_id) {
        await NotificationEntity.update(notificationId, { read: true });
        throw new Error("Trip already accepted by another driver");
      }

      let tripsToUpdate = [trip];
      if (trip.group_id) {
        const groupTrips = await TripEntity.list({ group_id: trip.group_id });
        tripsToUpdate = groupTrips;
      }

      await Promise.all(
        tripsToUpdate.map((t) =>
          TripEntity.update(t.id, {
            driver_id: user!.id,
            driver_name: user!.full_name,
            status: "scheduled",
          }),
        ),
      );

      await NotificationEntity.update(notificationId, { read: true });
    },
    onSuccess: () => {
      invalidate();
      toast.success("Trip accepted — it's now assigned to you");
      navigate("/driver-trips");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to accept trip");
    },
  });

  const declineTripRequest = useMutation({
    mutationFn: (notificationId: string) => NotificationEntity.update(notificationId, { read: true }),
    onSuccess: () => {
      invalidate();
      toast.info("Trip declined");
    },
  });

  return {
    notifications,
    unreadCount,
    isLoading: query.isLoading,
    markRead: markRead.mutate,
    acceptTripRequest: acceptTripRequest.mutate,
    declineTripRequest: declineTripRequest.mutate,
  };
}
