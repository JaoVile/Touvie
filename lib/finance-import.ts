export type ParsedStatementRow = {
  occurred_on: string; // YYYY-MM-DD
  amount_cents: number; // sempre positivo
  kind: "income" | "expense";
  description: string;
};

function parseAmountBRorUS(raw: string): number | null {
  const cleaned = raw.replace(/[R$\s"]/g, "").trim();
  if (!cleaned) return null;
  const hasComma = cleaned.includes(",");
  const hasDot = cleaned.includes(".");
  let normalized = cleaned;
  if (hasComma && hasDot) {
    normalized =
      cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
        ? cleaned.replace(/\./g, "").replace(",", ".")
        : cleaned.replace(/,/g, "");
  } else if (hasComma) {
    normalized = cleaned.replace(",", ".");
  }
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value === 0) return null;
  return Math.round(value * 100);
}

function parseDateISO(raw: string): string | null {
  const s = raw.replace(/"/g, "").trim();
  // YYYY-MM-DD
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  // DD/MM/YYYY ou DD-MM-YYYY
  const br = /^(\d{2})[/-](\d{2})[/-](\d{4})/.exec(s);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  // OFX YYYYMMDD
  const ofx = /^(\d{4})(\d{2})(\d{2})/.exec(s);
  if (ofx) return `${ofx[1]}-${ofx[2]}-${ofx[3]}`;
  return null;
}

export function parseOFX(content: string): ParsedStatementRow[] {
  const blocks = content.split(/<STMTTRN>/i).slice(1);
  const rows: ParsedStatementRow[] = [];
  for (const block of blocks) {
    const dtMatch = /<DTPOSTED>([^<\r\n]+)/i.exec(block);
    const amtMatch = /<TRNAMT>([^<\r\n]+)/i.exec(block);
    const memoMatch = /<MEMO>([^<\r\n]+)/i.exec(block) ?? /<NAME>([^<\r\n]+)/i.exec(block);
    const date = dtMatch ? parseDateISO(dtMatch[1]) : null;
    const centsSigned = amtMatch ? parseAmountBRorUS(amtMatch[1]) : null;
    if (!date || centsSigned === null) continue;
    rows.push({
      occurred_on: date,
      amount_cents: Math.abs(centsSigned),
      kind: centsSigned > 0 ? "income" : "expense",
      description: (memoMatch?.[1] ?? "Lançamento OFX").trim().slice(0, 200),
    });
  }
  return rows;
}

function splitCSVLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

export function parseCSV(content: string): ParsedStatementRow[] {
  const lines = content
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headerLine = lines[0];
  const sep = headerLine.split(";").length >= headerLine.split(",").length ? ";" : ",";
  const headers = splitCSVLine(headerLine, sep).map((h) =>
    h
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .replace(/"/g, ""),
  );

  const dateIdx = headers.findIndex((h) => /(data|date|dt)/.test(h));
  const amtIdx = headers.findIndex((h) => /(valor|amount|value|quantia)/.test(h));
  const descIdx = headers.findIndex((h) => /(descr|hist|title|titulo|memo|estab|nome)/.test(h));

  const dI = dateIdx >= 0 ? dateIdx : 0;
  const aI = amtIdx >= 0 ? amtIdx : Math.min(2, headers.length - 1);
  const tI = descIdx >= 0 ? descIdx : Math.min(1, headers.length - 1);

  const rows: ParsedStatementRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCSVLine(lines[i], sep);
    if (cols.length <= Math.max(dI, aI)) continue;
    const date = parseDateISO(cols[dI] ?? "");
    const centsSigned = parseAmountBRorUS(cols[aI] ?? "");
    if (!date || centsSigned === null) continue;
    const desc = (cols[tI] ?? "Lançamento CSV").replace(/"/g, "").trim().slice(0, 200);
    rows.push({
      occurred_on: date,
      amount_cents: Math.abs(centsSigned),
      kind: centsSigned > 0 ? "income" : "expense",
      description: desc || "Lançamento CSV",
    });
  }
  return rows;
}

export function parseStatementFile(filename: string, content: string): ParsedStatementRow[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".ofx") || /<OFX>/i.test(content)) {
    return parseOFX(content);
  }
  return parseCSV(content);
}
