// Preferências puras de notificações (safe para client e server — sem imports de supabase/admin).

export type NotificationCategory =
  | "morning"
  | "evening"
  | "training"
  | "work_clock"
  | "monthly_finance"
  | "reminders";

export type NotificationCategoriesMap = Record<NotificationCategory, boolean>;

export type NotificationPreferences = {
  windowEnabled: boolean;
  windowStart: string; // "HH:MM" (BRT)
  windowEnd: string; // "HH:MM" (BRT)
  categories: NotificationCategoriesMap;
};

export type NotificationCategoryMeta = {
  id: NotificationCategory;
  label: string;
  description: string;
  scheduleLabel: string;
  /** Horários aproximados (HH:MM BRT) para indicar se caem dentro da janela configurada. */
  scheduleTimes: string[];
  source: string;
  templateGroup?: "cron" | "training" | "work-clock";
  manageHref?: string;
};

export const DEFAULT_NOTIFY_WINDOW_START = "07:00";
export const DEFAULT_NOTIFY_WINDOW_END = "19:00";

export const DEFAULT_NOTIFY_CATEGORIES: NotificationCategoriesMap = {
  morning: true,
  evening: true,
  training: true,
  work_clock: true,
  monthly_finance: true,
  reminders: true,
};

export const DEFAULT_NOTIFY_PREFERENCES: NotificationPreferences = {
  windowEnabled: true,
  windowStart: DEFAULT_NOTIFY_WINDOW_START,
  windowEnd: DEFAULT_NOTIFY_WINDOW_END,
  categories: { ...DEFAULT_NOTIFY_CATEGORIES },
};

