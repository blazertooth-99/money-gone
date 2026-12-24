import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "./client";
import {
  categories,
  syncLogs,
  transactions,
  type CategoryRow,
  type InputSource,
  type NewTransactionRow,
  type SyncLogRow,
  type TransactionRow,
  type TransactionStatus,
  type TransactionType,
} from "./schema";

export interface PeriodSummary {
  period: string;
  totalIncome: number;
  totalExpense: number;
  totalAdminFee: number;
  netBalance: number;
  count: number;
}

export interface YearlySummary extends PeriodSummary {
  monthlyBreakdown: PeriodSummary[];
}

export interface ExportTransactionProjection {
  transactionDate: string;
  type: TransactionType;
  categoryName: string;
  title: string;
  amount: number;
  adminFee: number;
  notes: string;
  inputSource: InputSource;
  sourceApp: string | null;
  receiptUri: string | null;
}

export interface CreateTransactionInput {
  id?: string;
  type: TransactionType;
  amount: number;
  adminFee?: number;
  categoryId?: string | null;
  title: string;
  notes?: string;
  transactionDate?: string;
  inputSource: InputSource;
  status?: TransactionStatus;
  sourceApp?: string | null;
  receiptUri?: string | null;
  rawHash?: string | null;
}

export function formatIsoDateTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function toIntegerAmount(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Invalid monetary amount: ${value}`);
  }
  const rounded = Math.round(value);
  if (rounded < 0) {
    throw new RangeError(`Monetary amount cannot be negative: ${value}`);
  }
  return rounded;
}

export function generateId(): string {
  const hex = () => Math.floor(Math.random() * 0x10000).toString(16).padStart(4, "0");
  return `${hex()}${hex()}-${hex()}-4${hex().slice(1)}-${((8 + Math.floor(Math.random() * 4)).toString(16))}${hex().slice(1)}-${hex()}${hex()}${hex()}`;
}

export function getMonthlySummary(yearMonth: string): PeriodSummary {
  const row = db
    .select({
      totalIncome: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'INCOME' THEN ${transactions.amount} ELSE 0 END), 0)`,
      totalExpense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'EXPENSE' THEN ${transactions.amount} ELSE 0 END), 0)`,
      totalAdminFee: sql<number>`COALESCE(SUM(${transactions.adminFee}), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.status, "CONFIRMED"),
        sql`strftime('%Y-%m', ${transactions.transactionDate}) = ${yearMonth}`
      )
    )
    .get();

  const totalIncome = Math.trunc(row?.totalIncome ?? 0);
  const totalExpense = Math.trunc(row?.totalExpense ?? 0);
  const totalAdminFee = Math.trunc(row?.totalAdminFee ?? 0);

  return {
    period: yearMonth,
    totalIncome,
    totalExpense,
    totalAdminFee,
    netBalance: totalIncome - totalExpense - totalAdminFee,
    count: Math.trunc(row?.count ?? 0),
  };
}

export function getYearlySummary(year: string): YearlySummary {
  const rows = db
    .select({
      month: sql<string>`strftime('%Y-%m', ${transactions.transactionDate})`,
      totalIncome: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'INCOME' THEN ${transactions.amount} ELSE 0 END), 0)`,
      totalExpense: sql<number>`COALESCE(SUM(CASE WHEN ${transactions.type} = 'EXPENSE' THEN ${transactions.amount} ELSE 0 END), 0)`,
      totalAdminFee: sql<number>`COALESCE(SUM(${transactions.adminFee}), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.status, "CONFIRMED"),
        sql`strftime('%Y', ${transactions.transactionDate}) = ${year}`
      )
    )
    .groupBy(sql`strftime('%Y-%m', ${transactions.transactionDate})`)
    .orderBy(sql`strftime('%Y-%m', ${transactions.transactionDate}) ASC`)
    .all();

  const monthlyBreakdown: PeriodSummary[] = rows.map((r) => {
    const totalIncome = Math.trunc(r.totalIncome);
    const totalExpense = Math.trunc(r.totalExpense);
    const totalAdminFee = Math.trunc(r.totalAdminFee);
    return {
      period: r.month,
      totalIncome,
      totalExpense,
      totalAdminFee,
      netBalance: totalIncome - totalExpense - totalAdminFee,
      count: Math.trunc(r.count),
    };
  });

  const totals = monthlyBreakdown.reduce(
    (acc, item) => ({
      totalIncome: acc.totalIncome + item.totalIncome,
      totalExpense: acc.totalExpense + item.totalExpense,
      totalAdminFee: acc.totalAdminFee + item.totalAdminFee,
      count: acc.count + item.count,
    }),
    { totalIncome: 0, totalExpense: 0, totalAdminFee: 0, count: 0 }
  );

  return {
    period: year,
    ...totals,
    netBalance: totals.totalIncome - totals.totalExpense - totals.totalAdminFee,
    monthlyBreakdown,
  };
}

