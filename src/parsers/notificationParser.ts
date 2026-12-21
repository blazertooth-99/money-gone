import type { TransactionType } from "@/db/schema";
import { extractAdminFee, extractFirstAmount } from "./amountUtils";
import { autoCategorize } from "./autoCategorizer";
import { detectInternalTransfer } from "./internalTransfer";
import type {
  CategoryKeywordSource,
  ParsedTransaction,
  RawNotificationInput,
} from "./types";

const INCOME_PATTERNS =
  /\b(terima|diterima|masuk|kredit|credit|cashback|refund|top\s*up\s*berhasil|berhasil\s*diisi|saldo\s*bertambah|kamu\s*mendapat|dana\s*masuk)\b/i;

const EXPENSE_PATTERNS =
  /\b(bayar|pembayaran|keluar|debit|transfer\s*(?:ke|berhasil)|kirim|beli|pembelian|qris|potong|berhasil\s*dibayar|top\s*up\s*ke)\b/i;

function detectNotificationType(
  packageName: string,
  combinedText: string
): TransactionType {
  // Bank sending top-up to e-wallet is EXPENSE; e-wallet receiving top-up is INCOME
  const isEwallet =
    packageName === "com.gojek.gopay" ||
    packageName === "com.gojek.app" ||
    packageName === "com.shopee.id" ||
    packageName === "id.dana";

  if (isEwallet && /\b(top\s*up\s*berhasil|berhasil\s*isi\s*saldo|saldo\s*masuk|kamu\s*menerima|terima\s*uang|terima\s*saldo)\b/i.test(combinedText)) {
    return "INCOME";
  }

  if (INCOME_PATTERNS.test(combinedText) && !/\b(transfer\s*ke|bayar\s*ke|pembayaran\s*ke|top\s*up\s*ke)\b/i.test(combinedText)) {
    return "INCOME";
  }

  if (EXPENSE_PATTERNS.test(combinedText)) {
    return "EXPENSE";
  }

  return "EXPENSE";
}

function extractCounterparty(text: string, fallbackTitle: string): string {
  const patterns = [
    /(?:ke|to|penerima|merchant|di)\s+([A-Z0-9][A-Za-z0-9\s.&'-]{2,36})(?=\s+(?:sebesar|rp|berhasil|senilai|pada|via|dengan|\d)|[.,\n]|$)/i,
    /(?:dari|from|pengirim)\s+([A-Z0-9][A-Za-z0-9\s.&'-]{2,36})(?=\s+(?:sebesar|rp|berhasil|senilai|pada|via|dengan|\d)|[.,\n]|$)/i,
  ];

  for (const regex of patterns) {
    const match = regex.exec(text);
    const candidate = match?.[1]?.trim();
    if (candidate && candidate.length >= 2) {
      return candidate;
    }
  }

  return fallbackTitle.trim() || "Transaksi Notifikasi";
}

function appDisplayName(packageName: string): string {
  switch (packageName) {
    case "com.bca":
      return "m-BCA";
    case "com.bca.mybca.omni.android":
      return "myBCA";
    case "id.co.cimbniaga.mobile.android":
      return "OCTO Mobile";
    case "com.gojek.gopay":
      return "GoPay";
    case "com.gojek.app":
      return "Gojek";
    case "com.shopee.id":
      return "ShopeePay";
    case "id.dana":
      return "DANA";
    default:
      return packageName;
  }
}

export function parseNotification(
  input: RawNotificationInput,
  categories?: readonly CategoryKeywordSource[]
): ParsedTransaction | null {
  const combined = `${input.title} ${input.text}`.trim();
  if (!combined) return null;

  const amount = extractFirstAmount(combined);
  if (amount <= 0) return null;

  const adminFee = extractAdminFee(combined);
  const type = detectNotificationType(input.packageName, combined);
  const fallbackName = appDisplayName(input.packageName);
  const title = extractCounterparty(input.text, input.title || fallbackName);
  const possibleInternalTransfer = detectInternalTransfer(
    combined,
    input.packageName
  );
  const categoryId = possibleInternalTransfer
    ? "cat_exp_transfer"
    : autoCategorize(`${title} ${combined}`, type, categories);

  return {
    type,
    amount,
    adminFee,
    title,
    notes: `${fallbackName}: ${input.text.trim()}`.slice(0, 240),
    categoryId: type === "INCOME" && possibleInternalTransfer ? "cat_inc_other" : categoryId,
    inputSource: "NOTIFICATION_AUTO",
    sourceApp: input.packageName,
    possibleInternalTransfer,
    confidence: "HIGH",
  };
}
