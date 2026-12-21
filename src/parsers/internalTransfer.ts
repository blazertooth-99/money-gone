const BANK_PACKAGES = new Set([
  "com.bca",
  "com.bca.mybca.omni.android",
  "id.co.cimbniaga.mobile.android",
]);

const EWALLET_PACKAGES = new Set([
  "com.gojek.gopay",
  "com.gojek.app",
  "com.shopee.id",
  "id.dana",
]);

const EWALLET_KEYWORDS =
  /\b(gopay|go-pay|dana|shopeepay|shopee\s*pay|ovo|linkaja|isaku|e-wallet|ewallet|dompet\s*digital)\b/i;

const BANK_KEYWORDS =
  /\b(bca|mybca|m-bca|cimb|octo|mandiri|bri|bni|bsi|permata|jenius|jago|seabank|bank|rekening|virtual\s*account|va\b)\b/i;

const TOPUP_INTENT_KEYWORDS =
  /\b(top\s*up|topup|isi\s*saldo|pengisian\s*saldo|tarik\s*saldo|tarik\s*tunai\s*ke\s*bank|pindah\s*saldo|transfer\s*ke\s*(?:gopay|dana|shopeepay|ovo|rekening)|saldo\s*masuk\s*dari)\b/i;

export function detectInternalTransfer(
  text: string,
  sourceApp?: string | null
): boolean {
  const normalized = text.trim();
  if (!normalized) return false;

  const hasTopUpIntent = TOPUP_INTENT_KEYWORDS.test(normalized);
  const mentionsEwallet = EWALLET_KEYWORDS.test(normalized);
  const mentionsBank = BANK_KEYWORDS.test(normalized);

  // Explicit top-up / isi saldo mentioning an e-wallet or bank
  if (hasTopUpIntent && (mentionsEwallet || mentionsBank)) {
    return true;
  }

  // Bank app sending money to a whitelisted e-wallet
  if (sourceApp && BANK_PACKAGES.has(sourceApp) && mentionsEwallet) {
    return true;
  }

  // E-wallet receiving top-up / transferring back to a bank account
  if (
    sourceApp &&
    EWALLET_PACKAGES.has(sourceApp) &&
    (hasTopUpIntent || mentionsBank)
  ) {
    return true;
  }

  return false;
}
