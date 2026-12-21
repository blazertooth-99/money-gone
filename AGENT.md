# MonGone — AGENTS.md

Local-first Android personal finance app. Zero paid backend. Dev Build only (no Expo Go).
Goal: Effortless logging, ultra-lightweight, battery-friendly.

## Mandatory Skills (Store in `.agents/`)
### Technical Skills
- `expo-rn-ts`: Expo Dev Client/Prebuild, TypeScript strict, Expo Router, `expo-image`, `expo-file-system`, `expo-splash-screen`.
- `tailwind-ui-ux`: NativeWind + Gluestack UI + Moti/Reanimated + `FlashList` (clean minimalist UI, high-contrast nominal typography, thumb-friendly actions, smooth 60fps splash morphing).
- `sqlite-drizzle`: `expo-sqlite` + Drizzle ORM, nominal `INTEGER`, indexes, `raw_hash` dedup, batch `db.transaction`, `strftime('%Y-%m')` / `strftime('%Y')`.
- `notification-listener-android`: Native Kotlin `NotificationListenerService` + Config Plugin `AndroidManifest.xml` (5-app whitelist + keyword pre-filter + FIFO queue).
- `android-native-debug`: Gradle/prebuild troubleshooting, `adb logcat`, Android 13-15 runtime permissions & OEM battery restrictions.
- `share-intent-ocr`: `expo-share-intent`, `expo-image-manipulator` (resize max `1280px`), ML Kit OCR, `expo-speech-recognition`.
- `google-sheets-xlsx`: Google Sign-In (`drive.file`, `spreadsheets`), Sheets API v4, SheetJS (`xlsx`), `expo-sharing`.

### Workflow & Output Quality Skills
- `caveman`: Ultra-concise responses, code/diff only. Zero fluff, zero intro/outro.
- `super-power`: Production-ready execution, strict types, explicit edge-case handling (offline, token expired, app killed, double transfer).
- `antislop`: Strictly ban `// TODO`, dummy funcs, boilerplate bloat, and unrequested theory.

## Tech Stack
- **Core:** React Native (Expo Dev Client / Prebuild), TS strict, Expo Router.
- **UI/Motion:** NativeWind, Gluestack UI, Moti/Reanimated, `FlashList`, `expo-image`, `expo-splash-screen`.
- **DB/Storage:** `expo-sqlite`, Drizzle ORM, `expo-file-system`.
- **Auth/Export:** Google Sign-In (`drive.file`, `spreadsheets`), Drive/Sheets API v4, SheetJS (`xlsx`), `expo-sharing`.
- **Input:** `expo-speech-recognition`, `expo-share-intent` (`image/*`, `text/plain`), ML Kit OCR, `expo-image-manipulator`.
- **Native:** Expo Module Kotlin (`NotificationListenerService`) + Config Plugin.
- **Test:** Jest / Vitest (regex parsers, auto-categorizer, balance math).

## Splash Screen
- Native solid background (`expo-splash-screen`).
- Overlay via Reanimated/Moti (UI thread, max 2s): `MonGone` -> morph/extend `MoneyGone` -> fade-out to Dashboard.
- Auto-skip immediately if launched via `Share Intent`.

## Data Schema (SQLite + Drizzle)
- `transactions`:
  - `id` (TEXT PK / UUID), `type` (`'INCOME'|'EXPENSE'`), `amount` (`INTEGER`), `admin_fee` (`INTEGER`, default 0)
  - `category_id`, `title`, `notes`, `transaction_date` (ISO `YYYY-MM-DD HH:mm:ss`)
  - `input_source` (`'MANUAL'|'VOICE'|'OCR_PHYSICAL'|'OCR_MARKETPLACE'|'SHARE_INTENT'|'NOTIFICATION_AUTO'`)
  - `status` (`'CONFIRMED'|'DRAFT'|'IGNORED'`), `source_app`, `receipt_uri`, `raw_hash` (TEXT UNIQUE nullable), `created_at`
  - **Indexes:** `idx_tx_date` (`transaction_date`), `idx_tx_status` (`status`), `idx_tx_type` (`type`).
- `categories`: `id`, `name`, `type`, `icon`, `keywords` (comma-separated for auto-categorization).
- `sync_logs`: `id`, `last_synced_at`, `drive_backup_file_id`.

## Notification Whitelist (Strict)
Only process these packages in Kotlin; drop everything else line 1:
- `com.bca`, `com.bca.mybca.omni.android`
- `id.co.cimbniaga.mobile.android`
- `com.gojek.gopay`, `com.gojek.app`
- `com.shopee.id`
- `id.dana`