export function getTransactionsByStatus(
  status: TransactionStatus,
  limit = 200,
  offset = 0
): TransactionRow[] {
  return db
    .select()
    .from(transactions)
    .where(eq(transactions.status, status))
    .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt))
    .limit(limit)
    .offset(offset)
    .all();
}

export function getConfirmedTransactionsByPeriod(period: string): TransactionRow[] {
  const formatPattern = period.length === 4 ? "%Y" : "%Y-%m";
  return db
    .select()
    .from(transactions)
    .where(
      and(
        eq(transactions.status, "CONFIRMED"),
        sql`strftime(${formatPattern}, ${transactions.transactionDate}) = ${period}`
      )
    )
    .orderBy(desc(transactions.transactionDate), desc(transactions.createdAt))
    .all();
}

export function getExportTransactionsByPeriod(
  period: string
): ExportTransactionProjection[] {
  const formatPattern = period.length === 4 ? "%Y" : "%Y-%m";
  const rows = db
    .select({
      transactionDate: transactions.transactionDate,
      type: transactions.type,
      categoryName: sql<string>`COALESCE(${categories.name}, 'Tanpa Kategori')`,
      title: transactions.title,
      amount: transactions.amount,
      adminFee: transactions.adminFee,
      notes: transactions.notes,
      inputSource: transactions.inputSource,
      sourceApp: transactions.sourceApp,
      receiptUri: transactions.receiptUri,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        eq(transactions.status, "CONFIRMED"),
        sql`strftime(${formatPattern}, ${transactions.transactionDate}) = ${period}`
      )
    )
    .orderBy(transactions.transactionDate)
    .all();

  return rows;
}

export function insertTransaction(input: CreateTransactionInput): TransactionRow {
  const now = formatIsoDateTime();
  const record: NewTransactionRow = {
    id: input.id ?? generateId(),
    type: input.type,
    amount: toIntegerAmount(input.amount),
    adminFee: toIntegerAmount(input.adminFee ?? 0),
    categoryId: input.categoryId ?? null,
    title: input.title.trim() || "Transaksi",
    notes: input.notes?.trim() ?? "",
    transactionDate: input.transactionDate ?? now,
    inputSource: input.inputSource,
    status: input.status ?? "CONFIRMED",
    sourceApp: input.sourceApp ?? null,
    receiptUri: input.receiptUri ?? null,
    rawHash: input.rawHash ?? null,
    createdAt: now,
  };

  db.insert(transactions)
    .values(record)
    .onConflictDoNothing({ target: transactions.rawHash })
    .run();

  return record as TransactionRow;
}

