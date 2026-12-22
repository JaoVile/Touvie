"use client";

import { getCapacitorBridge, isNativeCapacitor } from "@/lib/haptics";
import { hhmmToMinutes, isMinutesInWindow } from "@/lib/notifications/preferences";

export interface RoutineNotificationBlock {
  id: string;
  time_slot: string;
  title: string;
  emoji?: string | null;
}

export interface SyncWindowOptions {
  enabled: boolean;
  start: string;
  end: string;
}

const CHANNEL_ID = "touvie-rotina";
const ID_BASE = 10000;
const ID_SPAN = 39999;

function hashToNotificationId(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return ID_BASE + (Math.abs(hash) % ID_SPAN);
}

function parseTimeSlot(timeSlot: string): { hour: number; minute: number } | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(timeSlot.trim());
  if (!match) return null;
  const hour = Number.parseInt(match[1], 10);
  const minute = Number.parseInt(match[2], 10);
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
}

export function canUseNativeLocalNotifications(): boolean {
  if (!isNativeCapacitor()) return false;
  return Boolean(getCapacitorBridge()?.Plugins?.LocalNotifications?.schedule);
}

export async function requestRoutineNotificationPermission(): Promise<{
  supported: boolean;
  granted: boolean;
  reason?: string;
}> {
  const plugin = getCapacitorBridge()?.Plugins?.LocalNotifications;
  if (!isNativeCapacitor() || !plugin?.schedule) {
    return {
      supported: false,
      granted: false,
      reason: "Disponível no app Touvie (Android). Abra pelo APK para agendar lembretes locais.",
    };
  }
  try {
    const current = plugin.checkPermissions ? await plugin.checkPermissions() : null;
    if (current?.display === "granted") {
      return { supported: true, granted: true };
    }
    const requested = plugin.requestPermissions ? await plugin.requestPermissions() : null;
    const granted = requested?.display === "granted";
    return {
      supported: true,
      granted,
      reason: granted
        ? undefined
        : "Permissão de notificação negada. Ative nas configurações do Android.",
    };
  } catch {
    return {
      supported: true,
      granted: false,
      reason: "Não foi possível verificar a permissão de notificações neste aparelho.",
    };
  }
}

export async function syncRoutineLocalNotifications(
  blocks: RoutineNotificationBlock[],
  windowOpts?: SyncWindowOptions,
): Promise<{ ok: boolean; count: number; skipped?: number; message: string }> {
  const perm = await requestRoutineNotificationPermission();
  if (!perm.supported || !perm.granted) {
    return {
      ok: false,
      count: 0,
      message: perm.reason ?? "Permissão de notificações necessária.",
    };
  }

  const plugin = getCapacitorBridge()?.Plugins?.LocalNotifications;
  if (!plugin?.schedule) {
    return {
      ok: false,
      count: 0,
      message: "Plugin de notificações locais indisponível nesta versão do app.",
    };
  }

  try {
    if (plugin.createChannel) {
      await plugin.createChannel({
        id: CHANNEL_ID,
        name: "Rotina Touvie",
        description: "Lembretes diários dos seus blocos de rotina",
        importance: 4,
        visibility: 1,
      });
    }

    if (plugin.getPending && plugin.cancel) {
      const pending = await plugin.getPending();
      const stale = (pending.notifications ?? [])
        .filter((n) => n.id >= ID_BASE && n.id < ID_BASE + ID_SPAN)
        .map((n) => ({ id: n.id }));
      if (stale.length > 0) {
        await plugin.cancel({ notifications: stale });
      }
    }

    let skipped = 0;
    const notifications = blocks
      .map((block) => {
        const parsed = parseTimeSlot(block.time_slot);
        if (!parsed) return null;
        const label = block.time_slot.slice(0, 5);
        if (
          windowOpts?.enabled &&
          !isMinutesInWindow(hhmmToMinutes(label), windowOpts.start, windowOpts.end)
        ) {
          skipped += 1;
          return null;
        }
        return {
          id: hashToNotificationId(block.id),
          title: `${block.emoji ? `${block.emoji} ` : ""}${block.title}`,
          body: `Hora do seu bloco de rotina (${label}).`,
          channelId: CHANNEL_ID,
          schedule: {
            repeats: true,
            allowWhileIdle: true,
            on: { hour: parsed.hour, minute: parsed.minute },
          },
        };
      })
      .filter((n): n is NonNullable<typeof n> => n !== null);

    if (notifications.length === 0) {
      return {
        ok: true,
        count: 0,
        skipped,
        message:
          skipped > 0
            ? `Nenhum bloco dentro da janela ${windowOpts?.start}–${windowOpts?.end}.`
            : "Nenhum bloco com horário válido para agendar.",
      };
    }

    await plugin.schedule({ notifications });
    const skipNote =
      skipped > 0
        ? ` (${skipped} fora de ${windowOpts?.start}–${windowOpts?.end} silenciado${skipped === 1 ? "" : "s"})`
        : "";
    return {
      ok: true,
      count: notifications.length,
      skipped,
      message: `${notifications.length} lembrete${notifications.length === 1 ? "" : "s"} ativo${notifications.length === 1 ? "" : "s"} no celular${skipNote}.`,
    };
  } catch {
    return {
      ok: false,
      count: 0,
      message: "Não foi possível agendar os lembretes no aparelho.",
    };
  }
}

const TEST_NOTIFICATION_ID = 9999;

export async function sendLocalTestNotification(): Promise<{
  ok: boolean;
  message: string;
}> {
  const perm = await requestRoutineNotificationPermission();
  if (!perm.supported || !perm.granted) {
    return {
      ok: false,
      message: perm.reason ?? "Permissão de notificações necessária.",
    };
  }

  const plugin = getCapacitorBridge()?.Plugins?.LocalNotifications;
  if (!plugin?.schedule) {
    return {
      ok: false,
      message: "Plugin de notificações locais indisponível nesta versão do app.",
    };
  }

  try {
    if (plugin.createChannel) {
      await plugin.createChannel({
        id: CHANNEL_ID,
        name: "Rotina Touvie",
        description: "Lembretes diários e testes do Touvie",
        importance: 4,
        visibility: 1,
      });
    }

    await plugin.schedule({
      notifications: [
        {
          id: TEST_NOTIFICATION_ID,
          title: "Touvie",
          body: "Notificações nativas funcionando neste celular.",
          channelId: CHANNEL_ID,
          schedule: {
            at: new Date(Date.now() + 2000),
            allowWhileIdle: true,
          },
        },
      ],
    });

    return {
      ok: true,
      message: "Teste agendado! A notificação chega em ~2 segundos.",
    };
  } catch {
    return {
      ok: false,
      message: "Não foi possível disparar a notificação de teste neste aparelho.",
    };
  }
}
