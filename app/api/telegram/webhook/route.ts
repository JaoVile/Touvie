import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Integração do Telegram desativada: as notificações do Touvie agora são
 * entregues exclusivamente pelo app (Push nativo / lembretes locais).
 */
export async function POST() {
  return NextResponse.json({ ok: false, error: "telegram_disabled" }, { status: 410 });
}
