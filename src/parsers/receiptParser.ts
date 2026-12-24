import type { InputSource, TransactionType } from "@/db/schema";
import {
  extractAdminFee,
  extractAllCurrencyAmounts,
  extractAmountsFromOcrLine,
  extractFirstAmount,
} from "./amountUtils";
import { autoCategorize } from "./autoCategorizer";
import { detectInternalTransfer } from "./internalTransfer";
import type {
  CategoryKeywordSource,
  ParsedTransaction,
  ReceiptKind,
} from "./types";

const MARKETPLACE_HINT =
  /\b(shopee|tokopedia|lazada|blibli|tiktok\s*shop|total\s*pesanan|rincian\s*pesanan|ongkos\s*kirim|subtotal\s*produk)\b/i;

const MBANKING_HINT =
  /\b(m-bca|mybca|bca\s*mobile|octo\s*mobile|cimb|mandiri|livin|brimo|bni\s*mobile|gopay|dana|shopeepay|ovo|qris|bi-fast|no\.?\s*referensi|transaksi\s*berhasil|transfer\s*berhasil)\b/i;

const NON_RECEIPT_CHAT_HINT =
  /\b(whatsapp|chats?|typing\.\.\.|sedang\s*mengetik|terakhir\s*dilihat|last\s*seen|live\s*stream|stream\s*ended|followers?|following|retweet|reels|story|stories|missed\s*call|panggilan\s*tak\s*terjawab|voice\s*call|video\s*call|pesan\s*terhapus|unread|archived|arsip\s*chat|status\s*online|grup|group\s*chat|balas\s*pesan)\b/i;

const RECEIPT_STRONG_KEYWORD_REGEX =
  /\b(grand\s*total|total\s*bayar|total\s*pembayaran|total\s*belanja|total\s*tagihan|total\s*pesanan|total\s*transaksi|subtotal|sub\s*total|tunai|kembalian|kembali|kasir|struk|nota|invoice|receipt|ppn|pajak|biaya\s*(?:admin|layanan|transaksi|penanganan)|admin\s*fee|qris|bi-fast|virtual\s*account|no\.?\s*referensi|transaksi\s*berhasil|transfer\s*berhasil|pembayaran\s*berhasil|rincian\s*pesanan|ongkos\s*kirim|nominal|jumlah\s*transfer|penerima|rekening|m-bca|mybca|octo\s*mobile|livin|brimo|gopay|shopeepay|shopee|tokopedia|indomaret|alfamart|alfamidi|superindo|hypermart)\b/gi;

const RECEIPT_WEAK_KEYWORD_REGEX =
  /\b(total|bayar|tagihan|harga|diskon|potongan|voucher|qty|pcs|item|barang|merchant|toko|warung|resto|cafe|kedai|kopi|apotek|spbu|parkir|transfer|top\s*up|saldo|dana|ovo|bca|mandiri|bni|bri|cimb|idr)\b/gi;

const EXPLICIT_RP_AMOUNT_REGEX =
  /(?:r[pP]\.?|idr)\s*[0-9OoIl|SsBb]{1,3}(?:[.,\s][0-9OoIl|SsBb]{3})+|(?:r[pP]\.?|idr)\s*\d{3,9}\b/gi;

const FORMATTED_THOUSAND_PRICE_REGEX =
  /(?:^|[^\d+])([1-9]\d{0,2}(?:[.,]\d{3})+)(?:[.,]\d{2})?(?=$|[^\d])/g;

export interface ReceiptValidationResult {
  isReceipt: boolean;
  score: number;
  reason: string | null;
}

/**
 * Classifies whether OCR text looks like an actual receipt, invoice,
 * marketplace order, or m-banking/e-wallet proof rather than a random
 * screenshot (e.g. WhatsApp chat list, contacts, social media feed).
 */