export const NOTIFICATION_CATEGORIES: NotificationCategoryMeta[] = [
  {
    id: "morning",
    label: "Resumo da manhã",
    description:
      "Rotina do dia, blocos semanais, tarefas pendentes, contas de hoje e notas fixadas.",
    scheduleLabel: "07:00 BRT · todos os dias",
    scheduleTimes: ["07:00"],
    source: "/api/cron/daily-reminders",
    templateGroup: "cron",
  },
  {
    id: "evening",
    label: "Fechamento da noite",
    description:
      "Tarefas de amanhã, contas em 3 dias, recorrências, resumo semanal e diário (domingo).",
    scheduleLabel: "20:00 BRT · todos os dias",
    scheduleTimes: ["20:00"],
    source: "/api/cron/evening-reminders",
    templateGroup: "cron",
  },
  {
    id: "training",
    label: "Lembrete de treino",
    description: "Ficha do dia (Superior/Inferior/Leve) ou orientação de descanso ativo.",
    scheduleLabel: "06:30 BRT · todos os dias",
    scheduleTimes: ["06:30"],
    source: "/api/cron/training-reminder",
    templateGroup: "training",
  },
  {
    id: "work_clock",
    label: "Lembretes de ponto",
    description: "Entrada da manhã, pausa e volta do almoço e saída do expediente.",
    scheduleLabel: "08:30, 12:00, 13:00 e 17:30 · seg–sex",
    scheduleTimes: ["08:30", "12:00", "13:00", "17:30"],
    source: "/api/cron/work-clock",
    templateGroup: "work-clock",
  },
  {
    id: "monthly_finance",
    label: "Resumo financeiro mensal",
    description: "Receitas, despesas, saldo do mês e top 3 categorias de gasto.",
    scheduleLabel: "21:00 BRT · último dia do mês",
    scheduleTimes: ["21:00"],
    source: "/api/cron/monthly-finance",
    templateGroup: "cron",
  },
  {
    id: "reminders",
    label: "Lembretes personalizados",
    description: "Lembretes de rotina, dieta, metas, tarefas e pedidos feitos ao Vie.",
    scheduleLabel: "Conforme agendado (~5 min)",
    scheduleTimes: [],
    source: "/api/cron/reminders-sweep",
    manageHref: "/notificacoes?v=reminders",
  },
];

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function isValidHHMM(value: unknown): value is string {
  return typeof value === "string" && HHMM_RE.test(value);
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function getNowBRTMinutes(now: Date = new Date()): number {
  // Calcula hora local de America/Sao_Paulo independente do fuso do servidor.
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return (hour % 24) * 60 + minute;
}

export function isMinutesInWindow(nowMin: number, startHHMM: string, endHHMM: string): boolean {
  const start = isValidHHMM(startHHMM)
    ? hhmmToMinutes(startHHMM)
    : hhmmToMinutes(DEFAULT_NOTIFY_WINDOW_START);
  const end = isValidHHMM(endHHMM)
    ? hhmmToMinutes(endHHMM)
    : hhmmToMinutes(DEFAULT_NOTIFY_WINDOW_END);

  if (start === end) return true; // janela de 24h
  if (start < end) {
    // Janela normal no mesmo dia (ex.: 07:00–19:00), inclusiva nas pontas.
    return nowMin >= start && nowMin <= end;
  }
  // Janela que cruza a meia-noite (ex.: 22:00–06:00).
  return nowMin >= start || nowMin <= end;
}

export function parseNotifyPreferences(
  row?: {
    notify_window_enabled?: boolean | null;
    notify_window_start?: string | null;
    notify_window_end?: string | null;
    notify_categories?: unknown;
  } | null,
): NotificationPreferences {
  const rawCats =
    row?.notify_categories && typeof row.notify_categories === "object"
      ? (row.notify_categories as Record<string, unknown>)
      : {};

  const categories: NotificationCategoriesMap = {
    morning:
      typeof rawCats.morning === "boolean" ? rawCats.morning : DEFAULT_NOTIFY_CATEGORIES.morning,
    evening:
      typeof rawCats.evening === "boolean" ? rawCats.evening : DEFAULT_NOTIFY_CATEGORIES.evening,
    training:
      typeof rawCats.training === "boolean" ? rawCats.training : DEFAULT_NOTIFY_CATEGORIES.training,
    work_clock:
      typeof rawCats.work_clock === "boolean"
        ? rawCats.work_clock
        : DEFAULT_NOTIFY_CATEGORIES.work_clock,
    monthly_finance:
      typeof rawCats.monthly_finance === "boolean"
        ? rawCats.monthly_finance
        : DEFAULT_NOTIFY_CATEGORIES.monthly_finance,
    reminders:
      typeof rawCats.reminders === "boolean"
        ? rawCats.reminders
        : DEFAULT_NOTIFY_CATEGORIES.reminders,
  };

  return {
    windowEnabled:
      typeof row?.notify_window_enabled === "boolean"
        ? row.notify_window_enabled
        : DEFAULT_NOTIFY_PREFERENCES.windowEnabled,
    windowStart: isValidHHMM(row?.notify_window_start)
      ? row.notify_window_start
      : DEFAULT_NOTIFY_WINDOW_START,
    windowEnd: isValidHHMM(row?.notify_window_end)
      ? row.notify_window_end
      : DEFAULT_NOTIFY_WINDOW_END,
    categories,
  };
}

export function sanitizeNotifyPreferencesInput(
  input: unknown,
): { ok: true; data: NotificationPreferences } | { ok: false; error: string } {
  if (!input || typeof input !== "object") {
    return { ok: false, error: "Dados inválidos." };
  }
  const raw = input as Record<string, unknown>;
  if (!isValidHHMM(raw.windowStart)) {
    return { ok: false, error: "Horário de início inválido (use HH:MM)." };
  }
  if (!isValidHHMM(raw.windowEnd)) {
    return { ok: false, error: "Horário de fim inválido (use HH:MM)." };
  }
  if (typeof raw.windowEnabled !== "boolean") {
    return { ok: false, error: "Valor inválido para a janela de horário." };
  }
  if (!raw.categories || typeof raw.categories !== "object") {
    return { ok: false, error: "Categorias inválidas." };
  }
  const cats = raw.categories as Record<string, unknown>;
  const categories: NotificationCategoriesMap = {
    morning: Boolean(cats.morning),
    evening: Boolean(cats.evening),
    training: Boolean(cats.training),
    work_clock: Boolean(cats.work_clock),
    monthly_finance: Boolean(cats.monthly_finance),
    reminders: Boolean(cats.reminders),
  };

  return {
    ok: true,
    data: {
      windowEnabled: raw.windowEnabled,
      windowStart: raw.windowStart,
      windowEnd: raw.windowEnd,
      categories,
    },
  };
}

export function checkNotificationDelivery(
  prefs: NotificationPreferences,
  category: NotificationCategory,
  nowMin: number = getNowBRTMinutes(),
): { allowed: true } | { allowed: false; reason: "category_disabled" | "outside_window" } {
  if (!prefs.categories[category]) {
    return { allowed: false, reason: "category_disabled" };
  }
  if (prefs.windowEnabled && !isMinutesInWindow(nowMin, prefs.windowStart, prefs.windowEnd)) {
    return { allowed: false, reason: "outside_window" };
  }
  return { allowed: true };
}

export function getWindowFit(
  scheduleTimes: string[],
  startHHMM: string,
  endHHMM: string,
): "all" | "partial" | "none" | "dynamic" {
  if (scheduleTimes.length === 0) return "dynamic";
  const hits = scheduleTimes.filter((t) =>
    isMinutesInWindow(hhmmToMinutes(t), startHHMM, endHHMM),
  ).length;
  if (hits === scheduleTimes.length) return "all";
  if (hits === 0) return "none";
  return "partial";
}
