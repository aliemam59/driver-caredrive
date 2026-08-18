import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GoogleMap, OverlayView, Polyline } from "@react-google-maps/api";
import { formatDistanceToNow } from "date-fns";
import { MapPin, AlertTriangle, Satellite, Navigation2, ExternalLink } from "lucide-react";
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
    if (destPos) {
      const bounds = new google.maps.LatLngBounds();
      bounds.extend(driverPos);
      bounds.extend(destPos);
      map.fitBounds(bounds, 64);
    } else {
      map.setCenter(driverPos);
      map.setZoom(14);
    }
  }, [driverPos, destPos, mapReady]);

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
          zoomControl: true,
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

        <LiveDot position={driverPos} />
        {destPos && <DestinationPin position={destPos} label={nextStop.label} />}
      </GoogleMap>

      <div className={cn("pointer-events-none absolute inset-x-0 flex flex-col gap-1.5 p-2", isStale ? "top-8" : "top-0")}>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-600">
          <Satellite className="h-3.5 w-3.5" />
          LIVE · GPS
        </div>
        <span className="w-fit rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-foreground shadow">
          {getPlainStatusLabel(trip)}
        </span>
        <span className="flex w-fit items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-muted-foreground shadow">
          <Navigation2 className="h-3 w-3" />
          {trip.driver_speed_kmh ? `${Math.round(trip.driver_speed_kmh)} km/h` : "Speed N/A"}
        </span>
      </div>

      {destPos && (
        <button
          type="button"
          onClick={() => openDirections(destPos.lat, destPos.lng, nextStop.address)}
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

function DestinationPin({ position, label }: { position: google.maps.LatLngLiteral; label: string }) {
  return (
    <OverlayView position={position} mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET} getPixelPositionOffset={(w, h) => ({ x: -w / 2, y: -h })}>
      <div className="flex flex-col items-center gap-1">
        <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500 shadow-md ring-2 ring-white">
          <MapPin className="h-4 w-4 text-white" />
        </div>
        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-foreground shadow">{label}</span>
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
