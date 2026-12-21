const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export function formatIdr(amount: number): string {
  const intVal = Math.trunc(amount);
  const absStr = Math.abs(intVal)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return intVal < 0 ? `-Rp ${absStr}` : `Rp ${absStr}`;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getCurrentYearMonth(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number.parseInt(yStr ?? "", 10) || new Date().getFullYear();
  const month = Number.parseInt(mStr ?? "", 10) || 1;
  const shifted = new Date(year, month - 1 + deltaMonths, 1);
  return getCurrentYearMonth(shifted);
}

export function formatMonthLabel(yearMonth: string): string {
  const [yStr, mStr] = yearMonth.split("-");
  const monthIdx = (Number.parseInt(mStr ?? "1", 10) || 1) - 1;
  const name = MONTH_NAMES_ID[monthIdx] ?? mStr ?? "";
  return `${name} ${yStr ?? ""}`.trim();
}

export function formatEpochTime(epochMs: number): string {
  if (!epochMs || epochMs <= 0) return "Belum pernah menangkap notifikasi";
  const d = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function parseDigitsToInteger(raw: string): number {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}
