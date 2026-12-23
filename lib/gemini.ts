// Cliente fino do Gemini (Google AI Studio). Usado pelo chat do Vie, resumo de
// conversas, perguntas de leitura (endpoint OpenAI-compatível), transcrição de
// áudio e síntese de voz TTS (endpoint nativo generateContent). A key vive só no
// servidor (`GEMINI_API_KEY`). Visão/OCR também usam Gemini em `lib/gemini-vision.ts`.
const GEMINI_CHAT_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GEMINI_DEFAULT_MODEL = "gemini-3-flash-preview";
const GEMINI_FALLBACK_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"] as const;
const GEMINI_DEFAULT_TTS_MODEL = "gemini-3.8-flash-tts";
const GEMINI_DEFAULT_TTS_VOICE = "Puck";

export type GeminiChatResponse = {
  choices?: {
    finish_reason?: string | null;
    message?: {
      content?: string;
      tool_calls?: {
        id?: string;
        type?: "function";
        function?: { name?: string; arguments?: string };
        extra_content?: Record<string, unknown>;
      }[];
    };
  }[];
};

type GeminiToolCallDelta = {
  index?: number;
  id?: string;
  type?: "function";
  function?: { name?: string; arguments?: string };
  extra_content?: Record<string, unknown>;
};

type GeminiChatStreamChunk = {
  choices?: {
    finish_reason?: string | null;
    delta?: {
      content?: string;
      tool_calls?: GeminiToolCallDelta[];
    };
  }[];
};

type GeminiGenerateResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

type GeminiTtsResponse = {
  candidates?: {
    content?: {
      parts?: {
        inlineData?: { mimeType?: string; data?: string };
      }[];
    };
  }[];
};

const MAX_ATTEMPTS = 3;
const REQUEST_TIMEOUT_MS = 20_000;

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL;
}

export function geminiChatModels(): string[] {
  const models = [geminiModel(), ...GEMINI_FALLBACK_MODELS];
  return Array.from(new Set(models));
}

export function geminiTtsModel(): string {
  return process.env.GEMINI_TTS_MODEL || GEMINI_DEFAULT_TTS_MODEL;
}

export function geminiTtsVoice(override?: string): string {
  return override || process.env.GEMINI_TTS_VOICE || GEMINI_DEFAULT_TTS_VOICE;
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
  maxAttempts = MAX_ATTEMPTS,
): Promise<Response> {
  let lastErr = "";
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let res: Response;
    try {
      const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
      const signal = init.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal;
      res = await fetch(url, { ...init, signal });
    } catch (e) {
      if (init.signal?.aborted) throw e;
      lastErr = `${label} network: ${e instanceof Error ? e.message : String(e)}`;
      if (attempt < maxAttempts - 1) await sleep(backoffMs(null, attempt));
      continue;
    }
    if (res.ok) return res;
    const detail = await res.text().catch(() => "");
    lastErr = `${label} ${res.status}: ${detail.slice(0, 200)}`;
    const retriable = res.status === 429 || res.status >= 500;
    if (!retriable) throw new Error(lastErr);
    if (attempt < maxAttempts - 1) await sleep(backoffMs(res, attempt));
  }
  throw new Error(
    `${lastErr} (sem sucesso após ${maxAttempts} tentativa${maxAttempts > 1 ? "s" : ""})`,
  );
}

