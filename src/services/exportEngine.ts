import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as XLSX from "xlsx";
import {
  getExportTransactionsByPeriod,
  getMonthlySummary,
  getYearlySummary,
} from "@/db";
import { googleAuthorizedFetch } from "@/services/googleAuth";

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";

export interface XlsxExportResult {
  fileUri: string;
  rowCount: number;
}

export interface GoogleSheetsExportResult {
  spreadsheetId: string;
  spreadsheetUrl: string;
  rowCount: number;
}

type CellValue = string | number;

interface ExportSheetsData {
  isYearly: boolean;
  ringkasanRows: CellValue[][];
  detailRows: CellValue[][];
  rekapBulananRows: CellValue[][] | null;
  rowCount: number;
}

function buildExportSheetsData(period: string): ExportSheetsData {
  const isYearly = period.length === 4;
  const rows = getExportTransactionsByPeriod(period);

  if (isYearly) {
    const yearly = getYearlySummary(period);
    const ringkasanRows: CellValue[][] = [
      ["Metrik", "Nilai"],
      ["Periode", period],
      ["Total Pemasukan (IDR)", yearly.totalIncome],
      ["Total Pengeluaran (IDR)", yearly.totalExpense],
      ["Total Biaya Admin (IDR)", yearly.totalAdminFee],
      ["Saldo Bersih (IDR)", yearly.netBalance],
      ["Jumlah Transaksi Terkonfirmasi", yearly.count],
    ];

    const rekapBulananRows: CellValue[][] = [
      [
        "Bulan",
        "Pemasukan (IDR)",
        "Pengeluaran (IDR)",
        "Biaya Admin (IDR)",
        "Saldo Bersih (IDR)",
        "Jumlah Transaksi",
      ],
      ...yearly.monthlyBreakdown.map((m) => [
        m.period,
        m.totalIncome,
        m.totalExpense,
        m.totalAdminFee,
        m.netBalance,
        m.count,
      ]),
    ];

    const detailRows: CellValue[][] = [
      [
        "Tanggal",
        "Tipe",
        "Kategori",
        "Judul",
        "Nominal (IDR)",
        "Biaya Admin (IDR)",
        "Catatan",
        "Sumber",
        "Aplikasi",
        "Lampiran Nota",
      ],
      ...rows.map((tx) => [
        tx.transactionDate,
        tx.type,
        tx.categoryName,
        tx.title,
        tx.amount,
        tx.adminFee,
        tx.notes,
        tx.inputSource,
        tx.sourceApp ?? "",
        tx.receiptUri ?? "",
      ]),
    ];

    return {
      isYearly: true,
      ringkasanRows,
      detailRows,
      rekapBulananRows,
      rowCount: rows.length,
    };
  }

  const monthly = getMonthlySummary(period);
  const ringkasanRows: CellValue[][] = [
    ["Metrik", "Nilai"],
    ["Periode", period],
    ["Total Pemasukan (IDR)", monthly.totalIncome],
    ["Total Pengeluaran (IDR)", monthly.totalExpense],
    ["Total Biaya Admin (IDR)", monthly.totalAdminFee],
    ["Saldo Bersih (IDR)", monthly.netBalance],
    ["Jumlah Transaksi Terkonfirmasi", monthly.count],
  ];

  const detailRows: CellValue[][] = [
    [
      "Tanggal",
      "Tipe",
      "Kategori",
      "Judul",
      "Nominal (IDR)",
      "Biaya Admin (IDR)",
      "Catatan",
      "Sumber",
      "Aplikasi",
      "Lampiran Nota",
    ],
    ...rows.map((tx) => [
      tx.transactionDate,
      tx.type,
      tx.categoryName,
      tx.title,
      tx.amount,
      tx.adminFee,
      tx.notes,
      tx.inputSource,
      tx.sourceApp ?? "",
      tx.receiptUri ?? "",
    ]),
  ];

  return {
    isYearly: false,
    ringkasanRows,
    detailRows,
    rekapBulananRows: null,
    rowCount: rows.length,
  };
}

export async function exportPeriodToXlsx(
  period: string
): Promise<XlsxExportResult> {
  const data = buildExportSheetsData(period);
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(data.ringkasanRows),
    "Ringkasan"
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.aoa_to_sheet(data.detailRows),
    "Detail Transaksi"
  );
  if (data.rekapBulananRows) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.aoa_to_sheet(data.rekapBulananRows),
      "Rekap Bulanan"
    );
  }

  const base64 = XLSX.write(workbook, { type: "base64", bookType: "xlsx" });
  const cacheRoot = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!cacheRoot) {
    throw new Error("Direktori penyimpanan sementara tidak tersedia.");
  }

  const fileUri = `${cacheRoot}MonGone_Laporan_${period}.xlsx`;
  await FileSystem.writeAsStringAsync(fileUri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      dialogTitle: `Export Laporan MonGone ${period}`,
      UTI: "org.openxmlformats.spreadsheetml.sheet",
    });
  }

  return { fileUri, rowCount: data.rowCount };
}

export async function exportPeriodToGoogleSheets(
  period: string
): Promise<GoogleSheetsExportResult> {
  const data = buildExportSheetsData(period);

  const sheetSpecs = [
    { properties: { title: "Ringkasan" } },
    { properties: { title: "Detail Transaksi" } },
    ...(data.rekapBulananRows
      ? [{ properties: { title: "Rekap Bulanan" } }]
      : []),
  ];

  const createRes = await googleAuthorizedFetch(SHEETS_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      properties: { title: `MonGone Laporan ${period}` },
      sheets: sheetSpecs,
    }),
  });

  if (!createRes.ok) {
    throw new Error(`Gagal membuat Google Sheet (${createRes.status})`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
  };

  const valueRanges = [
    { range: "'Ringkasan'!A1", values: data.ringkasanRows },
    { range: "'Detail Transaksi'!A1", values: data.detailRows },
    ...(data.rekapBulananRows
      ? [{ range: "'Rekap Bulanan'!A1", values: data.rekapBulananRows }]
      : []),
  ];

  const batchRes = await googleAuthorizedFetch(
    `${SHEETS_API}/${created.spreadsheetId}/values:batchUpdate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        valueInputOption: "USER_ENTERED",
        data: valueRanges,
      }),
    }
  );

  if (!batchRes.ok) {
    throw new Error(`Gagal mengisi data Google Sheet (${batchRes.status})`);
  }

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
    rowCount: data.rowCount,
  };
}
