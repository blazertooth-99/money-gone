const WORD_UNITS: Record<string, number> = {
  nol: 0,
  satu: 1,
  se: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
  sebelas: 11,
};

const IDR_CURRENCY_REGEX =
  /(?:rp\.?|idr)\s*(\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\d)/gi;

const SLANG_AMOUNT_REGEX =
  /\b(\d+(?:[.,]\d+)?)\s*(jt|juta|miliar|rb|ribu|k)\b/gi;

const BARE_THOUSANDS_REGEX = /\b(\d{1,3}(?:\.\d{3})+)(?:,(\d{2}))?\b/g;

const OCR_CURRENCY_REGEX =
  /(?:r[pP]\.?|idr)\s*([0-9OoIl|SsBb]{1,3}(?:\s*[.,]\s*[0-9OoIl|SsBb]{3})+|[0-9OoIl|SsBb]{3,9})(?:[.,]([0-9OoIl|]{1,2}))?(?!\d)/gi;

const OCR_THOUSANDS_REGEX =
  /(?:^|[^\d])([0-9OoIl|SsBb]{1,3}(?:\s*[.,]\s*[0-9OoIl|SsBb]{3})+)(?:[.,]([0-9OoIl|]{1,2}))?(?=$|[^\d])/g;

const OCR_SPACED_THOUSANDS_REGEX =
  /(?:^|[^\d])([1-9][0-9OoIl|]{0,2}\s+[0-9OoIl|]{3}(?:\s+[0-9OoIl|]{3})?)(?=$|[^\d])/g;

function fixOcrNumericChars(raw: string): string {
  return raw
    .replace(/[Oo]/g, "0")
    .replace(/[Il|]/g, "1")
    .replace(/[Ss]/g, "5")
    .replace(/[B]/g, "8");
}

export function normalizeOcrNumericToken(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;

  // Only convert OCR lookalike letters when token already contains digits or separators
  if (!/\d/.test(trimmed)) return 0;

  const fixed = fixOcrNumericChars(trimmed)
    .replace(/\s*([.,])\s*/g, "$1")
    .replace(/\s+/g, "");

  return normalizeFormattedInteger(fixed);
}

const PHONE_NUMBER_REGEX =
  /(?:(?:\+?\d{1,3}[\s.-]?)?\(?0?\d{2,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,5}\b|\b(?:\+?62|0)8\d{7,12}\b)/g;

const TIME_DURATION_REGEX =
  /\b\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s*(?:am|pm|wib|wita|wit))?\b/gi;

export function stripPhoneNumbersAndNoise(line: string): string {
  return line
    .replace(PHONE_NUMBER_REGEX, " ")
    .replace(TIME_DURATION_REGEX, " ");
}

export function extractAmountsFromOcrLine(
  line: string,
  options?: { allowPlainTrailing?: boolean }
): number[] {
  const results: number[] = [];
  const pushValid = (n: number) => {
    // Filter out tiny quantities (<100) and absurd IDs/barcodes (>500M)
    if (n >= 100 && n <= 500_000_000) {
      results.push(n);
    }
  };

  const sanitized = stripPhoneNumbersAndNoise(line);

  // 1. Explicit Rp / IDR tokens (with OCR typo tolerance)
  OCR_CURRENCY_REGEX.lastIndex = 0;
  let m: RegExpExecArray | null = OCR_CURRENCY_REGEX.exec(sanitized);
  while (m !== null) {
    if (m[1]) pushValid(normalizeOcrNumericToken(m[1]));
    m = OCR_CURRENCY_REGEX.exec(sanitized);
  }
  if (results.length > 0) return results;

  // 2. Thousand-separated numbers (e.g. 12.500, 12,500, 12 . 500, 12.5OO)
  OCR_THOUSANDS_REGEX.lastIndex = 0;
  m = OCR_THOUSANDS_REGEX.exec(sanitized);
  while (m !== null) {
    if (m[1]) pushValid(normalizeOcrNumericToken(m[1]));
    m = OCR_THOUSANDS_REGEX.exec(sanitized);
  }
  if (results.length > 0) return results;

  // 3. Space-separated thousands (e.g. "TOTAL 12 500")
  OCR_SPACED_THOUSANDS_REGEX.lastIndex = 0;
  m = OCR_SPACED_THOUSANDS_REGEX.exec(sanitized);
  while (m !== null) {
    if (m[1]) pushValid(normalizeOcrNumericToken(m[1]));
    m = OCR_SPACED_THOUSANDS_REGEX.exec(sanitized);
  }
  if (results.length > 0) return results;

  // 4. Fallback plain integer at end of line (only when explicitly allowed or >= 1000)
  const allowPlain = options?.allowPlainTrailing ?? true;
  if (allowPlain) {
    const trailingPlain = /(?:^|\s)([1-9]\d{2,7})(?:[.,]\d{2})?\s*$/.exec(
      sanitized.trim()
    );
    if (trailingPlain?.[1]) {
      const parsed = Number.parseInt(trailingPlain[1], 10) || 0;
      if (parsed >= 500) {
        pushValid(parsed);
      }
    }
  }

  return results;
}

