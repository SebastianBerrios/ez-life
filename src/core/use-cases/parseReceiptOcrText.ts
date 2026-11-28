import { parseMoney } from './parseMoney';

export type ReceiptAccountHint = 'yape' | 'plin' | 'bcp' | 'interbank' | 'bbva' | 'scotiabank';
export type ReceiptProvider = 'yape' | 'plin' | 'voucher' | 'boleta';

export interface ParsedReceiptOcr {
  type: 'EXPENSE' | 'INCOME';
  amountCents?: number;
  description?: string;
  date?: Date;
  accountHint?: ReceiptAccountHint;
  provider?: ReceiptProvider;
  confidence: 'high' | 'medium' | 'low';
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const SPANISH_MONTHS: Record<string, number> = {
  ene: 0, enero: 0,
  feb: 1, febrero: 1,
  mar: 2, marzo: 2,
  abr: 3, abril: 3,
  may: 4, mayo: 4,
  jun: 5, junio: 5,
  jul: 6, julio: 6,
  ago: 7, agosto: 7,
  sep: 8, set: 8, septiembre: 8, setiembre: 8,
  oct: 9, octubre: 9,
  nov: 10, noviembre: 10,
  dic: 11, diciembre: 11,
};

/**
 * Parses a numeric token like "1,250.50", "1.250,50", "25.50", "25,50" or "25"
 * into positive integer cents without floating-point arithmetic.
 */
function parseNumericTokenToCents(rawNumber: string): number | undefined {
  const cleaned = rawNumber.trim().replace(/\s+/g, '');
  if (!cleaned) return undefined;

  let normalized = cleaned;
  // Format like 1.250,50 (European/LatAm thousands dot + comma decimal)
  if (/^\d{1,3}(?:\.\d{3})+,\d{1,2}$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(cleaned)) {
    // Format like 1,250.50 or 1,250
    normalized = cleaned.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(cleaned)) {
    // Format like 25,50
    normalized = cleaned.replace(',', '.');
  }

  try {
    const cents = parseMoney(normalized);
    // Reject implausible OCR artifacts (e.g., phone numbers or 11-digit RUC numbers)
    if (cents > 0 && cents <= 100_000_000) return cents;
  } catch {
    return undefined;
  }
  return undefined;
}

const CURRENCY_AMOUNT_RE = /(?:s\s*\/\.?|pen)\s*(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+(?:[.,]\d{1,2})?)/gi;
const TOTAL_LINE_RE = /\b(importe\s*total|total\s*a\s*pagar|monto\s*total|total\s*pagado|total\s*s\/|total|monto)\b/i;
const EXCLUDE_TOTAL_LINE_RE = /\b(sub\s*total|subtotal|op\.?\s*gravad|igv|descuento|comision|vuelto|cambio)\b/i;

function extractAmountCents(lines: string[], fullText: string): number | undefined {
  // 1. Prioritize explicit TOTAL / IMPORTE TOTAL lines (boletas and vouchers)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const norm = normalizeText(line);
    if (!TOTAL_LINE_RE.test(norm) || EXCLUDE_TOTAL_LINE_RE.test(norm)) continue;

    const combined = `${line} ${lines[i + 1] ?? ''}`;
    const currMatches = Array.from(combined.matchAll(CURRENCY_AMOUNT_RE));
    if (currMatches.length > 0) {
      const last = currMatches[currMatches.length - 1][1];
      const cents = parseNumericTokenToCents(last);
      if (cents !== undefined) return cents;
    }

    const decimalMatch = line.match(/(?<![/\-:\d])(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})(?!\d)/);
    if (decimalMatch) {
      const cents = parseNumericTokenToCents(decimalMatch[1]);
      if (cents !== undefined) return cents;
    }
  }

  // 2. Explicit S/ or PEN currency token anywhere (standard Yape / Plin layout)
  const allCurrencyMatches = Array.from(fullText.matchAll(CURRENCY_AMOUNT_RE));
  for (const match of allCurrencyMatches) {
    const cents = parseNumericTokenToCents(match[1]);
    if (cents !== undefined) return cents;
  }

  // 3. Fallback: standalone decimal amount (XX.XX) excluding dates, times, phone numbers and RUCs
  let best: number | undefined;
  for (const line of lines) {
    const norm = normalizeText(line);
    if (/\b(ruc|dni|celular|telefono|nro|operacion|codigo|hora)\b/.test(norm)) continue;
    const decMatches = line.matchAll(/(?<![/\-:\d])(\d{1,6}[.,]\d{2})(?![/\-:\d])/g);
    for (const m of decMatches) {
      const cents = parseNumericTokenToCents(m[1]);
      if (cents !== undefined && (best === undefined || cents > best)) {
        best = cents;
      }
    }
  }
  return best;
}