export function batchInsertDraftTransactions(
  items: readonly CreateTransactionInput[]
): number {
  if (items.length === 0) return 0;
  const now = formatIsoDateTime();
  let insertedCount = 0;

  db.transaction((tx) => {
    for (const item of items) {
      const result = tx
        .insert(transactions)
        .values({
          id: item.id ?? generateId(),
          type: item.type,
          amount: toIntegerAmount(item.amount),
          adminFee: toIntegerAmount(item.adminFee ?? 0),
          categoryId: item.categoryId ?? null,
          title: item.title.trim() || "Transaksi",
          notes: item.notes?.trim() ?? "",
          transactionDate: item.transactionDate ?? now,
          inputSource: item.inputSource,
          status: item.status ?? "DRAFT",
          sourceApp: item.sourceApp ?? null,
          receiptUri: item.receiptUri ?? null,
          rawHash: item.rawHash ?? null,
          createdAt: now,
        })
        .onConflictDoNothing({ target: transactions.rawHash })
        .run();
      insertedCount += result.changes;
    }
  });

  return insertedCount;
}

export function updateTransactionStatus(
  id: string,
  status: TransactionStatus
): void {
  db.update(transactions)
    .set({ status })
    .where(eq(transactions.id, id))
    .run();
}

export function updateTransaction(
  id: string,
  patch: Partial<
    Pick<
      CreateTransactionInput,
      "type" | "amount" | "adminFee" | "categoryId" | "title" | "notes" | "transactionDate" | "status" | "receiptUri"
    >
  >
): void {
  const updates: Partial<NewTransactionRow> = {};
  if (patch.type !== undefined) updates.type = patch.type;
  if (patch.amount !== undefined) updates.amount = toIntegerAmount(patch.amount);
  if (patch.adminFee !== undefined) updates.adminFee = toIntegerAmount(patch.adminFee);
  if (patch.categoryId !== undefined) updates.categoryId = patch.categoryId;
  if (patch.title !== undefined) updates.title = patch.title.trim() || "Transaksi";
  if (patch.notes !== undefined) updates.notes = patch.notes.trim();
  if (patch.transactionDate !== undefined) updates.transactionDate = patch.transactionDate;
  if (patch.status !== undefined) updates.status = patch.status;
  if (patch.receiptUri !== undefined) updates.receiptUri = patch.receiptUri;

  if (Object.keys(updates).length === 0) return;
  db.update(transactions).set(updates).where(eq(transactions.id, id)).run();
}

export function deleteTransaction(id: string): void {
  db.delete(transactions).where(eq(transactions.id, id)).run();
}

export interface BatchDeleteResult {
  deletedCount: number;
  orphanReceiptUris: string[];
}

export function deleteTransactionsBatch(
  ids: readonly string[]
): BatchDeleteResult {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { deletedCount: 0, orphanReceiptUris: [] };
  }

  let deletedCount = 0;
  const orphanReceiptUris: string[] = [];

  db.transaction((tx) => {
    const candidateReceipts = new Set<string>();
    const chunkSize = 100;

    for (let i = 0; i < uniqueIds.length; i += chunkSize) {
      const chunk = uniqueIds.slice(i, i + chunkSize);
      const rows = tx
        .select({ receiptUri: transactions.receiptUri })
        .from(transactions)
        .where(inArray(transactions.id, chunk))
        .all();

      for (const row of rows) {
        if (row.receiptUri) {
          candidateReceipts.add(row.receiptUri);
        }
      }

      const res = tx
        .delete(transactions)
        .where(inArray(transactions.id, chunk))
        .run();
      deletedCount += res.changes;
    }

    if (candidateReceipts.size > 0) {
      const receiptList = Array.from(candidateReceipts);
      const stillReferenced = new Set<string>();

      for (let i = 0; i < receiptList.length; i += chunkSize) {
        const chunk = receiptList.slice(i, i + chunkSize);
        const refs = tx
          .select({ receiptUri: transactions.receiptUri })
          .from(transactions)
          .where(inArray(transactions.receiptUri, chunk))
          .all();
        for (const r of refs) {
          if (r.receiptUri) stillReferenced.add(r.receiptUri);
        }
      }

      for (const uri of receiptList) {
        if (!stillReferenced.has(uri)) {
          orphanReceiptUris.push(uri);
        }
      }
    }
  });

  return { deletedCount, orphanReceiptUris };
}