export function validateReceiptText(rawText: string): ReceiptValidationResult {
  const cleaned = rawText.trim();
  if (cleaned.length < 6) {
    return {
      isReceipt: false,
      score: 0,
      reason: "Teks pada gambar terlalu sedikit untuk dibaca sebagai struk.",
    };
  }

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  // Count distinct strong financial/receipt keywords
  const strongMatches = new Set(
    (cleaned.match(RECEIPT_STRONG_KEYWORD_REGEX) ?? []).map((s) =>
      s.toLowerCase().replace(/\s+/g, " ")
    )
  );
  const weakMatches = new Set(
    (cleaned.match(RECEIPT_WEAK_KEYWORD_REGEX) ?? []).map((s) =>
      s.toLowerCase().replace(/\s+/g, " ")
    )
  );
  const explicitRpCount = (cleaned.match(EXPLICIT_RP_AMOUNT_REGEX) ?? []).length;

  // Count distinct lines that contain thousand-formatted prices (excluding phone numbers)
  let priceLineCount = 0;
  for (const line of lines) {
    if (/(?:\+?62|0)8\d{2}[\s.-]?\d{3,4}/.test(line)) continue;
    FORMATTED_THOUSAND_PRICE_REGEX.lastIndex = 0;
    if (FORMATTED_THOUSAND_PRICE_REGEX.test(line)) {
      priceLineCount += 1;
    }
  }

  // Count chat / social-app UI indicators
  const chatMatches = cleaned.match(new RegExp(NON_RECEIPT_CHAT_HINT.source, "gi")) ?? [];
  const hasChatNoise = chatMatches.length > 0;

  let score = 0;
  score += Math.min(strongMatches.size, 4) * 3;
  score += Math.min(weakMatches.size, 3) * 1;
  score += Math.min(explicitRpCount, 3) * 2;
  if (priceLineCount >= 2) score += 3;
  else if (priceLineCount === 1 && (strongMatches.size > 0 || weakMatches.size > 0)) score += 1;

  // Strong chat/social screenshot without concrete receipt/banking proof -> reject
  if (hasChatNoise && strongMatches.size === 0 && explicitRpCount === 0) {
    return {
      isReceipt: false,
      score: 0,
      reason:
        "Gambar terdeteksi sebagai tangkapan layar chat/media sosial, bukan struk atau bukti transaksi.",
    };
  }

  // Even with a stray weak word, chat UI with multiple chat cues and no strong receipt structure -> reject
  if (chatMatches.length >= 2 && strongMatches.size < 2 && explicitRpCount === 0) {
    return {
      isReceipt: false,
      score,
      reason:
        "Gambar tidak memiliki struktur struk atau bukti pembayaran yang valid.",
    };
  }

  // Require clear financial evidence (explicit Rp/IDR, strong receipt keyword, or multi-line formatted prices)
  const hasAnyValidPriceSignal =
    explicitRpCount > 0 || priceLineCount >= 2 || (priceLineCount >= 1 && strongMatches.size >= 1);

  if (score < 3 || (!hasAnyValidPriceSignal && strongMatches.size < 2)) {
    return {
      isReceipt: false,
      score,
      reason:
        "Gambar ini tidak terdeteksi sebagai struk, nota, atau bukti transfer.",
    };
  }

  return { isReceipt: true, score, reason: null };
}

// Lines that must NEVER be selected as the final payable total
const EXCLUDED_TOTAL_LINE_REGEX =
  /\b(tunai|cash|dibayar|uang\s*tunai|bayar\s*tunai|kembali|kembalian|change|diskon|discount|hemat|potongan|voucher|poin|point|ppn|pajak|tax|dpp|sub\s*total|subtotal|total\s*(?:item|qty|barang|produk|diskon|hemat|potongan|tunai|kembali|poin|ongkir))\b/i;

const PHYSICAL_TOTAL_TIER1 =
  /\b(grand\s*total|total\s*bayar|total\s*pembayaran|total\s*belanja|total\s*tagihan|total\s*akhir|total\s*harga|jumlah\s*bayar|net\s*total|amount\s*due)\b/i;

