import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const TRANSACTION_TYPES = ["INCOME", "EXPENSE"] as const;
export type TransactionType = (typeof TRANSACTION_TYPES)[number];

export const INPUT_SOURCES = [
  "MANUAL",
  "VOICE",
  "OCR_PHYSICAL",
  "OCR_MARKETPLACE",
  "SHARE_INTENT",
  "NOTIFICATION_AUTO",
] as const;
export type InputSource = (typeof INPUT_SOURCES)[number];

export const TRANSACTION_STATUSES = ["CONFIRMED", "DRAFT", "IGNORED"] as const;
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number];

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").$type<TransactionType>().notNull(),
  icon: text("icon").notNull(),
  keywords: text("keywords").notNull().default(""),
});

export const transactions = sqliteTable(
  "transactions",
  {
    id: text("id").primaryKey(),
    type: text("type").$type<TransactionType>().notNull(),
    amount: integer("amount").notNull(),
    adminFee: integer("admin_fee").notNull().default(0),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    notes: text("notes").notNull().default(""),
    transactionDate: text("transaction_date").notNull(),
    inputSource: text("input_source").$type<InputSource>().notNull(),
    status: text("status").$type<TransactionStatus>().notNull().default("CONFIRMED"),
    sourceApp: text("source_app"),
    receiptUri: text("receipt_uri"),
    rawHash: text("raw_hash").unique(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_tx_date").on(table.transactionDate),
    index("idx_tx_status").on(table.status),
    index("idx_tx_type").on(table.type),
  ]
);

export const syncLogs = sqliteTable("sync_logs", {
  id: text("id").primaryKey(),
  lastSyncedAt: text("last_synced_at").notNull(),
  driveBackupFileId: text("drive_backup_file_id"),
});

export type CategoryRow = typeof categories.$inferSelect;
export type NewCategoryRow = typeof categories.$inferInsert;
export type TransactionRow = typeof transactions.$inferSelect;
export type NewTransactionRow = typeof transactions.$inferInsert;
export type SyncLogRow = typeof syncLogs.$inferSelect;