function buildValidDate(year: number, monthIndex: number, day: number, hour = 12, minute = 0): Date | undefined {
  if (year < 2020 || year > 2100 || monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) {
    return undefined;
  }
  const candidate = new Date(year, monthIndex, day, hour, minute, 0, 0);
  if (candidate.getFullYear() !== year || candidate.getMonth() !== monthIndex || candidate.getDate() !== day) {
    return undefined;
  }
  return candidate;
}

function extractTimeFromText(text: string): { hour: number; minute: number } | undefined {
  const match = text.match(/\b(\d{1,2}):(\d{2})(?:\s*(a\.?\s*m\.?|p\.?\s*m\.?))?/i);
  if (!match) return undefined;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3] ? match[3].toLowerCase().replace(/[^ap]/g, '') : '';
  if (minute < 0 || minute > 59) return undefined;
  if (meridiem === 'p' && hour >= 1 && hour < 12) hour += 12;
  if (meridiem === 'a' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23) return undefined;
  return { hour, minute };
}

function extractDate(fullText: string, now?: Date): Date | undefined {
  const norm = normalizeText(fullText);
  const time = extractTimeFromText(norm);

  // Format: "27 nov. 2026" or "05 de noviembre de 2026"
  const spanishMonthRe = /\b(\d{1,2})\s*(?:de\s+)?(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)\.?\s*(?:de\s+|del\s+)?(\d{4})?\b/i;
  const spanishMatch = norm.match(spanishMonthRe);
  if (spanishMatch) {
    const day = Number(spanishMatch[1]);
    const monthIndex = SPANISH_MONTHS[spanishMatch[2].toLowerCase()];
    const year = spanishMatch[3] ? Number(spanishMatch[3]) : (now ?? new Date()).getFullYear();
    if (monthIndex !== undefined) {
      const parsed = buildValidDate(year, monthIndex, day, time?.hour ?? 12, time?.minute ?? 0);
      if (parsed) return parsed;
    }
  }

  // Format: YYYY-MM-DD
  const isoMatch = norm.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    const parsed = buildValidDate(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
      time?.hour ?? 12,
      time?.minute ?? 0,
    );
    if (parsed) return parsed;
  }

  // Format: DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = norm.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2})\b/);
  if (dmyMatch) {
    const parsed = buildValidDate(
      Number(dmyMatch[3]),
      Number(dmyMatch[2]) - 1,
      Number(dmyMatch[1]),
      time?.hour ?? 12,
      time?.minute ?? 0,
    );
    if (parsed) return parsed;
  }

  return undefined;
}

const NOISE_LINE_RE = /^(?:[¡!]?\s*yapeaste[!]?|te yapearon|te plinearon|plin|yape|bcp|interbank|bbva|scotiabank|envio exitoso|pago exitoso|operacion exitosa|constancia|comprobante|boleta de venta(?: electronica)?|factura(?: electronica)?|ticket|destino|para|de|beneficiario|nro\.?\s*de\s*operacion|numero\s*de\s*operacion|codigo\s*de\s*seguridad|comision|gratis|compartir|ir al inicio|nuevo yapeo|ver detalle|fecha y hora|cuenta de origen|cuenta destino|moneda|soles|total|subtotal|igv|importe|monto)$/i;

