import { geminiSynthesizeSpeech } from "@/lib/gemini";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

// Voz do Vie — Gemini TTS na nuvem (funciona na Vercel, sem binário local).
export const runtime = "nodejs";
export const maxDuration = 60;

// Whitelist opcional de vozes Gemini TTS. O id legado "hyunsu8" (salvo no
// localStorage de clientes antigos) cai no default (GEMINI_TTS_VOICE ou "Puck").
const GEMINI_VOICES = new Set([
  "Puck",
  "Charon",
  "Kore",
  "Fenrir",
  "Aoede",
  "Leda",
  "Orus",
  "Zephyr",
]);

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

  let text = "";
  let voice = "";
  try {
    const body = (await req.json()) as { text?: unknown; voice?: unknown };
    text = String(body.text ?? "");
    voice = String(body.voice ?? "");
  } catch {
    return NextResponse.json({ error: "json inválido" }, { status: 400 });
  }
  text = text.trim().slice(0, 2000); // teto pra não gerar áudios gigantes
  if (!text) return NextResponse.json({ error: "texto vazio" }, { status: 400 });

  const voiceName = GEMINI_VOICES.has(voice) ? voice : undefined;

  try {
    const { audio, contentType } = await geminiSynthesizeSpeech(text, {
      voiceName,
      signal: req.signal,
    });
    return new Response(audio, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (e) {
    console.error("[api/toube/voz] erro na síntese Gemini TTS:", e);
    return NextResponse.json(
      { error: "Síntese de voz indisponível agora. Tente novamente em instantes." },
      { status: 503 },
    );
  }
}
