import { openDatabaseSync } from "expo-sqlite";
import { drizzle } from "drizzle-orm/expo-sqlite";
import * as schema from "./schema";
import { seedDefaultCategories } from "./seed";

export const DB_FILE_NAME = "mongone.db";

export const sqlite = openDatabaseSync(DB_FILE_NAME);
export const db = drizzle(sqlite, { schema });

let initialized = false;

const INIT_DDL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  icon TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS transactions (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  admin_fee INTEGER NOT NULL DEFAULT 0,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  transaction_date TEXT NOT NULL,
  input_source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  source_app TEXT,
  receipt_uri TEXT,
  raw_hash TEXT UNIQUE,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_tx_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_tx_type ON transactions(type);

CREATE TABLE IF NOT EXISTS sync_logs (
  id TEXT PRIMARY KEY NOT NULL,
  last_synced_at TEXT NOT NULL,
  drive_backup_file_id TEXT
);
`;

export function initDatabase(): void {
  if (initialized) return;
  sqlite.execSync(INIT_DDL);
  seedDefaultCategories(db);
  initialized = true;
}
