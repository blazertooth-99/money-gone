import type { TransactionType } from "@/db/schema";
import {
  extractAdminFee,
  extractFirstAmount,
  extractSlangAmount,
} from "./amountUtils";
import { autoCategorize } from "./autoCategorizer";
import { detectInternalTransfer } from "./internalTransfer";
import type { CategoryKeywordSource, ParsedTransaction } from "./types";

const VOICE_INCOME_REGEX =
  /\b(gaji|gajian|terima|dapat|dapet|masuk|bonus|freelance|jual|penjualan|refund|cashback|dibayar|transfer\s*masuk|kiriman)\b/i;

function stripAmountAndNoiseForTitle(transcript: string): string {
  const cleaned = transcript
    .replace(
      /(?:biaya\s*)?admin\s*(?:rp\.?\s*)?\d+(?:[.,]\d+)?\s*(?:rb|ribu|k)?/gi,
      ""
    )
    .replace(
      /(?:rp\.?|idr)\s*\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2})?/gi,
      ""
    )
    .replace(/\b\d+\s*(?:jt|juta)\s+\d{1,3}(?:\s*(?:rb|ribu|k))?\b/gi, "")
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:jt|juta|miliar|rb|ribu|k)\b/gi, "")
    .replace(
      /\b(?:se|satu|dua|tiga|empat|lima|enam|tujuh|delapan|sembilan|sepuluh|sebelas|seratus|seribu|sejuta|setengah|belas|puluh|ratus|ribu|juta)\b/gi,
      ""
    )
    .replace(
      /\b(?:beli|bayar|buat|untuk|sebesar|senilai|rupiah|hari\s*ini|tadi|barusan)\b/gi,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "Catatan Suara";
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 48);
}

export function parseVoiceTranscript(
  transcript: string,
  categories?: readonly CategoryKeywordSource[]
): ParsedTransaction {
  const cleaned = transcript.trim();
  const type: TransactionType = VOICE_INCOME_REGEX.test(cleaned)
    ? "INCOME"
    : "EXPENSE";

  const adminFee = extractAdminFee(cleaned);
  // Strip admin fee segment before extracting primary amount so "admin 2500" isn't picked first
  const withoutAdmin = cleaned.replace(
    /(?:biaya\s*)?admin\s*(?:fee)?\s*(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:rb|ribu|k)?/gi,
    " "
  );

  const slangAmount = extractSlangAmount(withoutAdmin);
  const amount = slangAmount > 0 ? slangAmount : extractFirstAmount(withoutAdmin);
  const title = stripAmountAndNoiseForTitle(cleaned);
  const possibleInternalTransfer = detectInternalTransfer(cleaned);
  const categoryId =
    possibleInternalTransfer && type === "EXPENSE"
      ? "cat_exp_transfer"
      : autoCategorize(`${title} ${cleaned}`, type, categories);

  return {
    type,
    amount,
    adminFee,
    title,
    notes: cleaned.slice(0, 240),
    categoryId,
    inputSource: "VOICE",
    sourceApp: null,
    possibleInternalTransfer,
    confidence: amount > 0 ? "HIGH" : "LOW",
  };
}