export function normalizeFormattedInteger(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, "");
  if (!cleaned) return 0;

  // Indonesian format: 1.250.000,00 or 25.000
  if (/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(cleaned)) {
    const intPart = cleaned.split(",")[0] ?? "0";
    return Number.parseInt(intPart.replace(/\./g, ""), 10) || 0;
  }

  // International format: 1,250,000.00 or 25,000
  if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(cleaned)) {
    const intPart = cleaned.split(".")[0] ?? "0";
    return Number.parseInt(intPart.replace(/,/g, ""), 10) || 0;
  }

  // Plain digits with optional decimal cents: 25000 or 25000.00 or 25000,00
  const plainMatch = /^(\d+)(?:[.,]\d{1,2})?$/.exec(cleaned);
  if (plainMatch?.[1]) {
    return Number.parseInt(plainMatch[1], 10) || 0;
  }

  return 0;
}

export function extractAllCurrencyAmounts(text: string): number[] {
  const amounts: number[] = [];
  IDR_CURRENCY_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null = IDR_CURRENCY_REGEX.exec(text);
  while (match !== null) {
    const numStr = match[1] ?? "";
    const parsed = normalizeFormattedInteger(numStr);
    if (parsed > 0) {
      amounts.push(parsed);
    }
    match = IDR_CURRENCY_REGEX.exec(text);
  }
  return amounts;
}

export function extractSlangAmount(text: string): number {
  const lower = text.toLowerCase();

  // Compound: "2 juta 500" or "2 juta 500 ribu"
  const compoundJuta =
    /\b(\d+)\s*(?:jt|juta)\s+(\d{1,3})(?:\s*(?:rb|ribu|k))?\b/i.exec(lower);
  if (compoundJuta?.[1] && compoundJuta[2]) {
    const millions = Number.parseInt(compoundJuta[1], 10) * 1_000_000;
    const sub = Number.parseInt(compoundJuta[2], 10);
    const extra = sub < 1000 ? sub * 1_000 : sub;
    return Math.trunc(millions + extra);
  }

  // Numeric + Indonesian unit: 25rb, 25k, 1,5 juta, 50 ribu
  SLANG_AMOUNT_REGEX.lastIndex = 0;
  const slangMatch = SLANG_AMOUNT_REGEX.exec(lower);
  if (slangMatch?.[1] && slangMatch[2]) {
    const num = Number.parseFloat(slangMatch[1].replace(",", "."));
    const unit = slangMatch[2];
    if (Number.isFinite(num) && num > 0) {
      if (unit === "jt" || unit === "juta") return Math.round(num * 1_000_000);
      if (unit === "miliar") return Math.round(num * 1_000_000_000);
      return Math.round(num * 1_000);
    }
  }

  // Digit + "puluh ribu" / "ratus ribu" (e.g. "50 puluh ribu" or "5 puluh ribu")
  const digitPuluhRibu = /\b(\d+)\s+puluh\s+(?:ribu|rb)\b/i.exec(lower);
  if (digitPuluhRibu?.[1]) {
    const n = Number.parseInt(digitPuluhRibu[1], 10);
    if (n > 0) return n >= 10 ? n * 1_000 : n * 10_000;
  }

  const spoken = parseIndonesianSpokenNumber(lower);
  if (spoken > 0) return spoken;

  return 0;
}

export function parseIndonesianSpokenNumber(text: string): number {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let total = 0;
  let current = 0;
  let foundNumberToken = false;

  for (const token of tokens) {
    if (token === "setengah") {
      current += 0.5;
      foundNumberToken = true;
    } else if (token === "seratus") {
      current += 100;
      foundNumberToken = true;
    } else if (token === "seribu") {
      total += (current || 1) * 1_000;
      current = 0;
      foundNumberToken = true;
    } else if (token === "sejuta") {
      total += (current || 1) * 1_000_000;
      current = 0;
      foundNumberToken = true;
    } else if (token in WORD_UNITS) {
      current += WORD_UNITS[token] ?? 0;
      foundNumberToken = true;
    } else if (token === "belas") {
      current = current > 0 ? current + 10 : 10;
      foundNumberToken = true;
    } else if (token === "puluh") {
      current = (current || 1) * 10;
      foundNumberToken = true;
    } else if (token === "ratus") {
      current = (current || 1) * 100;
      foundNumberToken = true;
    } else if (token === "ribu" || token === "rb") {
      if (!foundNumberToken) continue;
      total += (current || 1) * 1_000;
      current = 0;
    } else if (token === "juta" || token === "jt") {
      if (!foundNumberToken) continue;
      total += (current || 1) * 1_000_000;
      current = 0;
    } else if (/^\d+$/.test(token) && foundNumberToken) {
      current += Number.parseInt(token, 10);
    }
  }

  if (!foundNumberToken) return 0;
  return Math.round(total + current);
}

export function extractFirstAmount(text: string): number {
  const currencyAmounts = extractAllCurrencyAmounts(text);
  if (currencyAmounts[0]) return currencyAmounts[0];

  const slang = extractSlangAmount(text);
  if (slang > 0) return slang;

  BARE_THOUSANDS_REGEX.lastIndex = 0;
  const bare = BARE_THOUSANDS_REGEX.exec(text);
  if (bare?.[1]) {
    const parsed = normalizeFormattedInteger(bare[1]);
    if (parsed >= 100) return parsed;
  }

  return 0;
}

export function extractAdminFee(text: string): number {
  const adminRegex =
    /(?:biaya\s*(?:admin|transaksi|layanan|penanganan|transfer)|admin\s*fee|admin)\s*[:=]?\s*(?:rp\.?|idr)?\s*(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?\s*(?:rb|ribu|k)?)/i;
  const match = adminRegex.exec(text);
  if (!match?.[1]) return 0;

  const raw = match[1].trim();
  const slang = extractSlangAmount(raw);
  if (slang > 0) return slang;

  return normalizeFormattedInteger(raw);
}
