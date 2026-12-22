// Extração de texto de anexos PDF (usado por app/api/toube/anexo/route.ts).
// Toda falha vira Error com mensagem amigável em PT-BR (a rota transforma em 422).

import { extractText, getDocumentProxy } from "unpdf";

export async function extractFromPdf(buf: ArrayBuffer): Promise<{ kind: "pdf"; text: string }> {
  let clean: string;
  try {
    const pdf = await getDocumentProxy(new Uint8Array(buf));
    const { text } = await extractText(pdf, { mergePages: true });
    clean = (Array.isArray(text) ? text.join(" ") : text).replace(/\s+/g, " ").trim();
  } catch {
    throw new Error("Não consegui ler esse PDF.");
  }
  if (!clean) throw new Error("Esse PDF não tem texto extraível (talvez seja escaneado).");
  return { kind: "pdf", text: clean };
}
