import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Spinner } from "@/components/ui/spinner";
import { TripCard } from "@/components/trips/TripCard";
import { TripEntity } from "@/api/entities";
import { groupTrips } from "@/lib/groupTrips";

export default function TripDetail() {
  const { id } = useParams();

  const query = useQuery({
    queryKey: ["trip", id],
    queryFn: () => TripEntity.get(id!),
    enabled: !!id,
  });

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!query.data) {
    return <p className="py-16 text-center text-muted-foreground">Trip not found.</p>;
  }

  const [view] = groupTrips([query.data]);

  return (
    <div className="space-y-4">
      <TripCard view={view} />
    </div>
  );
}
