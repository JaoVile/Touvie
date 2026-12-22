"use client";

export type HapticStyle = "light" | "medium" | "heavy";

interface CapacitorHapticsPlugin {
  impact?: (options?: { style?: "LIGHT" | "MEDIUM" | "HEAVY" }) => Promise<void> | void;
}

export interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  Plugins?: {
    Haptics?: CapacitorHapticsPlugin;
    LocalNotifications?: {
      checkPermissions?: () => Promise<{ display?: string }>;
      requestPermissions?: () => Promise<{ display?: string }>;
      createChannel?: (channel: {
        id: string;
        name: string;
        description?: string;
        importance?: number;
        visibility?: number;
      }) => Promise<void>;
      getPending?: () => Promise<{ notifications?: Array<{ id: number }> }>;
      cancel?: (options: { notifications: Array<{ id: number }> }) => Promise<void>;
      schedule?: (options: {
        notifications: Array<{
          id: number;
          title: string;
          body: string;
          channelId?: string;
          schedule:
            | {
                repeats: boolean;
                allowWhileIdle?: boolean;
                on: { hour: number; minute: number };
              }
            | {
                at: Date;
                allowWhileIdle?: boolean;
              };
        }>;
      }) => Promise<void>;
    };
  };
}

export function getCapacitorBridge(): CapacitorBridge | null {
  if (typeof window === "undefined") return null;
  const cap = (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
  return cap ?? null;
}

export function isNativeCapacitor(): boolean {
  const cap = getCapacitorBridge();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === "function") return Boolean(cap.isNativePlatform());
  return Boolean(cap.Plugins?.LocalNotifications || cap.Plugins?.Haptics);
}

/**
 * Feedback tátil leve e seguro: usa Capacitor Haptics no APK Android e faz
 * fallback discreto para `navigator.vibrate(10)` apenas em dispositivos touch.
 */
export function hapticImpact(style: HapticStyle = "light"): void {
  if (typeof window === "undefined") return;
  try {
    const plugin = getCapacitorBridge()?.Plugins?.Haptics;
    if (plugin?.impact) {
      const capStyle = style === "heavy" ? "HEAVY" : style === "medium" ? "MEDIUM" : "LIGHT";
      void plugin.impact({ style: capStyle });
      return;
    }
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      if (isTouch) {
        navigator.vibrate(style === "heavy" ? 18 : style === "medium" ? 12 : 10);
      }
    }
  } catch {
    // Nunca quebra a UI se o dispositivo ou WebView recusar vibração.
  }
}