export interface CategoryRecapItem {
  categoryId: string | null;
  categoryName: string;
  categoryIcon: string;
  type: TransactionType;
  totalAmount: number;
  count: number;
}

export function getCategoryRecapByPeriod(period: string): CategoryRecapItem[] {
  const formatPattern = period.length === 4 ? "%Y" : "%Y-%m";
  const rows = db
    .select({
      categoryId: transactions.categoryId,
      categoryName: sql<string>`COALESCE(${categories.name}, 'Lainnya')`,
      categoryIcon: sql<string>`COALESCE(${categories.icon}, 'circle-ellipsis')`,
      type: transactions.type,
      totalAmount: sql<number>`COALESCE(SUM(${transactions.amount}), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(
        eq(transactions.status, "CONFIRMED"),
        sql`strftime(${formatPattern}, ${transactions.transactionDate}) = ${period}`
      )
    )
    .groupBy(transactions.categoryId, transactions.type)
    .orderBy(sql`SUM(${transactions.amount}) DESC`)
    .all();

  return rows.map((r) => ({
    categoryId: r.categoryId,
    categoryName: r.categoryName,
    categoryIcon: r.categoryIcon,
    type: r.type,
    totalAmount: Math.trunc(r.totalAmount),
    count: Math.trunc(r.count),
  }));
}

/**
 * Returns local receipt_uri values belonging exclusively to transactions whose
 * transaction_date is strictly older than cutoffIso (YYYY-MM-DD HH:mm:ss).
 * Any receipt still referenced by a newer transaction is preserved.
 */
export function getReceiptUrisOlderThan(cutoffIso: string): string[] {
  const olderRows = db
    .select({ receiptUri: transactions.receiptUri })
    .from(transactions)
    .where(
      and(
        sql`${transactions.receiptUri} IS NOT NULL`,
        sql`${transactions.receiptUri} != ''`,
        sql`${transactions.transactionDate} < ${cutoffIso}`
      )
    )
    .all();

  if (olderRows.length === 0) return [];

  const newerRows = db
    .select({ receiptUri: transactions.receiptUri })
    .from(transactions)
    .where(
      and(
        sql`${transactions.receiptUri} IS NOT NULL`,
        sql`${transactions.receiptUri} != ''`,
        sql`${transactions.transactionDate} >= ${cutoffIso}`
      )
    )
    .all();

  const stillNeeded = new Set<string>();
  for (const r of newerRows) {
    if (r.receiptUri) stillNeeded.add(r.receiptUri);
  }

  const uniqueOld = new Set<string>();
  for (const r of olderRows) {
    if (r.receiptUri && !stillNeeded.has(r.receiptUri)) {
      uniqueOld.add(r.receiptUri);
    }
  }

  return Array.from(uniqueOld);
}

export function clearReceiptUris(relativePaths: readonly string[]): number {
  if (relativePaths.length === 0) return 0;
  let updated = 0;
  db.transaction((tx) => {
    const chunkSize = 100;
    for (let i = 0; i < relativePaths.length; i += chunkSize) {
      const chunk = relativePaths.slice(i, i + chunkSize);
      const res = tx
        .update(transactions)
        .set({ receiptUri: null })
        .where(inArray(transactions.receiptUri, chunk))
        .run();
      updated += res.changes;
    }
  });
  return updated;
}

export function getAllCategories(type?: TransactionType): CategoryRow[] {
  if (type) {
    return db.select().from(categories).where(eq(categories.type, type)).all();
  }
  return db.select().from(categories).all();
}

export function getLatestSyncLog(): SyncLogRow | null {
  return (
    db.select().from(syncLogs).orderBy(desc(syncLogs.lastSyncedAt)).limit(1).get() ??
    null
  );
}

export function recordSyncLog(driveBackupFileId: string | null): SyncLogRow {
  const row: SyncLogRow = {
    id: generateId(),
    lastSyncedAt: formatIsoDateTime(),
    driveBackupFileId,
  };
  db.insert(syncLogs).values(row).run();
  return row;
}
