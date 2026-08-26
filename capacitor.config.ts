import type { CapacitorConfig } from "@capacitor/cli";

// NOTE: appId below is a placeholder reverse-DNS bundle id for this Capacitor
// shell (iOS/Android app identifier) — distinct from the Base44 `VITE_BASE44_APP_ID`
// used in .env for API calls. Confirm/change before an actual store submission.
const config: CapacitorConfig = {
  appId: "com.caredrive.captain",
  appName: "CareDrive Driver",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
  // Required by @capgo/background-geolocation (see its README) to avoid a
  // Capacitor bridge issue where location updates halt ~5 min after the app
  // backgrounds — confirmed by direct testing in this project.
  android: {
    useLegacyBridge: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
