import { createPluggyConnectToken } from "@/lib/pluggy";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  let itemId: string | undefined;
  try {
    const body = (await req.json()) as { itemId?: unknown };
    if (typeof body?.itemId === "string" && body.itemId.trim()) {
      itemId = body.itemId.trim();
    }
  } catch {
    // Corpo vazio é permitido: cria token para nova conexão do usuário autenticado.
  }

  try {
    const accessToken = await createPluggyConnectToken({
      clientUserId: user.id,
      itemId,
      avoidDuplicates: true,
    });
    return NextResponse.json({ accessToken });
  } catch (err) {
    const message = err instanceof Error ? err.message : "connect_token_failed";
    const status = message.includes("não configurado") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
