<div align="center">

<img src="assets/meow-app-icon.png" alt="MonGone Meow" width="112" />

# MonGone Meow — Theme v2 (Cat Edition)

**Local-first Android personal finance tracker reskinned with warm hand-drawn cat illustrations, pastel category timelines, and die-cut Dark Mode stickers — zero backend, zero subscription, full data ownership.**

[![Edition](https://img.shields.io/badge/Edition-Theme%20v2%20Meow-F0C48B?style=flat-square&labelColor=3E3233)](CHANGELOG.md)
[![Release](https://img.shields.io/badge/Download%20APK-v1.3.0--meow-B84D42?style=flat-square&logo=android&logoColor=white)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0-meow/MoneyGone-Meow-v1.3.0-meow-android.apk)
[![Branch](https://img.shields.io/badge/Branch-theme%2Fmeow--cat--v2-3D7A5A?style=flat-square)](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2)
[![Platform](https://img.shields.io/badge/Platform-Android%207.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white)](app.json)
[![Expo](https://img.shields.io/badge/Expo-SDK%2053-000020?style=flat-square&logo=expo&logoColor=white)](package.json)
[![React Native](https://img.shields.io/badge/React%20Native-0.79.6-61DAFB?style=flat-square&logo=react&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)

</div>

---

## Download APK (Siap Install — Android 7.0+)

| Edisi | Versi / Tag | Branch | Package ID | Direct Download APK |
| :--- | :--- | :--- | :--- | :--- |
| **MonGone Meow (Theme v2)** | [`v1.3.0-meow`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.0-meow) | `theme/meow-cat-v2` | `com.mongone.app` *(OAuth-ready)* | [**Download `MoneyGone-Meow-v1.3.0-meow-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0-meow/MoneyGone-Meow-v1.3.0-meow-android.apk) |
| **MonGone Retro (Theme v1)** | [`v1.3.0`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.0) | `main` | `com.mongone.app` *(OAuth-ready)* | [**Download `MoneyGone-v1.3.0-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0/MoneyGone-v1.3.0-android.apk) |

> **Catatan Instalasi:** Kedua APK default memakai package ID `com.mongone.app` agar **Google Sign-In, Drive Backup, Google Sheets Export, dan Notification Listener** langsung berfungsi tanpa rekonfigurasi OAuth. Menginstall edisi Meow di atas edisi Retro v1.3.0 akan melakukan upgrade in-place (`versionCode 5 > 4`) tanpa menghapus database SQLite lokal Anda. Untuk install berdampingan (*side-by-side*), lihat opsi `APP_VARIANT=meow-standalone` di bawah.

---

## Overview & Design Philosophy

**MonGone Meow (`theme/meow-cat-v2`)** is a visual reskin branch of **MoneyGone**, keeping **100% feature parity** with the Retro Edition on `main` while transforming every screen into a warm, tactile, stationery-inspired cat ledger:

- **Strict Feature Freeze**: Zero changes to SQLite/Drizzle schema, transaction integer math, Indonesian voice parser, high-res tiled OCR + non-receipt guard, Kotlin `NotificationListenerService`, Share Intent bypass, Google Drive Backup, or `.xlsx` / Google Sheets export.
- **Cozy Pastel Light Mode (`Meow Warm`)**: Warm cream paper (`#FFF8EE`), espresso ink (`#3E3233`), category-tinted pastel pill cards (Peach, Butter, Sage Mint, Sky Mist, Blush), vertical date timelines, reactive peeking cats perched on cards/modals, and a floating pill bottom navigation bar.
- **Harmonic Espresso Dark Mode (`Meow Cocoa`)**: Avoids harsh pure black or cold blue-navy in favor of warm **Deep Cocoa (`#1B1615`)** and **Roasted Mocha (`#251F1E`)** surfaces paired with custom **die-cut warm-cream (`#FFF6E9`) sticker variants** for every cat asset so dark-brown hand-drawn outlines, whiskers, `?` marks, and swirls remain razor-sharp.

---

## Core Features (Verified Against Codebase)

### 1. Four On-Device Input Pipelines
- **Manual Entry**: Fast expense/income form with integer-only Rupiah input (`tabular-nums`), admin fee field, interactive `SimpleDatePickerModal` (calendar grid + quick month/year jump + `HH:mm`), category pills, and auto-clearing validation errors.
- **Indonesian Voice Input**: On-device Speech-to-Text (`expo-speech-recognition`) parsed into amount (`rb`, `k`, `juta`, spoken words), merchant, admin fee, internal transfer flag, and category.
- **Offline Receipt OCR & Share Sheet**: High-resolution upright ML Kit OCR with automatic vertical tiling for long thermal receipts, **`validateReceiptText()` non-receipt rejection** (blocks WhatsApp chat lists, contact screens, social feeds before saving files), phone-number stripping, candidate nominal pills, and direct Android Share Sheet ingestion (`expo-share-intent`) with immediate splash bypass.
- **Auto-Capture Notification Listener**: Custom Kotlin `NotificationListenerService` + FIFO `SharedPreferences` queue (max 100 items, 60s SHA-256 dedup) strictly whitelisted to 5 Indonesian apps (`m-BCA / myBCA`, `OCTO Mobile`, `GoPay / Gojek`, `Shopee / ShopeePay`, `DANA`) with live OS status checks for Notification Access & Battery (`No Restrictions`).

### 2. Dashboard, Dual Timeline History, & Analytics
- **Dashboard (`index.tsx`)**: Monthly balance card with reactive balance-mood peeking cat, **Yearly Balance (`Saldo Bersih Tahun`)** summary card, tappable `MonthYearPickerModal`, pastel Quick Actions (`Manual`, `Suara`, `Scan Nota`), and tap-to-edit recent transactions.
- **Dual-View Riwayat (`history.tsx`)**:
  - **List View**: Vertical date timeline with dot markers, category-tinted pastel pill cards, dedicated month & year steppers + `MonthYearPickerModal`, search, `Semua` / `Pengeluaran` / `Pemasukan` / `Kategori` filter chips.
  - **Calendar Detail View**: Interactive `Hari` (7-column calendar with income/expense dots) and `Bulan` (12-month grid) modes + `Sort by` (`Terbaru`, `Terlama`, `Terbesar`, `Terkecil`).
  - **In-Place Edit & Safe Delete**: Tap any transaction to edit (`TransactionEditModal`), single delete via `⋮` menu or edit sheet (`MeowConfirmDialog` with shocked cat), and multi-select batch delete (`Pilih` / long-press, atomic SQLite delete + orphan receipt cleanup, dramatic `X X` cat confirmation).
- **Grafik & Rekap (`analytics.tsx`)**: Interactive SVG paired bar chart (Per Bulan weekly distribution & Per Tahun 12-month comparison), cashflow ratio bar, per-category breakdown with cat stickers, and clickable yearly monthly ledger table.

### 3. Settings, Drafts Inbox, Backup, & Storage Hygiene
- **Draf Notifikasi (`/drafts`, accessible from Pengaturan)**: Live pending draft count badge on the Settings tab, `Possible Internal Transfer` badge, one-tap `Konfirmasi` / `Abaikan` (`IGNORED` excluded from Dashboard/Export).
- **Theme Switcher**: Persisted `Terang` (`Meow Warm`), `Gelap` (`Meow Cocoa`), or `Sistem` via `PanelUITheme.setTheme` + `expo-file-system`.
- **Export & Manual Backup**: Monthly/yearly confirmed ledger export to local `.xlsx` (SheetJS) or **Google Sheets API v4**, plus manual Google Drive backup (`.db` + compressed receipts) with automatic silent OAuth token refresh on `401`.
- **Receipt Storage Hygiene**: Compressed `1280px` JPEG `0.8` archive under `YYYY-MM/NOTA_YYYYMMDD_HHmmss.jpg` and **Purge Receipt Photos > 1 Year** (queries both SQLite `transaction_date < cutoff` and filesystem filenames without touching numeric ledger rows).

---

## Architecture & Tech Stack

```mermaid
flowchart LR
    subgraph Inputs["On-Device Inputs"]
        M[Manual + DatePicker]
        V[Voice STT]
        O[Camera / Gallery / Share OCR<br/>+ Non-Receipt Guard]
        N[Kotlin NotificationListener<br/>5-App Whitelist]
    end

    subgraph Core["Local-First Core"]
        P[Regex Parsers &<br/>Auto-Categorizer]
        DB[(Expo SQLite + Drizzle ORM<br/>INTEGER IDR · ISO Dates)]
        FS[Compressed Receipt Archive<br/>YYYY-MM/NOTA_*.jpg]
    end

    subgraph MeowUI["Meow Theme v2 UI (Uniwind + PanelUI)"]
        T[Floating Pill Bottom Nav<br/>Dashboard · Riwayat · Catat · Grafik · Atur]
        C[CatAssets Registry<br/>26 Light + 26 Dark Die-Cut Stickers]
        EX[XLSX / Google Sheets v4 / Drive Backup]
    end

    M --> DB
    V --> P --> DB
    O --> P --> DB
    O --> FS
    N -->|AppState active batch tx| P --> DB
    DB --> T
    C --> T
    DB --> EX
```

| Layer | Technology |
| :--- | :--- |
| **Core** | React Native `0.79.6` · Expo SDK `53` · Expo Router `5` · TypeScript `5.8` |
| **Styling & UI** | Uniwind (`Tailwind CSS v4`) · PanelUI Native `1.10` · Reanimated `4.1` · `react-native-svg` · `@shopify/flash-list` |
| **Storage** | `expo-sqlite` · Drizzle ORM · `expo-file-system` · `expo-image` · `expo-image-manipulator` |
| **Native & Inputs** | Custom Kotlin Expo Module (`NotificationListenerService`) · `@react-native-ml-kit/text-recognition` · `expo-speech-recognition` · `expo-share-intent` |
| **Cloud & Export** | `@react-native-google-signin/google-signin` · Google Drive/Sheets API v4 · SheetJS (`xlsx`) · `expo-sharing` |
| **Testing** | Jest `30` · `ts-jest` |

---

## Theme System & Cat Asset Architecture

### Color Tokens (WCAG AA Contrast Verified)

| Semantic Token | Meow Light (`Meow Warm`) | Meow Dark (`Meow Cocoa`) | Role |
| :--- | :--- | :--- | :--- |
| `bg` / `--color-background` | `#FFF8EE` | `#1B1615` | Main canvas (Warm Cream / Deep Cocoa) |
| `surface` / `--color-surface` | `#FAF5EB` | `#251F1E` | Secondary surface / segmented track |
| `card` / `--color-card` | `#FFFFFF` | `#251F1E` | Elevated cards, modals, floating tab pill |
| `border` / `--color-border` | `#EDE3D5` | `#3C322F` | Subtle hairline borders & timeline rail |
| `text` / `--color-foreground` | `#3E3233` | `#F7EFE5` | Primary ink (Espresso / Warm Cream) |
| `muted` / `--color-muted-foreground` | `#7A6A69` | `#B8A89A` | Secondary captions & timestamps |
| `primary` / `--color-primary` | `#3E3233` | `#F0C48B` | Active filter pills & primary highlights |
| `income` / `incomeSoft` | `#3D7A5A` / `#E1F2E4` | `#7CC49B` / `#1F2D26` | Positive amounts (`+Rp`) & Sage Mint tint |
| `expense` / `expenseSoft` | `#B84D42` / `#FDEBD8` | `#E88274` / `#352721` | Negative amounts (`-Rp`) & Soft Peach tint |
| `warning` / `warningSoft` | `#C98A2C` / `#FDF3D0` | `#ECC06A` / `#322B1E` | Admin fees, drafts badge, Butter Cream tint |
| Category Tints (`peach` / `butter` / `mint` / `sky` / `blush`) | `#FDEBD8` · `#FDF3D0` · `#E1F2E4` · `#E2EFF8` · `#F3E7F2` | `#352721` · `#322B1E` · `#1F2D26` · `#1E2933` · `#312227` | Soft tinted transaction pill cards & category badges |

### Sprite Slicing & Dark-Mode Die-Cut Strategy
- The source 49-cat hand-drawn sprite sheet was sliced via **8-connected alpha component detection + proximity clustering** (keeping whiskers, `?` marks, and swirls attached to each parent head without clipping or neighbor bleed) into **26 unique semantic expressions** normalized to `256×256` transparent PNGs.
- Every expression ships in two variants registered centrally in [`src/constants/catAssets.ts`](src/constants/catAssets.ts):
  - `assets/cats/light/<name>.png` — clean transparent hand-drawn art for Light Mode.
  - `assets/cats/dark/<name>.png` — pre-baked **anti-aliased warm-cream (`#FFF6E9`) die-cut sticker outline** for Dark Mode, automatically selected by [`CatSticker`](src/components/CatSticker.tsx).

### Cat Expression → UX State Mapping

| Surface / State | Cat Expression | Behavior / Meaning |
| :--- | :--- | :--- |
| **Floating Bottom Nav** (`Dashboard` / `Riwayat` / `Catat` / `Grafik` / `Atur`) | `cat_calm_white`→`cat_wink_calico`, `cat_peeking_grey`→`cat_cheerful_calico`, `cat_wink_white`→`cat_sparkle_white`, `cat_thinking_orange`→`cat_starry_yellow`, `cat_sleepy_orange`→`cat_blush_yellow` | Expression swaps & soft pastel pill highlights on active tab |
| **Dashboard Monthly Balance** (Peeking Mascot) | `cat_starry_yellow` (> 0) · `cat_calm_white` (= 0) · `cat_worried_flat` (< 0) | Reactive mood perched on top edge of balance card |
| **DatePicker & Month/Year Modals** | `cat_wink_white` / `cat_question_grey` | Corner peeking sticker clear of `< >` and calendar taps |
| **Catat Form Type Switch** | `cat_sad_cream` (Pengeluaran) · `cat_love_yellow` (Pemasukan) | Instant visual polarity cue |
| **OCR Loading / Rejected / Ambiguous** | `cat_question_grey` (wobble) · `cat_sideeye_grey` · `cat_nervous_calico` | Reduced-motion aware feedback |
| **Riwayat Batch Select / Delete Dialogs** | `cat_angry_orange` (select header) · `cat_shocked_white` (single delete) · `cat_dead_orange` (batch delete) | Clear friction against accidental deletion |
| **Pengaturan Auto-Capture Status** | `cat_sleepy_orange` (0/2) · `cat_question_grey` (1/2) · `cat_sparkle_white` (2/2) | Live OS permission health indicator |
| **Empty States** (Dashboard / Riwayat / Grafik / Draf) | `cat_sleepy_orange` · `cat_question_grey` (no search match) | Warm, human empty state copy |

---

## Branch Strategy & Separate Build (Retro vs Meow Edition)

| Edition | Git Branch | App Label | Default Android Package | Release Artifact |
| :--- | :--- | :--- | :--- | :--- |
| **Retro Edition** | `main` | `MonGone` | `com.mongone.app` | `MoneyGone-vX.Y.Z-android.apk` |
| **Meow Edition (Theme v2)** | `theme/meow-cat-v2` | `MonGone Meow` | `com.mongone.app` *(default)* or `com.mongone.app.meow` *(opt-in standalone)* | `MoneyGone-Meow-vX.Y.Z-android.apk` |

### Important OAuth & Side-by-Side Installation Notes
Configured via [`app.config.js`](app.config.js):
1. **Default Meow Build (`APP_VARIANT=meow`, OAuth-safe)**: Keeps `android.package = "com.mongone.app"` so your existing Google Sign-In / Drive Backup OAuth client (`SHA-1` + `com.mongone.app`) and `NotificationListenerService` work immediately with zero reconfiguration. Installing replaces the Retro APK in place while preserving your SQLite database.
2. **Side-by-Side Build (`APP_VARIANT=meow-standalone`)**: Changes `android.package` to `com.mongone.app.meow` and URL scheme to `mongone-meow` so Retro Edition and Meow Edition can be installed simultaneously on the same phone.
   - **Action required for Google Sign-In / Drive Backup in standalone mode**: Register a second Android OAuth 2.0 Client ID in Google Cloud Console with package name **`com.mongone.app.meow`** and your build's `SHA-1` fingerprint; otherwise Google Sign-In will return `DEVELOPER_ERROR (10)` (offline SQLite, OCR, Voice, `.xlsx` export, and Notification Listener continue working without OAuth).

---

## Project Structure

```text
money-gone/
├── .github/workflows/
│   └── release-android.yml       # Gradle release APK CI for Meow Edition (supports meow & meow-standalone)
├── assets/
│   ├── cats/light/               # 26 clean transparent hand-drawn cat PNGs (256x256)
│   ├── cats/dark/                # 26 warm-cream die-cut sticker cat PNGs (256x256)
│   ├── meow-app-icon.png         # 1024x1024 Meow Edition launcher icon
│   └── meow-adaptive-icon.png    # 1024x1024 safe-padded Android adaptive foreground
├── modules/notification-listener/ # Native Kotlin NotificationListenerService + FIFO queue
├── plugins/withNotificationListener.js
├── src/
│   ├── app/
│   │   ├── _layout.tsx           # PanelUIProvider, ThemeProvider, ShareIntent bypass, Splash
│   │   ├── drafts.tsx            # Drafts inbox (navigated from Pengaturan)
│   │   ├── quick-confirm.tsx     # Share Intent quick confirmation modal
│   │   └── (tabs)/               # Floating pill nav: index, history, add, analytics, settings
│   ├── components/               # CatSticker, MeowConfirmDialog, PawWatermark, TransactionCard, TransactionForm, SimpleDatePickerModal, MonthYearPickerModal, TransactionEditModal, AnimatedSplashOverlay
│   ├── constants/                # catAssets.ts (26-cat registry & mappings), theme.ts (Meow Light/Dark)
│   ├── db/                       # Drizzle schema, SQLite client, queries & category seeding
│   ├── parsers/                  # Voice, OCR receipt (+ non-receipt validator), notification parsers & Jest tests
│   ├── services/                 # OCR tiling, voice, receiptStorage (purge > 1y), Google Auth/Drive/Export
│   ├── theme/ThemeProvider.tsx   # Uniwind + persisted Light/Dark/System preference
│   └── utils/format.ts           # IDR integer formatting, compact labels, Indonesian date formatters
├── app.config.js                 # Variant-aware Expo config (meow vs meow-standalone)
├── app.json                      # Base Meow Edition manifest & launcher icons
└── CHANGELOG.md                  # Full release changelog
```

---

## Setup, Verification, & Local Build

### Prerequisites
- **Node.js 20+**, **npm**
- **JDK 17** & **Android SDK** (API 35, Build Tools `35.0.0`, NDK `27.1.12297006`) for native Android builds

### Verify Locally
```bash
git checkout theme/meow-cat-v2
npm install --legacy-peer-deps
npm run typecheck
npm test
```

### Build Android APK (Meow Edition)
```bash
# Default OAuth-compatible build (com.mongone.app)
npx expo prebuild --platform android --clean --no-install
cd android && ./gradlew assembleRelease

# Optional side-by-side standalone build (com.mongone.app.meow)
# Bash / macOS / Linux:
APP_VARIANT=meow-standalone npx expo prebuild --platform android --clean --no-install
# Windows PowerShell:
$env:APP_VARIANT="meow-standalone"; npx expo prebuild --platform android --clean --no-install
cd android && ./gradlew assembleRelease
```

---

## Screenshots (Placeholder)

> Place captured device screenshots under `docs/screenshots/` to populate this gallery.

| Screen | Meow Light (`Meow Warm`) | Meow Dark (`Meow Cocoa`) |
| :--- | :--- | :--- |
| **Dashboard** | `docs/screenshots/meow-light-dashboard.png` | `docs/screenshots/meow-dark-dashboard.png` |
| **Riwayat (Timeline & Calendar)** | `docs/screenshots/meow-light-riwayat.png` | `docs/screenshots/meow-dark-riwayat.png` |
| **Catat & DatePicker** | `docs/screenshots/meow-light-catat.png` | `docs/screenshots/meow-dark-catat.png` |
| **Grafik & Rekap** | `docs/screenshots/meow-light-grafik.png` | `docs/screenshots/meow-dark-grafik.png` |
| **Pengaturan & Delete Dialog** | `docs/screenshots/meow-light-settings.png` | `docs/screenshots/meow-dark-settings.png` |

---

## QA & Device Verification Checklist
- [ ] Switch `Terang` / `Gelap` / `Sistem` in **Pengaturan** and verify die-cut cat outlines remain sharp on `#1B1615` Deep Cocoa.
- [ ] Verify floating pill bottom navigation on narrow `360dp` Android screens (zero label wrapping or clipped badges).
- [ ] Test **Dashboard** peeking cat mood across positive, zero, and negative monthly balances + Yearly Balance card tap → Grafik.
- [ ] Test **Riwayat** vertical timeline, Month & Year picker, Calendar `Hari`/`Bulan`, tap-to-edit, Single Delete dialog (`cat_shocked_white`), and Multi-Select Batch Delete dialog (`cat_dead_orange`).
- [ ] Test **Catat** Manual, Voice, OCR valid receipt, OCR non-receipt screenshot rejection (`cat_sideeye_grey`), and `SimpleDatePickerModal` with software keyboard open.
- [ ] Test **Pengaturan → Draf Notifikasi**, live OS Notification Access / Battery status cat, Export `.xlsx`, Drive Backup, and **Purge Receipt Photos > 1 Year**.

---

## Known Limitations & Credits
- **Known Limitations**: Side-by-side installation (`APP_VARIANT=meow-standalone`) requires registering `com.mongone.app.meow` + `SHA-1` in Google Cloud Console before Google Drive/Sheets OAuth will succeed.
- **Visual Inspiration**: Cozy cat bookkeeping aesthetic inspired by warm hand-drawn pastel ledger designs.
- **Assets**: Custom hand-drawn cat expression pack provided by the project owner (`@blazertooth-99`).
