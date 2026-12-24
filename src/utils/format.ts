export const MONTH_NAMES_ID = [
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

export const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export const DAY_NAMES_ID = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

export const DAY_SHORT_ID = [
  "Min",
  "Sen",
  "Sel",
  "Rab",
  "Kam",
  "Jum",
  "Sab",
] as const;

export function formatIdr(amount: number): string {
  const intVal = Math.trunc(amount);
  const absStr = Math.abs(intVal)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return intVal < 0 ? `-Rp ${absStr}` : `Rp ${absStr}`;
}

export function formatIdrCompact(amount: number): string {
  const abs = Math.abs(Math.trunc(amount));
  const sign = amount < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}${val}M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, "").replace(".", ",");
    return `${sign}${val}jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}${val}rb`;
  }
  return `${sign}${abs}`;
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

export function getTodayIsoDate(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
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

/** e.g. "2026-12-21" -> "21 DESEMBER 2026" */
export function formatDateGroupHeader(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [yStr, mStr, dStr] = datePart.split("-");
  const day = Number.parseInt(dStr ?? "1", 10) || 1;
  const monthIdx = (Number.parseInt(mStr ?? "1", 10) || 1) - 1;
  const monthName = (MONTH_NAMES_ID[monthIdx] ?? mStr ?? "").toUpperCase();
  return `${day} ${monthName} ${yStr ?? ""}`.trim();
}

/** e.g. "2026-08-23" -> "Selasa, 23 Agustus 2026" */
export function formatFullDateId(isoDate: string): string {
  const datePart = isoDate.slice(0, 10);
  const [yStr, mStr, dStr] = datePart.split("-");
  const year = Number.parseInt(yStr ?? "", 10) || new Date().getFullYear();
  const month = Number.parseInt(mStr ?? "", 10) || 1;
  const day = Number.parseInt(dStr ?? "", 10) || 1;
  const dt = new Date(year, month - 1, day);
  const dayName = DAY_NAMES_ID[dt.getDay()] ?? "";
  const monthName = MONTH_NAMES_ID[month - 1] ?? "";
  return `${dayName}, ${day} ${monthName} ${year}`;
}

/** e.g. "2026-12-24 09:22:36" -> "24 Des 2026 · 09:22" */
export function formatDisplayDateTime(isoDateTime: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[\sT](\d{2}):(\d{2}))?/.exec(
    isoDateTime.trim()
  );
  if (!m) return isoDateTime;
  const year = m[1] ?? "";
  const monthIdx = (Number.parseInt(m[2] ?? "1", 10) || 1) - 1;
  const day = Number.parseInt(m[3] ?? "1", 10) || 1;
  const monthShort = MONTH_SHORT_ID[monthIdx] ?? m[2] ?? "";
  if (m[4] && m[5]) {
    return `${day} ${monthShort} ${year} · ${m[4]}:${m[5]}`;
  }
  return `${day} ${monthShort} ${year}`;
}

/** e.g. "2026-12-21 22:26:00" -> "22:26" */
export function formatTimeShort(isoDateTime: string): string {
  return isoDateTime.length >= 16 ? isoDateTime.slice(11, 16) : isoDateTime;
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
