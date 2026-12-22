import { logEvent } from "@/lib/logger";
import { sendPushToUser } from "@/lib/push";
import type { Database } from "@/lib/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

type Admin = SupabaseClient<Database>;

export type NotifyInput = {
  /** Texto da notificação. No Telegram vai como HTML; no push, como corpo. */
  text: string;
  /** Título da notificação nativa. Sem ele, "Touvie". */
  title?: string;
  /** Pra onde o toque leva. Default "/". */
  url?: string;
  /**
   * Chave de agrupamento da notificação nativa. Sem ela, o service worker
   * agrupa pela `url` — certo pros crons de horário (não empilha o mesmo
   * lembrete de sempre), errado pro sweep, onde vários lembretes distintos
   * compartilham "/notificacoes" e um sobrescreveria o outro na bandeja.
   */
  tag?: string;
};

/** Teto do corpo do push. Também mantém o payload longe do limite de ~4KB. */
const PUSH_BODY_MAX = 300;

/**
 * Converte o texto (que é HTML de Telegram) em corpo de notificação nativa.
 *
 * Sem isso a pessoa lê literalmente `⏰ <b>BATER PONTO</b>` na tela do celular,
 * e `&amp;` no lugar de `&` — vale pras seis notificações, ou seja, 100% do
 * canal novo. O texto do Telegram continua HTML intacto; a transformação é só
 * do lado do push.
 */
function toPushBody(text: string): string {
  const limpo = text
    .replace(/<[^>]+>/g, "") // tira as tags (mesmo idioma do lib/logger.ts)
    // Desescapa o que o escapeHtml produziu. `&amp;` vai por ÚLTIMO: antes dos
    // outros, ele re-desescaparia o que acabou de gerar (`&amp;lt;` → `<`).
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n") // colapsa quebras múltiplas
    .trim();
  if (limpo.length <= PUSH_BODY_MAX) return limpo;
  // O corte é por unidade UTF-16: se cair no meio de um par substituto, sobra
  // metade de emoji (vira "�" na bandeja) — e os templates são cheios deles.
  const cortado = limpo
    .slice(0, PUSH_BODY_MAX)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trimEnd();
  return `${cortado}…`;
}

export type NotifyResult = {
  /** Quantos aparelhos receberam push. */
  push: number;
  /** Entregue no chat do Telegram? */
  telegram: boolean;
};

/**
 * Entrega uma notificação pelos canais que a pessoa escolheu.
 *
 * É a ÚNICA coisa que os crons conhecem — eles não sabem mais que Telegram
 * existe. Antes disso, cada um dos seis repetia a busca do telegram_chat_id e
 * chamava o bot direto; qualquer canal novo exigiria mexer nos seis.
 *
 * A `url` é decisão de quem chama: o cron de treino manda "/treino", o de
 * finanças manda "/financas". Sem isso toda notificação abriria o dashboard e o
 * toque perderia o sentido.
 */
export async function notifyUser(
  admin: Admin,
  userId: string,
  input: NotifyInput,
): Promise<NotifyResult> {
  const { data: prof, error: profErr } = await admin
    .from("profiles")
    .select("notify_push")
    .eq("id", userId)
    .maybeSingle();

  const result: NotifyResult = { push: 0, telegram: false };

  if (profErr) {
    // "sem perfil" (usuário não existe) e "consulta falhou" (banco/rede) não
    // podem colapsar no mesmo retorno mudo — é a mesma classe de bug corrigida
    // em lib/push.ts. Motivo distinto de "sem_destino": aqui nem chegamos a
    // decidir canal nenhum.
    logEvent({
      userId,
      eventType: "cron",
      source: "notify",
      status: "error",
      messagePreview: profErr.message,
      metadata: { motivo: "perfil_indisponivel" },
    });
    return result;
  }
  if (!prof) return result;

  if (prof.notify_push) {
    try {
      result.push = await sendPushToUser(admin, userId, {
        title: input.title ?? "Touvie",
        body: toPushBody(input.text),
        url: input.url ?? "/",
        ...(input.tag ? { tag: input.tag } : {}),
      });
    } catch (err) {
      logEvent({
        userId,
        eventType: "cron",
        source: "push",
        status: "error",
        messagePreview: err instanceof Error ? err.message : "push lancou",
        metadata: { motivo: "push_lancou" },
      });
    }
  }

  // Nenhum aparelho registrado é a falha silenciosa mais provável.
  if (result.push === 0) {
    logEvent({
      userId,
      eventType: "cron",
      source: "notify",
      status: "warning",
      messagePreview: input.text.slice(0, 40),
      metadata: {
        motivo: "sem_aparelho_push",
        notify_push: prof.notify_push,
      },
    });
  }

  return result;
}
