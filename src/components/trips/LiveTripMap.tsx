import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoogleMap, OverlayView, Polyline } from "@react-google-maps/api";
import { formatDistanceToNow } from "date-fns";
import { MapPin, AlertTriangle, Satellite, Gauge, ExternalLink } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { useGoogleMapsLoader } from "@/lib/googleMaps";
import { useTripEta } from "@/hooks/useTripEta";
import { openDirections } from "@/hooks/useTripActions";
import { getPlainStatusLabel } from "@/lib/statusMeta";
import type { Trip } from "@/types";
import { cn } from "@/lib/utils";

const STALE_LOCATION_MS = 30_000; // ~3 missed 10s geo-broadcast ticks

/** Light, low-clutter theme so the route/markers read as the focal point. */
const MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#f4f6f8" }] },
  { elementType: "labels.icon", stylers: [{ visibility: "off" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#9aa5b1" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#f4f6f8" }] },
  { featureType: "administrative", elementType: "geometry", stylers: [{ visibility: "off" }] },
  { featureType: "poi", stylers: [{ visibility: "off" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#e3e7ec" }] },
  { featureType: "road", elementType: "geometry.stroke", stylers: [{ visibility: "off" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#d6dbe2" }] },
  { featureType: "road.arterial", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "road.local", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#dbe9f4" }] },
];

interface Props {
  trip: Trip;
  className?: string;
  /** Compact inline card vs. the full-screen modal view. */
  height?: number | string;
}

export function LiveTripMap({ trip, className, height = 180 }: Props) {
  const { isLoaded, loadError, hasApiKey } = useGoogleMapsLoader();
  const { eta, nextStop } = useTripEta(trip, isLoaded);

  const hasFix = typeof trip.driver_lat === "number" && typeof trip.driver_lng === "number";
  const isStale =
    !trip.driver_location_updated_at ||
    Date.now() - new Date(trip.driver_location_updated_at).getTime() > STALE_LOCATION_MS;

  const driverPos = useMemo(
    () => (hasFix ? { lat: trip.driver_lat as number, lng: trip.driver_lng as number } : null),
    [hasFix, trip.driver_lat, trip.driver_lng],
  );
  const destPos = useMemo(
    () => (typeof nextStop.lat === "number" && typeof nextStop.lng === "number"
      ? { lat: nextStop.lat, lng: nextStop.lng }
      : null),
    [nextStop.lat, nextStop.lng],
  );
  const pickupPos = useMemo(
    () => (typeof trip.pickup_lat === "number" && typeof trip.pickup_lng === "number"
      ? { lat: trip.pickup_lat, lng: trip.pickup_lng }
      : null),
    [trip.pickup_lat, trip.pickup_lng],
  );
  const dropoffPos = useMemo(
    () => (typeof trip.dropoff_lat === "number" && typeof trip.dropoff_lng === "number"
      ? { lat: trip.dropoff_lat, lng: trip.dropoff_lng }
      : null),
    [trip.dropoff_lat, trip.dropoff_lng],
  );
  const pickupLabel = trip.pickup_address?.split(",")[0]?.trim() || "Pickup";
  const dropoffLabel = trip.dropoff_address?.split(",")[0]?.trim() || "Destination";

  const containerStyle = useMemo(() => ({ width: "100%", height: typeof height === "number" ? `${height}px` : height }), [height]);

  const [mapReady, setMapReady] = useState(false);
  const mapRef = useRef<google.maps.Map | null>(null);
  const onMapLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    setMapReady(true);
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !driverPos) return;
    const points = [driverPos, pickupPos, dropoffPos].filter(Boolean) as google.maps.LatLngLiteral[];
    if (points.length > 1) {
      const bounds = new google.maps.LatLngBounds();
      points.forEach((p) => bounds.extend(p));
      map.fitBounds(bounds, 64);
    } else {
      map.setCenter(driverPos);
      map.setZoom(14);
    }
  }, [driverPos, pickupPos, dropoffPos, mapReady]);

  if (!hasApiKey) {
    return (
      <MapFallback height={height} className={className}>
        <MapPin className="h-6 w-6" />
        <p className="text-xs">Live map unavailable — no Google Maps API key configured.</p>
      </MapFallback>
    );
  }

  if (loadError) {
    return (
      <MapFallback height={height} className={className}>
        <AlertTriangle className="h-6 w-6" />
        <p className="text-xs">Failed to load the map.</p>
      </MapFallback>
    );
  }

  if (!isLoaded) {
    return (
      <MapFallback height={height} className={className}>
        <Spinner />
      </MapFallback>
    );
  }

  if (!hasFix || !driverPos) {
    return (
      <MapFallback height={height} className={className}>
        <MapPin className="h-6 w-6" />
        <p className="text-xs">No GPS signal yet — waiting for driver's location…</p>
      </MapFallback>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-md", className)}>
      <GoogleMap
        mapContainerStyle={containerStyle}
        center={driverPos}
        zoom={14}
        onLoad={onMapLoad}
        options={{
          disableDefaultUI: true,
          zoomControl: false,
          gestureHandling: "cooperative",
          styles: MAP_STYLE,
        }}
      >
        {eta?.path && eta.path.length > 1 ? (
          <Polyline
            path={eta.path}
            options={{
              strokeColor: "#14b8a6",
              strokeWeight: 6,
              strokeOpacity: 0.95,
              geodesic: true,
            }}
          />
        ) : (
          destPos && (
            <Polyline
              path={[driverPos, destPos]}
              options={{
                strokeColor: "#14b8a6",
                strokeWeight: 6,
                strokeOpacity: 0.95,
                geodesic: true,
              }}
            />
          )
        )}

        {pickupPos && <EndpointPin position={pickupPos} label={pickupLabel} labelSide="right" />}
        {dropoffPos && <EndpointPin position={dropoffPos} label={dropoffLabel} labelSide="left" ringed />}
        <LiveDot position={driverPos} />
      </GoogleMap>

      <div className={cn("pointer-events-none absolute inset-x-0 flex flex-col items-start gap-1.5 p-3", isStale ? "top-8" : "top-0")}>
        <div className="flex items-center gap-1 rounded-full bg-emerald-50/95 px-2.5 py-1 text-[11px] font-bold text-teal-600 shadow">
          <Satellite className="h-3 w-3" />
          LIVE · GPS
        </div>
        <span className="w-fit rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-foreground shadow">
          {getPlainStatusLabel(trip)}
        </span>
        <span className="flex w-fit items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-muted-foreground shadow">
          <Gauge className="h-3 w-3" />
          {trip.driver_speed_kmh ? `${Math.round(trip.driver_speed_kmh)} km/h` : "Speed N/A"}
        </span>
      </div>

      {destPos && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openDirections(destPos.lat, destPos.lng, nextStop.address);
          }}
          className="absolute bottom-2 right-2 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-foreground shadow-md"
        >
          <ExternalLink className="h-3.5 w-3.5" /> Google Maps
        </button>
      )}

      {isStale && (
        <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 bg-amber-500/90 px-2 py-1 text-xs font-medium text-white">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Location unavailable — last seen{" "}
          {trip.driver_location_updated_at
            ? formatDistanceToNow(new Date(trip.driver_location_updated_at), { addSuffix: true })
            : "unknown"}
        </div>
      )}
    </div>
  );
}

function LiveDot({ position }: { position: google.maps.LatLngLiteral }) {
  return (
    <OverlayView position={position} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET} getPixelPositionOffset={(w, h) => ({ x: -w / 2, y: -h / 2 })}>
      <div className="relative flex h-4 w-4 items-center justify-center">
        <span className="absolute h-4 w-4 animate-ping rounded-full bg-teal-400 opacity-60" />
        <span className="relative h-3 w-3 rounded-full bg-teal-500 ring-2 ring-white" />
      </div>
    </OverlayView>
  );
}

function EndpointPin({
  position,
  label,
  labelSide,
  ringed,
}: {
  position: google.maps.LatLngLiteral;
  label: string;
  labelSide: "left" | "right";
  ringed?: boolean;
}) {
  return (
    <OverlayView position={position} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET} getPixelPositionOffset={(w, h) => ({ x: -w / 2, y: -h / 2 })}>
      <div className={cn("flex items-center gap-1.5", labelSide === "left" && "flex-row-reverse")}>
        <span
          className={cn(
            "h-3 w-3 shrink-0 rounded-full bg-emerald-500",
            ringed && "ring-2 ring-white shadow",
          )}
        />
        <span className="whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-foreground shadow">
          {label}
        </span>
      </div>
    </OverlayView>
  );
}

function MapFallback({
  children,
  height,
  className,
}: {
  children: React.ReactNode;
  height: number | string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-md bg-accent/50 p-4 text-center text-muted-foreground",
        className,
      )}
      style={{ height: typeof height === "number" ? `${height}px` : height }}
    >
      {children}
    </div>
  );
}