function formatCleanLabel(raw: string): string {
  const trimmed = raw
    .replace(/^[¡!*\-•:\s]+|[*:\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!trimmed) return '';
  // Convert shouting ALL-CAPS merchant/person names (common on Yape/boletas) into readable Title Case
  const letters = trimmed.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
  if (letters.length >= 4 && letters === letters.toUpperCase()) {
    return trimmed
      .toLowerCase()
      .replace(/(^|\s)([a-záéíóúñ])/g, (_, sep: string, ch: string) => `${sep}${ch.toUpperCase()}`);
  }
  return trimmed;
}

function isCandidateNameLine(line: string): boolean {
  const cleaned = line.trim();
  if (cleaned.length < 3 || cleaned.length > 64) return false;
  const norm = normalizeText(cleaned).replace(/^[¡!¿?\s]+|[!?.\s]+$/g, '');
  if (NOISE_LINE_RE.test(norm)) return false;
  if (/^(?:s\s*\/\.?|pen)\s*\d/i.test(norm)) return false;
  if (/^\d[\d\s.,:/-]*$/.test(norm)) return false;
  if (/\b(ruc|nro\.?\s*de\s*operacion|codigo\s*de\s*seguridad|celular|telefono|av\.|jr\.|calle|lima\s*-|peru|www\.|http|@)\b/i.test(norm)) return false;
  if (/\b\d{1,2}\s*(?:ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic)\b/i.test(norm)) return false;
  if (/\b\d{1,2}[-/]\d{1,2}[-/]20\d{2}\b/.test(norm)) return false;
  return /[a-záéíóúñ]{2,}/i.test(cleaned);
}

function extractDescription(lines: string[], provider: ReceiptProvider | undefined): string | undefined {
  let counterparty: string | undefined;
  let note: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const norm = normalizeText(line);

    // Inline labeled fields: "Para: Juan Pérez", "De: Ana Torres", "Destino: María", "Comercio: Tambo"
    const inlineCounterparty = line.match(/^(?:para|destino|de|enviaste\s+a|pagaste\s+a|recibiste\s+de|beneficiario|comercio|razon\s+social|cliente)\s*[:\-]\s*(.+)$/i);
    if (inlineCounterparty && isCandidateNameLine(inlineCounterparty[1])) {
      counterparty = formatCleanLabel(inlineCounterparty[1]);
      continue;
    }

    // Label on its own line followed by value on the next line
    if (/^(?:para|destino|beneficiario|enviaste\s+a|pagaste\s+a|recibiste\s+de|de)$/i.test(norm) && lines[i + 1]) {
      if (isCandidateNameLine(lines[i + 1])) {
        counterparty = formatCleanLabel(lines[i + 1]);
        continue;
      }
    }

    // Optional Yape / Plin message / concept line
    const inlineNote = line.match(/^(?:mensaje|comentario|concepto|descripcion|motivo)\s*[:\-]\s*(.+)$/i);
    if (inlineNote && inlineNote[1].trim().length >= 2) {
      note = formatCleanLabel(inlineNote[1]);
      continue;
    }
  }

  // Fallback for Yape/Plin/boleta: pick the first clean human/merchant line
  if (!counterparty) {
    const startIdx = provider === 'boleta' ? 0 : 0;
    for (let i = startIdx; i < lines.length; i++) {
      if (isCandidateNameLine(lines[i])) {
        counterparty = formatCleanLabel(lines[i]);
        break;
      }
    }
  }

  if (counterparty && note && normalizeText(counterparty) !== normalizeText(note)) {
    return `${counterparty} · ${note}`;
  }
  return note ?? counterparty;
}

function detectProviderAndAccount(normText: string): { provider?: ReceiptProvider; accountHint?: ReceiptAccountHint } {
  if (/\b(yape|yapeaste|yapearon|yapeo)\b/.test(normText)) {
    return { provider: 'yape', accountHint: 'yape' };
  }
  if (/\b(plin|plinearon|plineaste)\b/.test(normText)) {
    return { provider: 'plin', accountHint: 'plin' };
  }
  if (/\b(boleta\s+de\s+venta|factura|ruc|igv|importe\s+total)\b/.test(normText)) {
    return { provider: 'boleta' };
  }
  if (/\b(bcp|banco\s+de\s+credito)\b/.test(normText)) {
    return { provider: 'voucher', accountHint: 'bcp' };
  }
  if (/\binterbank\b/.test(normText)) {
    return { provider: 'voucher', accountHint: 'interbank' };
  }
  if (/\bbbva\b/.test(normText)) {
    return { provider: 'voucher', accountHint: 'bbva' };
  }
  if (/\bscotiabank\b/.test(normText)) {
    return { provider: 'voucher', accountHint: 'scotiabank' };
  }
  return {};
}

/**
 * Pure, deterministic, 100% offline parser for OCR text extracted from Peruvian
 * Yape/Plin screenshots, bank vouchers and printed receipts (spec 018).
 * Monetary values are strictly integer cents (Principio VIII).
 */
export function parseReceiptOcrText(rawText: string, now?: Date): ParsedReceiptOcr {
  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  const fullText = lines.join('\n');
  const normText = normalizeText(fullText);

  const { provider, accountHint } = detectProviderAndAccount(normText);

  const isIncome =
    /\b(te yapearon|te plinearon|recibiste|abono recibido|te transfirieron|ingreso recibido)\b/.test(normText)
    && !/\b(yapeaste|pagaste|enviaste|transferiste)\b/.test(normText);
  const type: 'EXPENSE' | 'INCOME' = isIncome ? 'INCOME' : 'EXPENSE';

  const amountCents = extractAmountCents(lines, fullText);
  const date = extractDate(fullText, now);
  const description = extractDescription(lines, provider);

  const confidence: ParsedReceiptOcr['confidence'] =
    amountCents !== undefined && (provider !== undefined || description !== undefined)
      ? 'high'
      : amountCents !== undefined
        ? 'medium'
        : 'low';

  return {
    type,
    amountCents,
    description,
    date,
    accountHint,
    provider,
    confidence,
  };
}