/** Chat completion no endpoint OpenAI-compatível do Gemini (com fallback de modelo). */
export async function geminiChat(
  body: Record<string, unknown>,
  opts?: { signal?: AbortSignal },
): Promise<GeminiChatResponse> {
  const key = geminiApiKey();
  const { model: _ignoredModel, ...rest } = body;
  const models = geminiChatModels();
  let lastErr: unknown;
  for (const model of models) {
    try {
      const res = await fetchWithRetry(
        GEMINI_CHAT_URL,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({ ...rest, model }),
          signal: opts?.signal,
        },
        `Gemini(${model})`,
        1,
      );
      return (await res.json()) as GeminiChatResponse;
    } catch (e) {
      if (opts?.signal?.aborted) throw e;
      lastErr = e;
      console.warn(`[gemini] fallback após falha em ${model}:`, e instanceof Error ? e.message : e);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Gemini indisponível em todos os modelos");
}

/**
 * Chat completion em streaming (SSE) no endpoint OpenAI-compatível do Gemini.
 * Faz fallback automático de modelo se o primário devolver 503/429/404 antes do stream iniciar.
 * Reúne o `GeminiChatResponse` completo (incluindo `tool_calls` fragmentados
 * por índice) e só chama `onDelta` para tokens de texto enquanto nenhuma
 * `tool_call` tiver aparecido na resposta.
 */
export async function geminiChatStream(
  body: Record<string, unknown>,
  opts?: { signal?: AbortSignal; onDelta?: (text: string) => void },
): Promise<GeminiChatResponse> {
  const key = geminiApiKey();
  const { model: _ignoredModel, ...rest } = body;
  const models = geminiChatModels();
  let res: Response | null = null;
  let lastErr: unknown;
  for (const model of models) {
    try {
      res = await fetchWithRetry(
        GEMINI_CHAT_URL,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${key}`,
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify({ ...rest, model, stream: true }),
          signal: opts?.signal,
        },
        `Gemini stream(${model})`,
        1,
      );
      break;
    } catch (e) {
      if (opts?.signal?.aborted) throw e;
      lastErr = e;
      console.warn(
        `[gemini] stream fallback após falha em ${model}:`,
        e instanceof Error ? e.message : e,
      );
    }
  }
  if (!res) {
    throw lastErr instanceof Error ? lastErr : new Error("Gemini indisponível em todos os modelos");
  }

  if (!res.body) {
    return (await res.json()) as GeminiChatResponse;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let finishReason: string | null = null;
  let sawToolCalls = false;
  const toolCallsMap = new Map<
    number,
    {
      id?: string;
      type?: "function";
      function: { name: string; arguments: string };
      extra_content?: Record<string, unknown>;
    }
  >();

  const processLine = (rawLine: string) => {
    const line = rawLine.trim();
    if (!line || line.startsWith(":") || !line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;

    let chunk: GeminiChatStreamChunk;
    try {
      chunk = JSON.parse(data) as GeminiChatStreamChunk;
    } catch (e) {
      console.warn("[gemini] chunk SSE inválido:", e);
      return;
    }

    const choice = chunk.choices?.[0];
    if (!choice) return;
    if (choice.finish_reason) finishReason = choice.finish_reason;

    const delta = choice.delta;
    if (delta?.tool_calls?.length) {
      sawToolCalls = true;
      for (const tc of delta.tool_calls) {
        const idx = tc.index ?? 0;
        let entry = toolCallsMap.get(idx);
        if (!entry) {
          entry = { type: "function", function: { name: "", arguments: "" } };
          toolCallsMap.set(idx, entry);
        }
        if (tc.id) entry.id = tc.id;
        if (tc.type) entry.type = tc.type;
        if (tc.function?.name) entry.function.name += tc.function.name;
        if (tc.function?.arguments) entry.function.arguments += tc.function.arguments;
        if (tc.extra_content) entry.extra_content = tc.extra_content;
      }
    }

    if (delta?.content) {
      content += delta.content;
      if (!sawToolCalls && opts?.onDelta) opts.onDelta(delta.content);
    }
  };

  try {
    while (true) {
      if (opts?.signal?.aborted) {
        await reader.cancel().catch(() => {});
        throw opts.signal.reason ?? new Error("aborted");
      }
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) processLine(line);
    }
    buffer += decoder.decode();
    if (buffer.trim()) processLine(buffer);
  } finally {
    reader.releaseLock();
  }

  const toolCalls = Array.from(toolCallsMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([, tc]) => tc);

  return {
    choices: [
      {
        finish_reason: finishReason,
        message: {
          content: content || undefined,
          tool_calls: toolCalls.length ? toolCalls : undefined,
        },
      },
    ],
  };
}

function parseSampleRate(mimeType: string): number {
  const match = /rate=(\d+)/i.exec(mimeType);
  const rate = match ? Number.parseInt(match[1], 10) : 24000;
  return Number.isFinite(rate) && rate > 0 ? rate : 24000;
}

/** Embrulha PCM 16-bit mono little-endian num header WAV padrão de 44 bytes. */
function pcmToWav(pcm: Buffer, sampleRate = 24000, channels = 1, bitDepth = 16): ArrayBuffer {
  const byteRate = (sampleRate * channels * bitDepth) / 8;
  const blockAlign = (channels * bitDepth) / 8;
  const out = new ArrayBuffer(44 + pcm.byteLength);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, "data");
  view.setUint32(40, pcm.byteLength, true);
  new Uint8Array(out, 44).set(pcm);
  return out;
}

/**
 * Sintetiza fala via Gemini TTS (REST `generateContent`).
 * Se o modelo devolver PCM (`L16` / `pcm`), envolve em WAV (44 bytes);
 * se já vier `audio/wav`/`audio/mpeg`, devolve os bytes diretamente.
 */
export async function geminiSynthesizeSpeech(
  text: string,
  opts?: { voiceName?: string; signal?: AbortSignal },
): Promise<{ audio: ArrayBuffer; contentType: string }> {
  const key = geminiApiKey();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiTtsModel()}:generateContent`;
  const voiceName = geminiTtsVoice(opts?.voiceName);
  const res = await fetchWithRetry(
    url,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      }),
      signal: opts?.signal,
    },
    "Gemini TTS",
  );
  const json = (await res.json()) as GeminiTtsResponse;
  const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  const inline = part?.inlineData;
  if (!inline?.data) {
    throw new Error("Gemini TTS não retornou áudio.");
  }

  const rawBuf = Buffer.from(inline.data, "base64");
  const mimeType = inline.mimeType || "audio/L16;codec=pcm;rate=24000";
  const mimeBase = mimeType.split(";")[0]?.trim().toLowerCase() || "audio/wav";

  if (mimeBase.includes("l16") || mimeBase.includes("pcm")) {
    return {
      audio: pcmToWav(rawBuf, parseSampleRate(mimeType)),
      contentType: "audio/wav",
    };
  }

  const ab = new ArrayBuffer(rawBuf.byteLength);
  new Uint8Array(ab).set(rawBuf);
  return { audio: ab, contentType: mimeBase };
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
