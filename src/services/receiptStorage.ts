import * as FileSystem from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { clearReceiptUris } from "@/db/queries";

const MAX_RECEIPT_WIDTH = 1280;
const JPEG_QUALITY = 0.8;
const MONTH_FOLDER_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
const RECEIPT_FILE_REGEX = /^NOTA_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})(?:_\d+)?\.jpg$/;

export interface SavedReceipt {
  relativePath: string;
  absoluteUri: string;
}

export interface PurgeStats {
  fileCount: number;
  totalBytes: number;
}

export interface PurgeResult extends PurgeStats {
  clearedDbRows: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function getDocumentRoot(): string {
  if (!FileSystem.documentDirectory) {
    throw new Error("FileSystem.documentDirectory is unavailable on this platform.");
  }
  return FileSystem.documentDirectory;
}

async function safeDeleteUri(uri: string): Promise<void> {
  if (!uri || !uri.startsWith("file://")) return;
  try {
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch {
    // Ignore cleanup errors for already-removed or read-only OS temp files
  }
}

function isEphemeralSourceUri(uri: string, docRoot: string): boolean {
  if (!uri.startsWith("file://")) return false;
  if (uri.startsWith(docRoot)) return false;
  if (FileSystem.cacheDirectory && uri.startsWith(FileSystem.cacheDirectory)) {
    return true;
  }
  return uri.includes("/cache/") || uri.includes("/tmp/");
}

function parseReceiptDateFromFilename(filename: string): Date | null {
  const match = RECEIPT_FILE_REGEX.exec(filename);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  return new Date(year, month - 1, day, hour, minute, second);
}

export function resolveReceiptUri(receiptUri: string | null): string | null {
  if (!receiptUri) return null;
  if (
    receiptUri.startsWith("file://") ||
    receiptUri.startsWith("http://") ||
    receiptUri.startsWith("https://") ||
    receiptUri.startsWith("content://")
  ) {
    return receiptUri;
  }
  if (!FileSystem.documentDirectory) return null;
  return `${FileSystem.documentDirectory}${receiptUri}`;
}

export async function compressAndSaveReceipt(
  sourceUri: string,
  capturedAt: Date = new Date(),
  options?: { skipSourceCleanup?: boolean }
): Promise<SavedReceipt> {
  const docRoot = getDocumentRoot();
  const context = ImageManipulator.manipulate(sourceUri).resize({
    width: MAX_RECEIPT_WIDTH,
  });

  let tempCompressedUri: string | null = null;
  const imageRef = await context.renderAsync();

  try {
    const saved = await imageRef.saveAsync({
      compress: JPEG_QUALITY,
      format: SaveFormat.JPEG,
    });
    tempCompressedUri = saved.uri;

    const yearMonth = `${capturedAt.getFullYear()}-${pad2(capturedAt.getMonth() + 1)}`;
    const dateStamp = `${capturedAt.getFullYear()}${pad2(capturedAt.getMonth() + 1)}${pad2(
      capturedAt.getDate()
    )}`;
    const timeStamp = `${pad2(capturedAt.getHours())}${pad2(capturedAt.getMinutes())}${pad2(
      capturedAt.getSeconds()
    )}`;

    const folderUri = `${docRoot}${yearMonth}/`;
    await FileSystem.makeDirectoryAsync(folderUri, { intermediates: true });

    let filename = `NOTA_${dateStamp}_${timeStamp}.jpg`;
    let destUri = `${folderUri}${filename}`;
    let suffix = 1;
    while ((await FileSystem.getInfoAsync(destUri)).exists) {
      filename = `NOTA_${dateStamp}_${timeStamp}_${pad2(suffix)}.jpg`;
      destUri = `${folderUri}${filename}`;
      suffix += 1;
    }

    await FileSystem.copyAsync({
      from: tempCompressedUri,
      to: destUri,
    });

    return {
      relativePath: `${yearMonth}/${filename}`,
      absoluteUri: destUri,
    };
  } finally {
    imageRef.release();
    context.release();
    if (tempCompressedUri) {
      await safeDeleteUri(tempCompressedUri);
    }
    if (!options?.skipSourceCleanup && isEphemeralSourceUri(sourceUri, docRoot)) {
      await safeDeleteUri(sourceUri);
    }
  }
}

export async function deleteReceiptFiles(
  relativePaths: readonly string[]
): Promise<number> {
  if (relativePaths.length === 0) return 0;
  let docRoot: string;
  try {
    docRoot = getDocumentRoot();
  } catch {
    return 0;
  }

  let deleted = 0;
  for (const rel of relativePaths) {
    if (!rel || rel.startsWith("http://") || rel.startsWith("https://")) {
      continue;
    }
    const absoluteUri = rel.startsWith("file://") ? rel : `${docRoot}${rel}`;
    try {
      const info = await FileSystem.getInfoAsync(absoluteUri);
      if (info.exists && !info.isDirectory) {
        await FileSystem.deleteAsync(absoluteUri, { idempotent: true });
        deleted += 1;
      }
    } catch {
      // Ignore individual file deletion errors
    }
  }
  return deleted;
}

interface CandidateReceiptFile {
  relativePath: string;
  absoluteUri: string;
  folderUri: string;
  sizeBytes: number;
}

async function listReceiptsOlderThan(years: number): Promise<CandidateReceiptFile[]> {
  const docRoot = getDocumentRoot();
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - years);

  let entries: string[];
  try {
    entries = await FileSystem.readDirectoryAsync(docRoot);
  } catch {
    return [];
  }

  const results: CandidateReceiptFile[] = [];

  for (const entry of entries) {
    if (!MONTH_FOLDER_REGEX.test(entry)) continue;
    const folderUri = `${docRoot}${entry}/`;
    let files: string[];
    try {
      files = await FileSystem.readDirectoryAsync(folderUri);
    } catch {
      continue;
    }

    for (const file of files) {
      const fileDate = parseReceiptDateFromFilename(file);
      if (!fileDate || fileDate >= cutoff) continue;
      const absoluteUri = `${folderUri}${file}`;
      const info = await FileSystem.getInfoAsync(absoluteUri);
      if (!info.exists || info.isDirectory) continue;
      results.push({
        relativePath: `${entry}/${file}`,
        absoluteUri,
        folderUri,
        sizeBytes: info.size ?? 0,
      });
    }
  }

  return results;
}

export async function getReceiptsOlderThanStats(years = 1): Promise<PurgeStats> {
  const candidates = await listReceiptsOlderThan(years);
  return {
    fileCount: candidates.length,
    totalBytes: candidates.reduce((sum, item) => sum + item.sizeBytes, 0),
  };
}

export async function purgeReceiptsOlderThan(years = 1): Promise<PurgeResult> {
  const candidates = await listReceiptsOlderThan(years);
  if (candidates.length === 0) {
    return { fileCount: 0, totalBytes: 0, clearedDbRows: 0 };
  }

  const touchedFolders = new Set<string>();
  const deletedRelativePaths: string[] = [];
  let deletedBytes = 0;

  for (const item of candidates) {
    try {
      await FileSystem.deleteAsync(item.absoluteUri, { idempotent: true });
      deletedRelativePaths.push(item.relativePath);
      deletedBytes += item.sizeBytes;
      touchedFolders.add(item.folderUri);
    } catch {
      // Keep DB reference intact if physical deletion failed
    }
  }

  for (const folderUri of touchedFolders) {
    try {
      const remaining = await FileSystem.readDirectoryAsync(folderUri);
      if (remaining.length === 0) {
        await FileSystem.deleteAsync(folderUri, { idempotent: true });
      }
    } catch {
      // Non-critical folder cleanup
    }
  }

  const clearedDbRows = clearReceiptUris(deletedRelativePaths);

  return {
    fileCount: deletedRelativePaths.length,
    totalBytes: deletedBytes,
    clearedDbRows,
  };
}
