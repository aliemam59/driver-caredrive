import type { CapacitorConfig } from "@capacitor/cli";

// NOTE: appId below is a placeholder reverse-DNS bundle id for this Capacitor
// shell (iOS/Android app identifier) — distinct from the Base44 `VITE_BASE44_APP_ID`
// used in .env for API calls. Confirm/change before an actual store submission.
const config: CapacitorConfig = {
  appId: "net.caredrive.driver",
  appName: "CareDrive Driver",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"],
    },
  },
};

export default config;
