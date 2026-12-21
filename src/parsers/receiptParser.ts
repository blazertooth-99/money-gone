import type { InputSource, TransactionType } from "@/db/schema";
import {
  extractAdminFee,
  extractAllCurrencyAmounts,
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

export function detectReceiptKind(rawText: string): ReceiptKind {
  if (MARKETPLACE_HINT.test(rawText)) return "MARKETPLACE";
  if (MBANKING_HINT.test(rawText)) return "MBANKING_EWALLET";
  return "PHYSICAL";
}

function extractLabeledAmount(rawText: string, labelPattern: RegExp): number {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? "";
    if (!labelPattern.test(line)) continue;

    const sameLineAmount = extractFirstAmount(line);
    if (sameLineAmount > 0) return sameLineAmount;

    const nextLine = lines[i + 1];
    if (nextLine) {
      const nextLineAmount = extractFirstAmount(nextLine);
      if (nextLineAmount > 0) return nextLineAmount;
    }
  }
  return 0;
}

function extractReceiptTitle(rawText: string, kind: ReceiptKind): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 2);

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

  // Physical receipt / fallback: first meaningful non-numeric header line
  for (const line of lines.slice(0, 5)) {
    if (
      !/^(?:transaksi\s*berhasil|struk|nota|receipt|invoice|tanggal|date|\d+[\s/:.-]+\d+)/i.test(
        line
      ) &&
      /[a-zA-Z]{2,}/.test(line)
    ) {
      return line.slice(0, 48);
    }
  }

  return kind === "MARKETPLACE"
    ? "Belanja Marketplace"
    : kind === "MBANKING_EWALLET"
      ? "Transfer Digital"
      : "Struk Belanja";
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

export function parseReceiptText(
  rawText: string,
  options?: {
    inputSourceOverride?: InputSource;
    categories?: readonly CategoryKeywordSource[];
  }
): ParsedTransaction {
  const cleaned = rawText.trim();
  const kind = detectReceiptKind(cleaned);
  const type = detectReceiptType(cleaned, kind);
  const adminFee = extractAdminFee(cleaned);

  let amount = 0;
  if (kind === "MARKETPLACE") {
    amount = extractLabeledAmount(
      cleaned,
      /\b(total\s*pembayaran|total\s*pesanan|total\s*bayar|total\s*belanja)\b/i
    );
  } else if (kind === "MBANKING_EWALLET") {
    amount = extractLabeledAmount(
      cleaned,
      /\b(nominal|jumlah\s*transfer|total\s*transaksi|total\s*bayar|total)\b/i
    );
  } else {
    amount = extractLabeledAmount(
      cleaned,
      /\b(grand\s*total|total\s*bayar|total\s*belanja|total\s*harga|total)\b/i
    );
  }

  if (amount <= 0) {
    const allAmounts = extractAllCurrencyAmounts(cleaned);
    if (allAmounts.length > 0) {
      amount = Math.max(...allAmounts);
    } else {
      amount = extractFirstAmount(cleaned);
    }
  }

  // If total already includes adminFee on m-banking receipt with explicit "Total Transaksi", keep nominal clean
  const title = extractReceiptTitle(cleaned, kind);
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

  return {
    type,
    amount,
    adminFee,
    title,
    notes: cleaned.replace(/\s+/g, " ").slice(0, 240),
    categoryId,
    inputSource: options?.inputSourceOverride ?? defaultSource,
    sourceApp: null,
    possibleInternalTransfer,
    confidence: amount > 0 ? "HIGH" : "LOW",
  };
}
