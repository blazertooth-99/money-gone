import * as FileSystem from "expo-file-system";
import {
  DB_FILE_NAME,
  getLatestSyncLog,
  recordSyncLog,
  sqlite,
} from "@/db";
import {
  GoogleAuthExpiredError,
  googleAuthorizedFetch,
} from "@/services/googleAuth";

const DRIVE_FILES_API = "https://www.googleapis.com/drive/v3/files";
const DRIVE_UPLOAD_API = "https://www.googleapis.com/upload/drive/v3/files";
const BACKUP_FOLDER_NAME = "MonGone_Backup";
const RECEIPTS_FOLDER_NAME = "Receipts";
const MONTH_FOLDER_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface DriveBackupResult {
  dbFileId: string;
  uploadedReceipts: number;
  skippedReceipts: number;
  syncedAt: string;
}

interface DriveFileEntry {
  id: string;
  name: string;
}

async function findOrCreateFolder(
  name: string,
  parentId?: string
): Promise<string> {
  const parentClause = parentId ? ` and '${parentId}' in parents` : "";
  const query = encodeURIComponent(
    `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false${parentClause}`
  );
  const listRes = await googleAuthorizedFetch(
    `${DRIVE_FILES_API}?q=${query}&fields=files(id,name)&pageSize=1`
  );
  if (!listRes.ok) {
    throw new Error(`Google Drive list failed (${listRes.status})`);
  }
  const listJson = (await listRes.json()) as { files?: DriveFileEntry[] };
  const existing = listJson.files?.[0];
  if (existing?.id) return existing.id;

  const createRes = await googleAuthorizedFetch(DRIVE_FILES_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      mimeType: "application/vnd.google-apps.folder",
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!createRes.ok) {
    throw new Error(`Google Drive create folder failed (${createRes.status})`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function listFolderFileNames(folderId: string): Promise<Set<string>> {
  const query = encodeURIComponent(
    `'${folderId}' in parents and trashed=false`
  );
  const res = await googleAuthorizedFetch(
    `${DRIVE_FILES_API}?q=${query}&fields=files(id,name)&pageSize=1000`
  );
  if (!res.ok) return new Set();
  const json = (await res.json()) as { files?: DriveFileEntry[] };
  return new Set((json.files ?? []).map((f) => f.name));
}

async function uploadMultipartBase64(params: {
  name: string;
  mimeType: string;
  base64Content: string;
  parentId: string;
  existingFileId?: string | null;
}): Promise<string> {
  const boundary = `mongone_boundary_${Date.now()}`;
  const metadata = params.existingFileId
    ? { name: params.name }
    : { name: params.name, parents: [params.parentId] };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${params.mimeType}\r\n` +
    `Content-Transfer-Encoding: base64\r\n\r\n` +
    `${params.base64Content}\r\n` +
    `--${boundary}--`;

  const url = params.existingFileId
    ? `${DRIVE_UPLOAD_API}/${params.existingFileId}?uploadType=multipart&fields=id`
    : `${DRIVE_UPLOAD_API}?uploadType=multipart&fields=id`;

  const res = await googleAuthorizedFetch(url, {
    method: params.existingFileId ? "PATCH" : "POST",
    headers: {
      "Content-Type": `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`Upload ${params.name} gagal (${res.status})`);
  }

  const json = (await res.json()) as { id: string };
  return json.id;
}

async function resolveDatabaseFileUri(): Promise<string> {
  const candidates: string[] = [];
  if (sqlite.databasePath) {
    candidates.push(
      sqlite.databasePath.startsWith("file://")
        ? sqlite.databasePath
        : `file://${sqlite.databasePath}`
    );
  }
  if (FileSystem.documentDirectory) {
    candidates.push(`${FileSystem.documentDirectory}SQLite/${DB_FILE_NAME}`);
    candidates.push(`${FileSystem.documentDirectory}${DB_FILE_NAME}`);
  }

  for (const uri of candidates) {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists && !info.isDirectory) {
      return uri;
    }
  }

  throw new Error("File database SQLite lokal tidak ditemukan.");
}

export async function backupToGoogleDrive(): Promise<DriveBackupResult> {
  const backupFolderId = await findOrCreateFolder(BACKUP_FOLDER_NAME);
  const receiptsFolderId = await findOrCreateFolder(
    RECEIPTS_FOLDER_NAME,
    backupFolderId
  );

  // Flush WAL checkpoint before reading mongone.db so backup contains latest rows
  try {
    sqlite.execSync("PRAGMA wal_checkpoint(TRUNCATE);");
  } catch {
    // Non-fatal if WAL checkpoint busy
  }

  const dbUri = await resolveDatabaseFileUri();
  const dbBase64 = await FileSystem.readAsStringAsync(dbUri, {
    encoding: FileSystem.EncodingType.Base64,
  });

  const lastLog = getLatestSyncLog();
  let dbFileId: string;
  try {
    dbFileId = await uploadMultipartBase64({
      name: DB_FILE_NAME,
      mimeType: "application/x-sqlite3",
      base64Content: dbBase64,
      parentId: backupFolderId,
      existingFileId: lastLog?.driveBackupFileId ?? null,
    });
  } catch (err) {
    if (err instanceof GoogleAuthExpiredError) throw err;
    // If previous Drive file was deleted by user, create fresh backup file
    dbFileId = await uploadMultipartBase64({
      name: DB_FILE_NAME,
      mimeType: "application/x-sqlite3",
      base64Content: dbBase64,
      parentId: backupFolderId,
    });
  }

  const existingReceiptNames = await listFolderFileNames(receiptsFolderId);
  let uploadedReceipts = 0;
  let skippedReceipts = 0;

  if (FileSystem.documentDirectory) {
    const entries = await FileSystem.readDirectoryAsync(
      FileSystem.documentDirectory
    ).catch(() => [] as string[]);

    for (const entry of entries) {
      if (!MONTH_FOLDER_REGEX.test(entry)) continue;
      const folderUri = `${FileSystem.documentDirectory}${entry}/`;
      const files = await FileSystem.readDirectoryAsync(folderUri).catch(
        () => [] as string[]
      );

      for (const file of files) {
        if (!file.endsWith(".jpg")) continue;
        const remoteName = `${entry}_${file}`;
        if (existingReceiptNames.has(remoteName)) {
          skippedReceipts += 1;
          continue;
        }
        const imgBase64 = await FileSystem.readAsStringAsync(
          `${folderUri}${file}`,
          { encoding: FileSystem.EncodingType.Base64 }
        );
        await uploadMultipartBase64({
          name: remoteName,
          mimeType: "image/jpeg",
          base64Content: imgBase64,
          parentId: receiptsFolderId,
        });
        uploadedReceipts += 1;
      }
    }
  }

  const syncLog = recordSyncLog(dbFileId);
  return {
    dbFileId,
    uploadedReceipts,
    skippedReceipts,
    syncedAt: syncLog.lastSyncedAt,
  };
}
