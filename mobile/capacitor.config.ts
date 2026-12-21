import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.touvie.mobile",
  appName: "Touvie",
  webDir: "www",
  appendUserAgent: "TouvieApp",
  backgroundColor: "#08112e",
  server: {
    url: "https://touvie.vercel.app",
    cleartext: false,
    errorPath: "index.html",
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
      overlaysWebView: false,
      style: "DARK",
      backgroundColor: "#08112e",
    },
    LocalNotifications: {
      smallIcon: "ic_stat_touvie",
      iconColor: "#d4a22a",
    },
  },
};

export default config;
