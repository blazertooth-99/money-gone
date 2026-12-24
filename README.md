<div align="center">

<img src="assets/meow-app-icon.png" alt="MonGone Meow" width="112" />

# MonGone Meow — Theme v2 (Cat Edition)

**Local-first Android personal finance tracker reskinned with warm hand-drawn cat illustrations, pastel category timelines, and die-cut Dark Mode stickers — zero backend, zero subscription, full data ownership.**

[![Edition](https://img.shields.io/badge/Edition-Theme%20v2%20Meow-F0C48B?style=flat-square&labelColor=3E3233)](CHANGELOG.md)
[![Release](https://img.shields.io/badge/Download%20APK-v1.3.3--meow-B84D42?style=flat-square&logo=android&logoColor=white)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk)
[![Branch](https://img.shields.io/badge/Branch-theme%2Fmeow--cat--v2-3D7A5A?style=flat-square)](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2)
[![Platform](https://img.shields.io/badge/Platform-Android%207.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white)](app.json)
[![Expo](https://img.shields.io/badge/Expo-SDK%2053-000020?style=flat-square&logo=expo&logoColor=white)](package.json)
[![React Native](https://img.shields.io/badge/React%20Native-0.79.6-61DAFB?style=flat-square&logo=react&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)

[Download Meow APK (v1.3.3-meow)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk) · [Google Auth & API Setup](#google-account-drive--sheets-api-setup) · [All Releases](https://github.com/blazertooth-99/money-gone/releases) · [Contributors](#contributors)

</div>

---

## Download APK (Ready to Install — Android 7.0+)

| Edition | Version / Tag | Branch | Package ID | Direct Download APK |
| :--- | :--- | :--- | :--- | :--- |
| **MonGone Meow (Theme v2)** | [`v1.3.3-meow`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.3-meow) | [`theme/meow-cat-v2`](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2) | `com.mongone.app` *(OAuth-ready)* | [**Download `MoneyGone-Meow-v1.3.3-meow-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk) |
| **MonGone Retro (Theme v1)** | [`v1.3.0`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.0) | [`main`](https://github.com/blazertooth-99/money-gone/tree/main) | `com.mongone.app` *(OAuth-ready)* | [**Download `MoneyGone-v1.3.0-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0/MoneyGone-v1.3.0-android.apk) |

> **Installation Note:** Both default APKs share the `com.mongone.app` package ID so **Google Sign-In, Drive Backup, Google Sheets Export, and Notification Listener** work out of the box without re-registering OAuth credentials. Installing Meow Edition (`v1.3.3-meow`, `versionCode 7`) over any previous version performs an in-place upgrade while preserving your local SQLite ledger. For side-by-side installation alongside Retro Edition, see the `APP_VARIANT=meow-standalone` build option below.

---

## App Preview

<div align="center">

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/meow-pink-splash.jpg" alt="Animated Cat Splash Screen (Meow Pink)" width="210" />
      <br />
      <strong>Splash Screen</strong>
      <br />
      <sub>Custom cat wordmark on Meow Pink</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/meow-pink-dashboard.jpg" alt="Dashboard with Reactive Balance Cats (Meow Pink)" width="210" />
      <br />
      <strong>Dashboard · Meow Pink</strong>
      <br />
      <sub>Reactive crying/smiling balance cats &amp; pastel cards</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/meow-pink-datepicker.jpg" alt="Catat Transaction & Date Picker Modal" width="210" />
      <br />
      <strong>Catat &amp; Date Picker</strong>
      <br />
      <sub>Peeking corner cat &amp; botanical sage CTA</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/meow-dark-settings.jpg" alt="Settings & 2-Tier Theme Picker (Meow Cocoa Dark)" width="210" />
      <br />
      <strong>Settings · Meow Cocoa</strong>
      <br />
      <sub>2-tier comfy theme picker &amp; die-cut Dark Mode</sub>
    </td>
  </tr>
</table>

</div>

---

## Overview & Design Philosophy

**MonGone Meow (`theme/meow-cat-v2`)** is a visual reskin branch of **MoneyGone**, keeping **100% feature parity** with the Retro Edition on `main` while transforming every screen into a warm, tactile, stationery-inspired cat ledger:

- **Strict Feature Freeze**: Zero changes to SQLite/Drizzle schema, transaction integer math, Indonesian voice parser, high-res tiled OCR + non-receipt guard, Kotlin `NotificationListenerService`, Share Intent bypass, Google Drive Backup, or `.xlsx` / Google Sheets export.
- **Cozy Pastel Light Mode (`Meow Warm`)**: Warm cream paper (`#FFF8EE`), espresso ink (`#3E3233`), category-tinted pastel pill cards (Peach, Butter, Sage Mint, Sky Mist, Blush), vertical date timelines, reactive peeking cats perched on cards/modals, and a floating pill bottom navigation bar.
- **2nd Light Theme — `Meow Pink` (Blushing Peonies Palette)**: Romantic botanical petal-pink canvas (`#FCEEED`), soft peony highlights (`#F7C6C2`), coral peony accents (`#F7A49E`), muted sage cream surfaces (`#D9D7C2`), and olive stem organic accents (`#948D71`), paired with WCAG AA espresso-plum ink (`#3E3031`) so tabular Rupiah figures and calendars stay razor-sharp.
- **Redesigned Cat-Themed Wordmark (`MonGone` & `MoneyGone`)**: Custom hand-drawn transparent PNG brand assets (`meow-splash-logo-*.png` & `meow-header-logo-*.png`) rendered via GPU-cached `expo-image` with warm die-cut sticker outlines for Dark Mode — zero SVG `<TSpan>` font drift and instant startup performance.
- **Comfy 2-Tier Theme Picker (`Pengaturan`)**: Clean segmented mode control (`Terang` · `Gelap` · `Sistem`) stacked above two symmetric mini-swatch palette cards (`Meow Warm` & `Meow Pink`) with a dynamic active-theme badge and 1-tap switching.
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
- **Theme Switcher (2-Tier Comfy Picker)**: Persisted mode (`Terang`, `Gelap`, `Sistem`) + light palette selector (**`Meow Warm`** & **`Meow Pink`**) with mini color swatches, dynamic status badge, and backward-compatible migration in `mongone-theme.json`.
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

| Semantic Token | Meow Light (`Meow Warm`) | Meow Pink *(Blushing Peonies)* | Meow Dark (`Meow Cocoa`) | Role |
| :--- | :--- | :--- | :--- | :--- |
| `bg` / `--color-background` | `#FFF8EE` | `#FCEEED` *(Blush Petal)* | `#1B1615` | Main canvas |
| `surface` / `--color-surface` | `#FAF5EB` | `#ECEAD9` | `#251F1E` | Secondary surface / segmented track |
| `surfaceSecondary` | `#F3EAD9` | `#D9D7C2` *(Muted Sage Cream)* | `#302826` | Neutral chips, sage tint, soft borders |
| `card` / `--color-card` | `#FFFFFF` | `#FFF9F8` | `#251F1E` | Elevated cards, modals, floating tab pill |
| `border` / `borderStrong` | `#EDE3D5` / `#DFD1BD` | `#EBD5D2` / `#D9D7C2` | `#3C322F` / `#52443F` | Subtle hairline borders & timeline rail |
| `text` / `--color-foreground` | `#3E3233` | `#3E3031` | `#F7EFE5` | Primary ink & tabular Rupiah amounts |
| `muted` / `tabInactive` | `#7A6A69` / `#8F7E7B` | `#6E6650` / `#948D71` *(Olive Stem)* | `#B8A89A` / `#9B8A7E` | Secondary captions & organic inactive icons |
| `primary` / `primaryText` | `#3E3233` / `#FFF8EE` | `#463638` / `#FCEEED` | `#F0C48B` / `#1B1615` | Selected date pill & high-contrast controls |
| `tabActivePill` / `ring` | `#FDF3D0` / `#3D7A5A` | `#F7C6C2` *(Soft Peony)* / `#F7A49E` *(Coral Peony)* | `#352B25` / `#7CC49B` | Active tab highlight & pink-peach focus accents |
| `income` / `incomeSoft` | `#3D7A5A` / `#E1F2E4` | `#4E6B52` / `#E4E2D0` | `#7CC49B` / `#1F2D26` | Positive amounts (`+Rp`) & botanical sage fill |
| `expense` / `expenseSoft` | `#B84D42` / `#FDEBD8` | `#A8423D` / `#FADBD8` | `#E88274` / `#352721` | Negative amounts (`-Rp`) & soft rose-blush fill |
| `warning` / `warningSoft` | `#C98A2C` / `#FDF3D0` | `#9E7338` / `#F5EBD8` | `#ECC06A` / `#322B1E` | Admin fees, drafts badge |
| Category Tints (`peach` / `butter` / `mint` / `sky` / `blush`) | `#FDEBD8` · `#FDF3D0` · `#E1F2E4` · `#E2EFF8` · `#F3E7F2` | `#F7C6C2` · `#EAE6D3` · `#D9D7C2` · `#EFE2E4` · `#FBD8D5` | `#352721` · `#322B1E` · `#1F2D26` · `#1E2933` · `#312227` | Soft tinted transaction pill cards & category badges |

#### Meow Pink Core Palette Breakdown (5 Primary HEX — Blushing Peonies)
| Swatch | HEX | Name | Primary Usage |
| :--- | :--- | :--- | :--- |
| Blush Petal | `#fceeed` | Blush Petal | Screen canvas, splash background, selected pill text |
| Soft Peony | `#f7c6c2` | Soft Peony | Active bottom-tab pill, category tint (`peach`), active theme badge |
| Coral Peony | `#f7a49e` | Coral Peony | Active light-palette ring, focus ring, pink-peach chart & UI accents |
| Muted Sage Cream | `#d9d7c2` | Muted Sage Cream | Secondary surfaces, neutral chips, strong borders, `mint` category cards |
| Olive Stem | `#948d71` | Olive Stem | Inactive tab icons, botanical divider/shadow tint, secondary organic accents |

### Sprite Slicing & Dark-Mode Die-Cut Strategy
- The source 49-cat hand-drawn sprite sheet was sliced via **8-connected alpha component detection + proximity clustering** (keeping whiskers, `?` marks, and swirls attached to each parent head without clipping or neighbor bleed) into **26 unique semantic expressions** normalized to `256×256` transparent PNGs.
- Every expression ships in two variants registered centrally in [`src/constants/catAssets.ts`](src/constants/catAssets.ts):
  - `assets/cats/light/<name>.png` — clean transparent hand-drawn art for Light Mode.
  - `assets/cats/dark/<name>.png` — pre-baked **anti-aliased warm-cream (`#FFF6E9`) die-cut sticker outline** for Dark Mode, automatically selected by [`CatSticker`](src/components/CatSticker.tsx).

### Cat Expression → UX State Mapping

| Surface / State | Cat Expression | Behavior / Meaning |
| :--- | :--- | :--- |
| **Floating Bottom Nav** (`Dashboard` / `Riwayat` / `Catat` / `Grafik` / `Atur`) | `cat_calm_white`→`cat_wink_calico`, `cat_peeking_grey`→`cat_cheerful_calico`, `cat_wink_white`→`cat_sparkle_white`, `cat_thinking_orange`→`cat_starry_yellow`, `cat_sleepy_orange`→`cat_blush_yellow` | Expression swaps & soft pastel pill highlights on active tab |
| **Splash & Dashboard Wordmark** | `MeowBrandWordmark` (`MonGone` / `MoneyGone`) + `cat_wink_calico` | Hand-drawn cat-head `'M'`, ears, paw print, curled `'e'` tail, `MEOW EDITION` ribbon, 3-theme color adaptation + Dark Mode die-cut stroke |
| **Dashboard Monthly & Yearly Balance** | `BalanceMoodCat`: `cat_worried_flat` + animated teardrops (< 0) · `cat_cheerful_calico` + twinkling sparkles (> 0) · `cat_calm_white` (= 0) | Expressive crying cat with falling pastel teardrops when minus (red); beaming smiling cat with sparkles when plus |
| **Riwayat Calendar Background** | `cat_wink_calico` (bottom-right, `0.13` Light / `0.11` Dark opacity) | Clipped behind grid; opaque cell backing preserves date numerals, dots, & selected ring |
| **Catat `NOMINAL (IDR)` Peeking Cat** | `cat_peeking_grey` (Expense) · `cat_starry_yellow` (Income) | Non-blocking peeking mascot on top-right lip below `Pemasukan` |
| **Grafik `ARUS KAS` Peeking Cat** | `BalanceMoodCat`: crying teardrops (< 0) · smiling sparkles (> 0) · calm (= 0) | Reactive cashflow mood perched on top-right edge below `Per Tahun` |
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

## Google Account, Drive & Sheets API Setup

Because **MonGone Meow** is a **100% local-first, serverless** open-source app distributed as a sideloaded APK (not via Google Play), connecting a Google Account for **Google Drive Backup** and **Google Sheets Export** requires registering an Android OAuth 2.0 Client in your own **Google Cloud Console** project for package **`com.mongone.app`**.

> **Note:** All offline features (SQLite ledger, Manual/Voice/OCR input, Notification Auto-Capture, Analytics, and local `.xlsx` export) work immediately without Google setup. Complete the steps below only if you want **Google Drive Backup** and **Google Sheets Export**.

### Step 1: Create a Google Cloud Project
1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in with your Google Account.
2. Click the project selector in the top bar → **New Project**.
3. Enter a project name (e.g., `MonGone Personal`) and click **Create**, then select the newly created project.

### Step 2: Enable Google Drive API & Google Sheets API
1. In the left navigation menu, go to **APIs & Services → Library**.
2. Search for **`Google Drive API`**, open it, and click **Enable**.
3. Return to **Library**, search for **`Google Sheets API`**, open it, and click **Enable**.

### Step 3: Configure OAuth Consent Screen & Scopes
1. Go to **Google Auth Platform → Overview** (or **APIs & Services → OAuth consent screen**).
2. Click **Get Started** / **Create**, and fill in:
   - **App name**: `MonGone`
   - **User support email**: your Gmail address
   - **Audience / User Type**: **External**
   - **Developer contact information**: your Gmail address
3. Open **Data Access → Add or Remove Scopes**, then add these two minimal scopes:
   - `https://www.googleapis.com/auth/drive.file` *(access only files created by MonGone)*
   - `https://www.googleapis.com/auth/spreadsheets` *(create and write exported spreadsheets)*
4. Save the scopes.
5. Open **Audience → Test users → Add users**, and add the exact Gmail address(es) you will use to sign in on MonGone.
   > **Why this matters:** While your OAuth app stays in **Testing** mode (no Google verification review required for personal use), only accounts listed under **Test users** can sign in. Skipping this step causes `Error 403: access_denied`.

### Step 4: Get the Android SHA-1 Certificate Fingerprint
Google Sign-In validates both the Android **Package Name** (`com.mongone.app`) and the **SHA-1 signing certificate** of the APK installed on your device.

- **Option A — From a downloaded GitHub Release APK:**
  ```bash
  keytool -printcert -jarfile MoneyGone-Meow-v1.3.3-meow-android.apk | grep SHA1
  # Windows PowerShell:
  keytool -printcert -jarfile MoneyGone-Meow-v1.3.3-meow-android.apk | Select-String "SHA1"
  ```
- **Option B — From your local Android build (`debug.keystore`):**
  ```bash
  keytool -list -v -keystore android/app/debug.keystore -alias androiddebugkey -storepass android -keypass android
  ```
  *(Or run `cd android && ./gradlew signingReport` and copy the `SHA1` value under `Variant: release`.)*

### Step 5: Create the Android OAuth 2.0 Client ID (`com.mongone.app`)
1. Go to **Google Auth Platform → Clients** (or **APIs & Services → Credentials → Create Credentials → OAuth client ID**).
2. Set **Application type** to **Android**.
3. Fill in the required fields:
   - **Name**: `MonGone Android`
   - **Package name**: `com.mongone.app` *(exact match required; if building the side-by-side standalone variant `APP_VARIANT=meow-standalone`, register `com.mongone.app.meow` instead or in addition)*
   - **SHA-1 certificate fingerprint**: paste the `SHA1` fingerprint obtained in Step 4.
4. Click **Create**.
5. *(Optional)* If you build from source and want an OAuth ID token alongside access tokens, create a **Web application** OAuth Client ID and add it to `.env` before building:
   ```env
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
   ```

### Step 6: Connect Your Google Account in MonGone Meow
1. Wait **2–5 minutes** for Google Cloud Console changes to propagate.
2. Open **MonGone Meow** on your Android device → go to **Atur** (*Pengaturan*) → **Google Account & Backup Drive**.
3. Tap **Hubungkan Akun Google**, select the Gmail account added in Step 3, and approve the `Google Drive` and `Google Sheets` permissions.
4. Once connected, you can immediately use **Backup Manual ke Google Drive (.db + Nota)** and **Export → Google Sheets**.

#### Troubleshooting Common Google Sign-In Errors
| Error | Cause | Fix |
| :--- | :--- | :--- |
| **`DEVELOPER_ERROR (10)`** | Package name or SHA-1 fingerprint in Google Cloud Console does not match the installed APK. | Re-check Step 4 & Step 5: ensure package is `com.mongone.app` (or `com.mongone.app.meow` for standalone) and the exact SHA-1 of the installed APK is registered. |
| **`Error 403: access_denied`** | Signing in with a Gmail account not listed under OAuth Test Users. | Add your Gmail under **Google Auth Platform → Audience → Test users** (Step 3). |
| **`403 API has not been used / disabled`** | Drive API or Sheets API is not enabled on the active project. | Enable both **Google Drive API** and **Google Sheets API** in Step 2. |
| **`401 Unauthorized` / Session Expired** | Cached OAuth token expired or was revoked. | Tap **Reconnect Google** in Settings — local SQLite data and selected filters are preserved. |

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

## QA & Device Verification Checklist
- [ ] Switch `Terang` (`Meow Warm` & `Meow Pink`) / `Gelap` (`Meow Cocoa`) / `Sistem` in **Pengaturan** and verify 2-tier swatch cards, dynamic badge, cat wordmark adaptation, and die-cut cat outlines on `#1B1615`.
- [ ] Verify **Riwayat Calendar** bottom-right cat watermark keeps all dates (`1–31`), transaction dot cells, and selected date crisp across all 3 themes.
- [ ] Verify peeking cats on **Catat `NOMINAL (IDR)`** and **Grafik `ARUS KAS`** do not overlap buttons, clip ears, or block taps on `360dp` screens.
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

---

## Contributors

| Contributor | Role | Links |
| :--- | :--- | :--- |
| **Lancea** (`@blazertooth-99`) | Creator, Lead Developer & Maintainer | [GitHub](https://github.com/blazertooth-99) |
| **Google Gemini (Antigravity)** | AI Pair Programmer — Debugging, Architecture, Docs & Release Engineering | [Google DeepMind](https://deepmind.google/technologies/gemini/) |

---

<div align="center">
  <sub>Built with React Native, Expo, Kotlin, SQLite, and a little help from Gemini — designed for speed, privacy, and zero friction.</sub>
</div>
