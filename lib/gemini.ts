// Cliente fino do Gemini (Google AI Studio). Usado pelo chat do Vie, resumo de
// conversas, planos de treino, perguntas de leitura (endpoint OpenAI-compatível) e
// transcrição de áudio (endpoint nativo generateContent). A key vive só no servidor
// (`GEMINI_API_KEY`). Visão/OCR também usam Gemini em `lib/gemini-vision.ts`.
const GEMINI_CHAT_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GEMINI_DEFAULT_MODEL = "gemini-flash-latest";

export type GeminiChatResponse = {
  choices?: {
    finish_reason?: string | null;
    message?: {
      content?: string;
      tool_calls?: {
        id?: string;
        type?: "function";
        function?: { name?: string; arguments?: string };
      }[];
    };
  }[];
};

type GeminiGenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 20_000;

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL;
}

export function geminiApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY não configurada");
  return key;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Espera antes da próxima tentativa: honra `Retry-After` (429, em segundos)
// capado em 5s; senão exponencial 300ms·2^attempt.
function backoffMs(res: Response | null, attempt: number): number {
  const retryAfter = res?.headers.get("retry-after");
  if (retryAfter) {
    const secs = Number(retryAfter);
    if (Number.isFinite(secs) && secs > 0) return Math.min(secs * 1000, 5000);
  }
  return 300 * 2 ** attempt;
}

function resolveAudioMime(file: Blob, filename: string): string {
  const raw = file.type.split(";")[0]?.trim().toLowerCase();
  if (raw && raw !== "application/octet-stream") {
    if (raw === "audio/x-m4a" || raw === "video/mp4") return "audio/mp4";
    if (raw === "audio/mpeg3") return "audio/mpeg";
    return raw;
  }
  const lower = filename.toLowerCase();
  if (lower.endsWith(".mp4") || lower.endsWith(".m4a")) return "audio/mp4";
  if (lower.endsWith(".ogg") || lower.endsWith(".opus")) return "audio/ogg";
  if (lower.endsWith(".mp3")) return "audio/mpeg";
  if (lower.endsWith(".wav")) return "audio/wav";
  return "audio/webm";
}

export async function fetchWithRetry(
  url: string,
  init: RequestInit,
  label: string,
): Promise<Response> {
  let lastErr = "";
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let res: Response;
    try {
      const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
      const signal = init.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal;
      res = await fetch(url, { ...init, signal });
    } catch (e) {
      if (init.signal?.aborted) throw e;
      lastErr = `${label} network: ${e instanceof Error ? e.message : String(e)}`;
      if (attempt < MAX_ATTEMPTS - 1) await sleep(backoffMs(null, attempt));
      continue;
    }
    if (res.ok) return res;
    const detail = await res.text().catch(() => "");
    lastErr = `${label} ${res.status}: ${detail.slice(0, 200)}`;
    const retriable = res.status === 429 || res.status >= 500;
    if (!retriable) throw new Error(lastErr);
    if (attempt < MAX_ATTEMPTS - 1) await sleep(backoffMs(res, attempt));
  }
  throw new Error(`${lastErr} (sem sucesso após ${MAX_ATTEMPTS} tentativas)`);
}

/** Chat completion no endpoint OpenAI-compatível do Gemini (com retry/backoff). */
export async function geminiChat(body: Record<string, unknown>): Promise<GeminiChatResponse> {
  const key = geminiApiKey();
  const { model: _ignoredModel, ...rest } = body;
  const payload = { ...rest, model: geminiModel() };
  const res = await fetchWithRetry(
    GEMINI_CHAT_URL,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    "Gemini",
  );
  return (await res.json()) as GeminiChatResponse;
}

/**
 * Transcreve um áudio (webm/opus, mp4/aac, mp3…) em PT-BR via Gemini nativo.
 * Não enviamos `thinkingConfig` (thinkingBudget: 0 dá 400 nos modelos Gemini 3.x),
 * então usamos `maxOutputTokens: 4096` pra dar folga pro raciocínio + transcrição.
 */
export async function geminiTranscribe(file: Blob, filename = "audio.webm"): Promise<string> {
  const key = geminiApiKey();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel()}:generateContent`;
  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const mimeType = resolveAudioMime(file, filename);
  const res = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: "Transcreva fielmente em português do Brasil tudo o que foi dito neste áudio. Devolva apenas a transcrição, sem comentários, sem aspas e sem introduções.",
              },
              { inline_data: { mime_type: mimeType, data } },
            ],
          },
        ],
        generationConfig: { temperature: 0, maxOutputTokens: 4096 },
      }),
    },
    "Gemini transcribe",
  );
  const json = (await res.json()) as GeminiGenerateResponse;
  return (
    json.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? ""
  );
}
