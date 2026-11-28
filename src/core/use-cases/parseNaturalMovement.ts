import type { ExpenseCategory, IncomeSource, MovementType, PaymentAccount } from '../domain/models/types';
import { parseMoney } from './parseMoney';

export interface NaturalMovementContext {
  now: Date;
  accounts: PaymentAccount[];
  expenseCategories: ExpenseCategory[];
  incomeSources: IncomeSource[];
}

export interface ParsedNaturalMovement {
  type: MovementType;
  amountCents?: number;
  description?: string;
  date?: Date;
  accountId?: string;
  toAccountId?: string;
  expenseCategoryId?: string;
  incomeSourceId?: string;
  matchedFields: Array<'amount' | 'account' | 'category' | 'date' | 'type'>;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const INCOME_VERB_RE = /\b(recibi|gane|cobre|ingreso|deposito|me pagaron|pagaron|sueldo|bono|reembolso)\b/i;
const TRANSFER_VERB_RE = /\b(transferi|movi|pase|transferencia)\b/i;
const EXPENSE_VERB_RE = /\b(gaste|pague|compre|saque|gasto|pago)\b/i;

const CATEGORY_HINTS: Array<{ keywords: RegExp; categoryPattern: RegExp }> = [
  {
    keywords: /\b(almuerzo|cena|desayuno|menu|comida|pollo|cafe|pan|supermercado|mercado|restaurante|chifa|ceviche|pizza|hamburguesa|bodega|tambo|wong|metro|plaza vea|vivanda|rappi|pedidosya)\b/i,
    categoryPattern: /aliment|comid|restaur|super|mercado/i,
  },
  {
    keywords: /\b(taxi|uber|indrive|didi|cabify|bus|combi|metropolitano|corredor|tren|pasaje|gasolina|combustible|estacionamiento|peaje)\b/i,
    categoryPattern: /transport|movil|auto|viaj/i,
  },
  {
    keywords: /\b(alquiler|renta|luz|agua|internet|celular|telefono|mantenimiento|gas|cable|claro|movistar|entel|bitel|sedapal|enel|luz del sur)\b/i,
    categoryPattern: /viviend|hogar|servic|casa|alquiler/i,
  },
  {
    keywords: /\b(farmacia|botica|inkafarma|mifarma|medico|doctor|clinica|salud|consulta|dentista|medicina|pastilla)\b/i,
    categoryPattern: /salud|medic|bienestar/i,
  },
  {
    keywords: /\b(cine|netflix|spotify|disney|hbo|bar|salida|fiesta|ropa|zapatillas|juego|regalo|concierto|suscripcion)\b/i,
    categoryPattern: /entreten|ocio|gusto|deseo|compra|personal|diversion/i,
  },
  {
    keywords: /\b(curso|libro|universidad|colegio|maestria|academia|clase|educacion)\b/i,
    categoryPattern: /educac|estudi/i,
  },
  {
    keywords: /\b(ahorro|fondo|inversion|emergencia|reserva)\b/i,
    categoryPattern: /ahorr|inversion|fondo/i,
  },
];

function parseAmountFromText(raw: string): { cents?: number; matchText?: string } {
  // Match optional currency marker + integer/decimal number, avoiding dates like 2026-11-27 or 12/05
  const currencyFirst = raw.match(/(?:s\/\.?|pen)\s*(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)/i);
  if (currencyFirst) {
    const rawNum = `${currencyFirst[1].replace(/,/g, '')}${currencyFirst[2] ? `.${currencyFirst[2]}` : ''}`;
    try {
      const cents = parseMoney(rawNum);
      if (cents > 0) return { cents, matchText: currencyFirst[0] };
    } catch { /* fall through */ }
  }

  const solesAfter = raw.match(/(?<![/\-:\d])(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:soles?|sol|s\/\.?)\b/i);
  if (solesAfter) {
    const rawNum = `${solesAfter[1].replace(/,/g, '')}${solesAfter[2] ? `.${solesAfter[2]}` : ''}`;
    try {
      const cents = parseMoney(rawNum);
      if (cents > 0) return { cents, matchText: solesAfter[0] };
    } catch { /* fall through */ }
  }

  const standalone = raw.match(/(?<![/\-:\d])(\d{1,3}(?:,\d{3})+|\d+)(?:[.,](\d{1,2}))?(?![/\-:\d])/);
  if (standalone) {
    const rawNum = `${standalone[1].replace(/,/g, '')}${standalone[2] ? `.${standalone[2]}` : ''}`;
    try {
      const cents = parseMoney(rawNum);
      if (cents > 0) return { cents, matchText: standalone[0] };
    } catch { /* ignore */ }
  }

  return {};
}

function findAccountMatches(normText: string, accounts: PaymentAccount[]): Array<{ account: PaymentAccount; index: number; token: string }> {
  const active = accounts.filter(a => !a.archived && !a.deleted_at);
  const hits: Array<{ account: PaymentAccount; index: number; token: string }> = [];

  for (const account of active) {
    const normName = normalize(account.name);
    if (!normName) continue;
    const candidates = [normName, ...normName.split(/\s+/).filter(w => w.length >= 3 && !['cuenta', 'tarjeta', 'debito', 'credito', 'banco'].includes(w))];
    for (const token of candidates) {
      const re = new RegExp(`(?<!\\p{L})${escapeRegex(token)}(?!\\p{L})`, 'iu');
      const m = re.exec(normText);
      if (m) {
        hits.push({ account, index: m.index, token });
        break;
      }
    }
  }

  return hits.sort((a, b) => a.index - b.index);
}

function findCategoryMatch(normText: string, categories: ExpenseCategory[]): { category: ExpenseCategory; token?: string } | undefined {
  for (const cat of categories) {
    const normCat = normalize(cat.name);
    if (!normCat) continue;
    const re = new RegExp(`(?<!\\p{L})${escapeRegex(normCat)}(?!\\p{L})`, 'iu');
    if (re.test(normText)) return { category: cat, token: normCat };
  }

  for (const hint of CATEGORY_HINTS) {
    if (!hint.keywords.test(normText)) continue;
    const found = categories.find(cat => hint.categoryPattern.test(normalize(cat.name)));
    if (found) return { category: found };
  }

  return undefined;
}

function findIncomeSourceMatch(normText: string, sources: IncomeSource[]): IncomeSource | undefined {
  for (const source of sources) {
    const normSource = normalize(source.name);
    if (!normSource) continue;
    const re = new RegExp(`(?<!\\p{L})${escapeRegex(normSource)}(?!\\p{L})`, 'iu');
    if (re.test(normText)) return source;
  }
  return undefined;
}

function parseRelativeDate(normText: string, now: Date): { date?: Date; token?: string } {
  if (/\banteayer\b/i.test(normText)) {
    const d = new Date(now);
    d.setDate(d.getDate() - 2);
    return { date: d, token: 'anteayer' };
  }
  if (/\bayer\b/i.test(normText)) {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    return { date: d, token: 'ayer' };
  }
  if (/\bhoy\b/i.test(normText)) {
    return { date: new Date(now), token: 'hoy' };
  }
  return {};
}

function cleanDescription(raw: string, removals: string[]): string | undefined {
  let text = raw;
  for (const part of removals) {
    if (!part) continue;
    text = text.replace(new RegExp(escapeRegex(part), 'gi'), ' ');
  }
  // Remove leading/trailing boilerplate Spanish verbs and prepositions (Unicode-aware boundaries for accented endings)
  text = text
    .replace(/(?<!\p{L})(?:gast[eé]|pagu[eé]|compr[eé]|saqu[eé]|recib[ií]|gan[eé]|cobr[eé]|transfer[ií]|mov[ií]|pas[eé]|me pagaron)(?!\p{L})/giu, ' ')
    .replace(/(?<!\p{L})(?:hoy|ayer|anteayer)(?!\p{L})/giu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip boundary prepositions/articles cleanly without breaking interior phrases like "pollo a la brasa"
  let prev = '';
  while (text !== prev) {
    prev = text;
    text = text
      .replace(/^(?:en|con|por|de|del|para|desde|hacia|a|el|la|los|las|un|una|mi|mis)(?!\p{L})\s*/iu, '')
      .replace(/\s*(?<!\p{L})(?:en|con|por|de|del|para|desde|hacia|a|el|la|los|las|un|una|mi|mis)$/iu, '')
      .replace(/^[.,;:\-\s]+|[.,;:\-\s]+$/g, '')
      .trim();
  }

  if (!text) return undefined;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Pure, 100% offline deterministic natural-language parser for Spanish (Peru/LatAm)
 * financial quick-entry phrases such as "25 almuerzo yape" or "gasté 14.50 taxi efectivo ayer".
 * Always returns suggestions for human review — never auto-saves.
 */
export function parseNaturalMovement(rawText: string, context: NaturalMovementContext): ParsedNaturalMovement {
  const trimmed = rawText.trim();
  const normText = normalize(trimmed);
  const matchedFields: ParsedNaturalMovement['matchedFields'] = [];

  let type: MovementType = 'EXPENSE';
  if (TRANSFER_VERB_RE.test(normText)) {
    type = 'TRANSFER';
    matchedFields.push('type');
  } else if (INCOME_VERB_RE.test(normText) && !EXPENSE_VERB_RE.test(normText)) {
    type = 'INCOME';
    matchedFields.push('type');
  }

  const { cents: amountCents, matchText: amountToken } = parseAmountFromText(trimmed);
  if (amountCents !== undefined) matchedFields.push('amount');

  const { date, token: dateToken } = parseRelativeDate(normText, context.now);
  if (date) matchedFields.push('date');

  const accountHits = findAccountMatches(normText, context.accounts);
  let accountId: string | undefined;
  let toAccountId: string | undefined;
  const removals: string[] = [];

  if (amountToken) removals.push(amountToken);
  if (dateToken) removals.push(dateToken);

  if (accountHits.length > 0) {
    accountId = accountHits[0].account.id;
    matchedFields.push('account');
    removals.push(accountHits[0].token);
    if (type === 'TRANSFER' && accountHits.length > 1 && accountHits[1].account.id !== accountId) {
      toAccountId = accountHits[1].account.id;
      removals.push(accountHits[1].token);
    }
  }

  let expenseCategoryId: string | undefined;
  let incomeSourceId: string | undefined;

  if (type === 'EXPENSE') {
    const catMatch = findCategoryMatch(normText, context.expenseCategories);
    if (catMatch) {
      expenseCategoryId = catMatch.category.id;
      matchedFields.push('category');
    }
  } else if (type === 'INCOME') {
    const sourceMatch = findIncomeSourceMatch(normText, context.incomeSources);
    if (sourceMatch) {
      incomeSourceId = sourceMatch.id;
      matchedFields.push('category');
    }
  }

  const description = cleanDescription(trimmed, removals);

  return {
    type,
    amountCents,
    description,
    date,
    accountId,
    toAccountId,
    expenseCategoryId,
    incomeSourceId,
    matchedFields,
  };
}
