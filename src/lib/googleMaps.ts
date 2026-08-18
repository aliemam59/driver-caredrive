import { useJsApiLoader } from "@react-google-maps/api";

export const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

// Must be a stable reference across renders — @react-google-maps/api reloads
// the script if this array's identity changes.
const LIBRARIES: "places"[] = [];

export function useGoogleMapsLoader() {
  const { isLoaded, loadError } = useJsApiLoader({
    id: "caredrive-google-maps",
    googleMapsApiKey: GOOGLE_MAPS_API_KEY ?? "",
    libraries: LIBRARIES,
  });

  return {
    isLoaded: isLoaded && !!GOOGLE_MAPS_API_KEY,
    loadError,
    hasApiKey: !!GOOGLE_MAPS_API_KEY,
  };
}