## Critical Audit Gates (5 Mandatory)
1. **Battery:** Whitelist check line 1. Pre-filter keywords (`Rp`, `transfer`, `bayar`, `terima`, `masuk`, `keluar`, `berhasil`, `top up`, `qris`). Require `Rp` regex for `com.shopee.id` & `com.gojek.app`. Zero background API/Drive sync.
2. **Storage:** Compress all images to max `1280px` width, JPEG `0.8` via `expo-image-manipulator` before OCR/save (`YYYY-MM/NOTA_YYYYMMDD_HHmmss.jpg`). Delete temp/cache URIs immediately. Kotlin `SharedPreferences` FIFO queue max 100 items + SHA-256 dedup (60s window). Provide manual cleanup for old receipt images.
3. **Perf:** Batch insert pending notifs inside single `db.transaction` on `AppState === 'active'` with `raw_hash` conflict ignore. Use `expo-image` & `FlashList`. Splash must run on UI thread and never block DB/Share Intent init.
4. **Integrity:** Money = `INTEGER` (full IDR, no floats). Dates = ISO `YYYY-MM-DD HH:mm:ss`. Support `IGNORED` status in Drafts to prevent double-counting internal bank <-> e-wallet transfers.
5. **Resilience:** Zero crash if Notification Access, Camera, Mic, or OAuth token is revoked/expired; always show graceful fallback UI + direct Android settings shortcut.

## Mandatory Issue Mitigation Plan (Prevent & Handle)
- **Double Counting (Major):** Flag `top up`/e-wallet transfers as `Possible Internal Transfer` in Drafts. One-tap `IGNORED` action (`status = 'IGNORED'`) & `Merge` option. Exclude `status != 'CONFIRMED'` from Dashboard & Export sums.
- **Notif Dedup & Truncation (Minor):** Kotlin reads `EXTRA_BIG_TEXT` first, falls back to `EXTRA_TEXT`. 60s SHA-256 dedup in `SharedPreferences` + `UNIQUE(raw_hash)` with `onConflictDoNothing()` in SQLite batch insert.
- **OAuth Expiry (Minor):** Wrap Google Drive/Sheets calls with silent token refresh helper. On `401`, abort gracefully, preserve filter state, show `Reconnect Google` prompt; never touch local SQLite data.
- **Cold-Start Share Intent (Major):** Check `hasShareIntent` in root `_layout.tsx` before mounting splash overlay. If true, hide native splash immediately, skip `MonGone->MoneyGone` animation, route straight to Quick Confirmation Sheet.
- **OEM Background Kill (Major):** Expose `isPermissionGranted()` + last-captured timestamp in Settings. Show warning banner with direct Android intents for `Notification Access` and `Battery Optimization: No Restrictions`.
- **RAM Spike — OCR/Export (Minor):** Resize/compress every image (`width: 1280`, `JPEG 0.8`) before ML Kit OCR. Wrap OCR in `try/catch` with manual-input fallback. Project only required columns for `.xlsx` export.
- **Storage Bloat (Minor):** Save compressed receipts only (`YYYY-MM/NOTA_YYYYMMDD_HHmmss.jpg`), delete temp/cache URIs immediately after copy. Add Settings action: `Purge Receipt Photos > 1 Year` (deletes files, sets `receipt_uri = NULL`, keeps transaction rows).

## Subagent Strategy (Context Isolation)
Keep main context lean; delegate strictly 1 task per subagent:
- `native-android-agent` — Skills: `notification-listener-android`, `android-native-debug`, `caveman`, `antislop`. Scope: Expo Module Kotlin (`BankNotificationService.kt`, `PendingNotificationStore.kt`, `Module.kt`) + `withNotificationListener.js`.
- `db-storage-agent` — Skills: `sqlite-drizzle`, `expo-rn-ts`, `caveman`, `antislop`. Scope: Drizzle schema + indexes + `raw_hash`, default category seeding, image compression (`1280px`), `YYYY-MM/` hygiene & cache/old-file cleanup.
- `parser-qa-agent` — Skills: `share-intent-ocr`, `super-power`, `caveman`, `antislop`. Scope: Pure OCR/Voice wrappers, modular Regex parsers (5 notif apps + physical/marketplace receipts + internal transfer detection), keyword auto-categorizer, Jest unit tests.
- `ui-export-agent` — Skills: `tailwind-ui-ux`, `google-sheets-xlsx`, `expo-rn-ts`, `caveman`, `antislop`. Scope: Animated Splash (`MonGone`->`MoneyGone`), `expo-share-intent` routing & Quick Sheet, Dashboard/History/Drafts UI, permission/OEM battery helper screen, Google Sign-In, Drive backup, Sheets API v4 & `.xlsx` export.

## Task Execution Order (1 Prompt = 1 Task)
1. Scaffold, Config & Branding (`main`)
2. Animated Splash `MonGone`->`MoneyGone` with Share Intent bypass (`ui-export-agent`)
3. DB Schema, Indexes, `raw_hash`, Seeding & File Hygiene (`db-storage-agent`)
4. Native Notif Listener Kotlin + Config Plugin (`native-android-agent`)
5. OCR/Voice Wrappers, Regex Parsers, Internal Transfer Flag, Auto-Categorizer & Jest Tests (`parser-qa-agent`)
6. Core UI, `expo-share-intent` Quick Sheet, Drafts (`IGNORED`/confirm batch insert), Storage Purge & Settings/Battery Guide (`ui-export-agent`)
7. Google Auth (silent refresh), Drive Backup & Sheets/`.xlsx` Export (`ui-export-agent`)
8. 5-Gate Critical Audit + `expo prebuild --platform android` (`main`)