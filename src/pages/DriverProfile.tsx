import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Car, CircleDot, Mail, Phone, MapPin, Cake, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { callFunction } from "@/api/base44";
import { useAuth } from "@/hooks/useAuth";

interface DriverProfileData {
  id: string;
  full_name?: string;
  email?: string;
  phone?: string;
  city?: string;
  photo_url?: string;
  age?: number;
  car_make?: string;
  car_model?: string;
  car_year?: number;
  car_plate?: string;
  car_photo_url?: string;
  is_on_duty?: boolean;
}

export default function DriverProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const driverId = id || user?.id;

  const query = useQuery({
    queryKey: ["driver-profile", driverId],
    queryFn: () => callFunction<{ profile: DriverProfileData }>("getDriverProfile", { driver_id: driverId }),
    enabled: !!driverId,
  });

  if (query.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (query.isError || !query.data?.profile) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <p className="text-muted-foreground">Driver profile not found.</p>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Go back
        </Button>
      </div>
    );
  }

  const p = query.data.profile;
  const initial = (p.full_name || "D").charAt(0).toUpperCase();
  const hasVehicle = p.car_make || p.car_model || p.car_year || p.car_plate || p.car_photo_url;

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="h-20 bg-gradient-to-r from-primary to-blue-700" />
        <CardContent className="-mt-10 flex flex-col items-center gap-2 pb-6">
          <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-background bg-accent text-2xl font-bold text-accent-foreground">
            {p.photo_url ? (
              <img src={p.photo_url} alt={p.full_name} className="h-full w-full object-cover" />
            ) : (
              initial
            )}
          </div>
          <p className="font-heading text-lg font-bold">{p.full_name}</p>
          <div className="flex gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <Car className="h-3 w-3" /> Driver
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                p.is_on_duty ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"
              }`}
            >
              <CircleDot className="h-3 w-3" /> {p.is_on_duty ? "On Duty" : "Off Duty"}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-4">
          <p className="font-semibold">Driver information</p>
          {!p.age && !p.email && !p.phone && !p.city ? (
            <p className="text-sm text-muted-foreground">No additional contact details available.</p>
          ) : (
            <>
              {p.age && <InfoRow icon={Cake} label="Age" value={String(p.age)} />}
              {p.email && (
                <InfoRow icon={Mail} label="Email" value={p.email} href={`mailto:${p.email}`} />
              )}
              {p.phone && <InfoRow icon={Phone} label="Phone" value={p.phone} href={`tel:${p.phone}`} />}
              {p.city && <InfoRow icon={MapPin} label="City" value={p.city} />}
            </>
          )}
        </CardContent>
      </Card>

      {hasVehicle && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <p className="font-semibold">Vehicle</p>
            {p.car_photo_url && (
              <img src={p.car_photo_url} alt="Car" className="h-32 w-full rounded-md object-cover" />
            )}
            {(p.car_make || p.car_model) && (
              <InfoRow icon={Car} label="Car" value={[p.car_make, p.car_model].filter(Boolean).join(" ")} />
            )}
            {p.car_year && <InfoRow icon={Car} label="Year" value={String(p.car_year)} />}
            {p.car_plate && <InfoRow icon={Car} label="License plate" value={p.car_plate} />}
          </CardContent>
        </Card>
      )}

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5" /> Verified CareDrive driver
      </p>
    </div>
  );
}

function InfoRow({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: typeof Mail;
  label: string;
  value: string;
  href?: string;
}) {
  const content = (
    <div className="flex items-center gap-3 text-sm">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className="ml-auto font-medium">{value}</span>
    </div>
  );
  return href ? (
    <a href={href} className="block">
      {content}
    </a>
  ) : (
    content
  );
}
