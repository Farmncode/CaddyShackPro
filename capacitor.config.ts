import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.caddyshack.app",
  appName: "CaddyShack",
  webDir: "dist/public",
  server: {
    androidScheme: "https",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#059669", // Golf green color
      showSpinner: false,
    },
    StatusBar: {
      style: "dark",
    },
  },
};

export default config;
