import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.touvie.mobile",
  appName: "Touvie",
  webDir: "www",
  appendUserAgent: "TouvieApp",
  backgroundColor: "#08112e",
  server: {
    url: "https://pop-os.tail8f74d3.ts.net:8443",
    cleartext: false,
  },
  android: {
    backgroundColor: "#08112e",
  },
  plugins: {
    SplashScreen: {
      backgroundColor: "#08112e",
      showSpinner: false,
      launchShowDuration: 1500,
      launchAutoHide: true,
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#08112e",
    },
    LocalNotifications: {
      iconColor: "#d4a22a",
    },
  },
};

export default config;