const PHYSICAL_TOTAL_TIER2 = /\b(total|tagihan|jumlah)\b/i;

const MARKETPLACE_TOTAL_TIER1 =
  /\b(total\s*pembayaran|total\s*pesanan|total\s*bayar|total\s*belanja|total\s*tagihan)\b/i;

const MBANKING_TOTAL_TIER1 =
  /\b(total\s*transaksi|total\s*bayar|total\s*pembayaran|nominal|jumlah\s*transfer|jumlah\s*bayar)\b/i;

const MBANKING_TOTAL_TIER2 = /\b(total|jumlah)\b/i;

const MONTH_NAME_MAP: Record<string, number> = {
  jan: 1,
  januari: 1,
  january: 1,
  feb: 2,
  februari: 2,
  february: 2,
  mar: 3,
  maret: 3,
  march: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  june: 6,
  jul: 7,
  juli: 7,
  july: 7,
  agu: 8,
  agt: 8,
  agustus: 8,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  okt: 10,
  oct: 10,
  oktober: 10,
  october: 10,
  nov: 11,
  november: 11,
  des: 12,
  dec: 12,
  desember: 12,
  december: 12,
};

export function detectReceiptKind(rawText: string): ReceiptKind {
  if (MARKETPLACE_HINT.test(rawText)) return "MARKETPLACE";
  if (MBANKING_HINT.test(rawText)) return "MBANKING_EWALLET";
  return "PHYSICAL";
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatValidIsoDate(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
  second = 0
): string | null {
  if (year < 2000 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)} ${pad2(hour)}:${pad2(minute)}:${pad2(second)}`;
}

export function extractReceiptDate(rawText: string): string | null {
  // 1. ISO YYYY-MM-DD [HH:mm[:ss]]
  const isoMatch =
    /\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\b/.exec(
      rawText
    );
  if (isoMatch) {
    const formatted = formatValidIsoDate(
      Number.parseInt(isoMatch[1] ?? "0", 10),
      Number.parseInt(isoMatch[2] ?? "0", 10),
      Number.parseInt(isoMatch[3] ?? "0", 10),
      isoMatch[4] ? Number.parseInt(isoMatch[4], 10) : 12,
      isoMatch[5] ? Number.parseInt(isoMatch[5], 10) : 0,
      isoMatch[6] ? Number.parseInt(isoMatch[6], 10) : 0
    );
    if (formatted) return formatted;
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YY [HH:mm[:ss]]
  const dmyMatch =
    /\b(\d{1,2})[./-](\d{1,2})[./-](20\d{2}|\d{2})(?:[\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\b/.exec(
      rawText
    );
  if (dmyMatch) {
    const rawYear = Number.parseInt(dmyMatch[3] ?? "0", 10);
    const year = rawYear < 100 ? 2000 + rawYear : rawYear;
    const formatted = formatValidIsoDate(
      year,
      Number.parseInt(dmyMatch[2] ?? "0", 10),
      Number.parseInt(dmyMatch[1] ?? "0", 10),
      dmyMatch[4] ? Number.parseInt(dmyMatch[4], 10) : 12,
      dmyMatch[5] ? Number.parseInt(dmyMatch[5], 10) : 0,
      dmyMatch[6] ? Number.parseInt(dmyMatch[6], 10) : 0
    );
    if (formatted) return formatted;
  }

  // 3. DD MMM YYYY [HH:mm] (e.g. "21 Des 2026 14:30")
  const namedMatch =
    /\b(\d{1,2})\s+([A-Za-z]{3,10})\s+(20\d{2})(?:[\s,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\b/.exec(
      rawText
    );
  if (namedMatch?.[2]) {
    const monthNum = MONTH_NAME_MAP[namedMatch[2].toLowerCase()];
    if (monthNum) {
      const formatted = formatValidIsoDate(
        Number.parseInt(namedMatch[3] ?? "0", 10),
        monthNum,
        Number.parseInt(namedMatch[1] ?? "0", 10),
        namedMatch[4] ? Number.parseInt(namedMatch[4], 10) : 12,
        namedMatch[5] ? Number.parseInt(namedMatch[5], 10) : 0,
        namedMatch[6] ? Number.parseInt(namedMatch[6], 10) : 0
      );
      if (formatted) return formatted;
    }
  }

  return null;
}

function getLastLineAmount(line: string): number {
  const amounts = extractAmountsFromOcrLine(line);
  if (amounts.length > 0) {
    return amounts[amounts.length - 1] ?? 0;
  }
  return extractFirstAmount(line);
}

interface TotalExtractionResult {
  amount: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  ambiguousTotal: boolean;
  candidates: number[];
}

function extractLabeledAmountBottomUp(
  lines: readonly string[],
  labelPattern: RegExp
): number[] {
  const found: number[] = [];

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i] ?? "";
    if (!labelPattern.test(line)) continue;
    if (EXCLUDED_TOTAL_LINE_REGEX.test(line)) continue;

    const sameLine = getLastLineAmount(line);
    if (sameLine > 0) {
      if (!found.includes(sameLine)) found.push(sameLine);
      continue;
    }

    // Amount may wrap onto next line (or 2 lines down when OCR splits columns)
    for (let offset = 1; offset <= 2; offset += 1) {
      const nextLine = lines[i + offset];
      if (!nextLine) break;
      if (EXCLUDED_TOTAL_LINE_REGEX.test(nextLine)) break;
      const nextAmt = getLastLineAmount(nextLine);
      if (nextAmt > 0) {
        if (!found.includes(nextAmt)) found.push(nextAmt);
        break;
      }
    }
  }

  return found;
}

function extractTotalWithCandidates(
  lines: readonly string[],
  rawText: string,
  kind: ReceiptKind
): TotalExtractionResult {
  const candidatePool: number[] = [];
  const addCandidate = (n: number) => {
    if (n >= 100 && n <= 500_000_000 && !candidatePool.includes(n)) {
      candidatePool.push(n);
    }
  };

  // Tier 1: Strong explicit total labels (scanned bottom-to-top)
  const tier1Pattern =
    kind === "MARKETPLACE"
      ? MARKETPLACE_TOTAL_TIER1
      : kind === "MBANKING_EWALLET"
        ? MBANKING_TOTAL_TIER1
        : PHYSICAL_TOTAL_TIER1;

  const tier1Matches = extractLabeledAmountBottomUp(lines, tier1Pattern);
  for (const n of tier1Matches) addCandidate(n);

  if (tier1Matches.length > 0) {
    const primary = tier1Matches[0] ?? 0;
    return {
      amount: primary,
      confidence: "HIGH",
      ambiguousTotal: tier1Matches.length > 1,
      candidates: candidatePool.slice(0, 4),
    };
  }

  // Tier 2: Generic TOTAL / TAGIHAN / JUMLAH labels (still excluding subtotal/tunai/kembali/qty)
  const tier2Pattern =
    kind === "MBANKING_EWALLET" ? MBANKING_TOTAL_TIER2 : PHYSICAL_TOTAL_TIER2;
  const tier2Matches = extractLabeledAmountBottomUp(lines, tier2Pattern);
  for (const n of tier2Matches) addCandidate(n);

  if (tier2Matches.length > 0) {
    const primary = tier2Matches[0] ?? 0;
    return {
      amount: primary,
      confidence: tier2Matches.length === 1 ? "HIGH" : "MEDIUM",
      ambiguousTotal: tier2Matches.length > 1,
      candidates: candidatePool.slice(0, 4),
    };
  }

  // Fallback: collect amounts from non-excluded lines, prioritizing bottom half of receipt
  const bottomStart = Math.floor(lines.length / 2);
  const bottomAmounts: number[] = [];
  const allNonExcluded: number[] = [];

  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i] ?? "";
    if (EXCLUDED_TOTAL_LINE_REGEX.test(line)) continue;
    // Skip phone numbers / dates / receipt IDs without currency
    if (/\b(telp|hp|wa|npwp|no\.?\s*struk|trx|ref|kasir)\b/i.test(line)) continue;
    // On unlabeled fallback lines, require Rp/IDR or thousand separators so stray 3-digit counts/badges are ignored
    const amts = extractAmountsFromOcrLine(line, { allowPlainTrailing: false });
    for (const a of amts) {
      if (!allNonExcluded.includes(a)) allNonExcluded.push(a);
      if (i >= bottomStart && !bottomAmounts.includes(a)) {
        bottomAmounts.push(a);
      }
    }
  }

  if (bottomAmounts.length > 0) {
    // Prefer largest non-excluded amount in bottom half (e.g. total without readable label)
    const sortedBottom = [...bottomAmounts].sort((a, b) => b - a);
    for (const n of sortedBottom) addCandidate(n);
    return {
      amount: sortedBottom[0] ?? 0,
      confidence: "MEDIUM",
      ambiguousTotal: true,
      candidates: candidatePool.slice(0, 4),
    };
  }

  if (allNonExcluded.length > 0) {
    const sortedAll = [...allNonExcluded].sort((a, b) => b - a);
    for (const n of sortedAll) addCandidate(n);
    return {
      amount: sortedAll[0] ?? 0,
      confidence: "LOW",
      ambiguousTotal: true,
      candidates: candidatePool.slice(0, 4),
    };
  }

  const currencyFallback = extractAllCurrencyAmounts(rawText);
  if (currencyFallback.length > 0) {
    const sorted = [...new Set(currencyFallback)].sort((a, b) => b - a);
    return {
      amount: sorted[0] ?? 0,
      confidence: "LOW",
      ambiguousTotal: true,
      candidates: sorted.slice(0, 4),
    };
  }

  const first = extractFirstAmount(rawText);
  return {
    amount: first,
    confidence: "LOW",
    ambiguousTotal: first > 0,
    candidates: first > 0 ? [first] : [],
  };
}

function extractReceiptTitle(lines: readonly string[], kind: ReceiptKind): string {
  if (kind === "MBANKING_EWALLET") {
    const recipientRegex =
      /^(?:penerima|tujuan|nama\s*penerima|merchant|ke)\s*[:\-]?\s*(.+)$/i;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i] ?? "";
      const m = recipientRegex.exec(line);
      if (m?.[1] && m[1].trim().length >= 2) {
        return m[1].trim().slice(0, 48);
      }
      if (/^(?:penerima|tujuan|nama\s*penerima|merchant)$/i.test(line) && lines[i + 1]) {
        return (lines[i + 1] ?? "").slice(0, 48);
      }
    }
  }

  if (kind === "MARKETPLACE") {
    const storeRegex = /^(?:toko|penjual|seller|merchant)\s*[:\-]?\s*(.+)$/i;
    for (const line of lines) {
      const m = storeRegex.exec(line);
      if (m?.[1] && m[1].trim().length >= 2) {
        return m[1].trim().slice(0, 48);
      }
    }
  }

  // Physical receipt / fallback: first meaningful merchant header line from top
  const skipHeaderRegex =
    /^(?:(?:transaksi\s*berhasil|struk|nota|receipt|invoice|tanggal|date|jalan|telp|tlp|hp|wa|npwp|kasir|pos|terima\s*kasih)\b|(?:jl|no)\.\s|\d+[\s/:.-]+\d+|[-=*_]{3,})/i;

  for (const line of lines.slice(0, 7)) {
    if (!skipHeaderRegex.test(line) && /[a-zA-Z]{2,}/.test(line)) {
      return line.slice(0, 48);
    }
  }

  return kind === "MARKETPLACE"
    ? "Belanja Marketplace"
    : kind === "MBANKING_EWALLET"
      ? "Transfer Digital"
      : "Struk Belanja";
}

function extractReceiptItemSummary(
  lines: readonly string[],
  title: string
): string {
  const skipItemLine =
    /\b(total|subtotal|sub\s*total|tunai|cash|kembali|kembalian|change|ppn|pajak|tax|diskon|discount|hemat|biaya\s*admin|admin\s*fee|kasir|struk|nota|tanggal|telp|npwp|jl\.|terima\s*kasih|qris|debit|kredit|referensi)\b/i;

  const items: string[] = [];
  for (const line of lines) {
    if (line === title) continue;
    if (skipItemLine.test(line)) continue;
    if (!/[a-zA-Z]{2,}/.test(line)) continue;

    const amts = extractAmountsFromOcrLine(line);
    if (amts.length === 0) continue;

    const price = amts[amts.length - 1] ?? 0;
    // Strip trailing price/currency to get readable item name
    const namePart = line
      .replace(/(?:rp\.?|idr)?\s*[0-9OoIl|SsBb]{1,3}(?:\s*[.,]\s*[0-9OoIl|SsBb]{3})+(?:[.,]\d{1,2})?\s*$/i, "")
      .replace(/\s+\d{3,7}\s*$/, "")
      .replace(/\s+/g, " ")
      .trim();

    if (namePart.length >= 2) {
      items.push(`${namePart.slice(0, 28)} (${price.toLocaleString("id-ID")})`);
    }
    if (items.length >= 6) break;
  }

  if (items.length > 0) {
    return `Item: ${items.join(", ")}`.slice(0, 240);
  }

  return lines.join(" ").replace(/\s+/g, " ").slice(0, 240);
}

function detectReceiptType(rawText: string, kind: ReceiptKind): TransactionType {
  if (
    kind === "MBANKING_EWALLET" &&
    /\b(uang\s*masuk|dana\s*masuk|terima\s*transfer|penerimaan|kredit|refund)\b/i.test(
      rawText
    )
  ) {
    return "INCOME";
  }
  return "EXPENSE";
}

function extractExplicitAdminFee(rawText: string): number {
  // Only extract when a clear admin/service/handling/transfer fee label exists
  if (
    !/\b(biaya\s*(?:admin|transaksi|layanan|penanganan|transfer)|admin\s*fee)\b/i.test(
      rawText
    )
  ) {
    return 0;
  }
  return extractAdminFee(rawText);
}

export function parseReceiptText(
  rawText: string,
  options?: {
    inputSourceOverride?: InputSource;
    categories?: readonly CategoryKeywordSource[];
  }
): ParsedTransaction {
  const cleaned = rawText.trim();
  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

  const kind = detectReceiptKind(cleaned);
  const type = detectReceiptType(cleaned, kind);
  const adminFee = extractExplicitAdminFee(cleaned);
  const totalResult = extractTotalWithCandidates(lines, cleaned, kind);
  const title = extractReceiptTitle(lines, kind);
  const transactionDate = extractReceiptDate(cleaned);
  const possibleInternalTransfer = detectInternalTransfer(cleaned);
  const categoryId =
    possibleInternalTransfer && type === "EXPENSE"
      ? "cat_exp_transfer"
      : autoCategorize(`${title} ${cleaned}`, type, options?.categories);

  const defaultSource: InputSource =
    kind === "MARKETPLACE"
      ? "OCR_MARKETPLACE"
      : kind === "MBANKING_EWALLET"
        ? "SHARE_INTENT"
        : "OCR_PHYSICAL";

  const notes =
    kind === "PHYSICAL"
      ? extractReceiptItemSummary(lines, title)
      : cleaned.replace(/\s+/g, " ").slice(0, 240);

  return {
    type,
    amount: totalResult.amount,
    adminFee,
    title,
    notes,
    categoryId,
    inputSource: options?.inputSourceOverride ?? defaultSource,
    sourceApp: null,
    possibleInternalTransfer,
    confidence: totalResult.amount > 0 ? totalResult.confidence : "LOW",
    transactionDate,
    amountCandidates: totalResult.candidates,
    ambiguousTotal: totalResult.ambiguousTotal,
  };
}
