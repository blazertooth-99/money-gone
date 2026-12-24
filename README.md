<div align="center">

<img src="assets/mongone-lettering.png" alt="MonGone" width="240" />

# MoneyGone (MonGone)

**Local-first Android personal finance tracker — zero backend, zero subscription, full data ownership.**

[![Latest Release](https://img.shields.io/github/v/release/blazertooth-99/money-gone?style=flat-square&color=2A7F62&label=Release)](https://github.com/blazertooth-99/money-gone/releases/latest)
[![Retro APK](https://img.shields.io/badge/Retro%20APK-v1.3.0-182230?style=flat-square&logo=android&logoColor=3DDC84)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0/MoneyGone-v1.3.0-android.apk)
[![Meow APK](https://img.shields.io/badge/Meow%20APK-v1.3.3--meow-B84D42?style=flat-square&logo=android&logoColor=FFF8EE)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk)
[![Meow Branch](https://img.shields.io/badge/Theme%20v2-theme%2Fmeow--cat--v2-F0C48B?style=flat-square&labelColor=3E3233)](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2)
[![Platform](https://img.shields.io/badge/Platform-Android%207.0%2B-3DDC84?style=flat-square&logo=android&logoColor=white)](https://github.com/blazertooth-99/money-gone/releases/latest)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](tsconfig.json)
[![Expo](https://img.shields.io/badge/Expo-SDK%2053-000020?style=flat-square&logo=expo&logoColor=white)](package.json)

[Download Retro APK (v1.3.0)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0/MoneyGone-v1.3.0-android.apk) · [Download Meow APK (v1.3.3-meow)](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk) · [Google Auth & API Setup](#google-account-drive--sheets-api-setup) · [Explore Meow Theme Branch](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2) · [All Releases](https://github.com/blazertooth-99/money-gone/releases)

</div>

---

## Overview

**MoneyGone** (branded in-app as **MonGone → MoneyGone**) is an offline-first Android expense and income tracker built for Indonesian personal finance workflows. All transaction records, receipt archives, and parsing pipelines run **entirely on-device** with SQLite—no paid backend, no telemetry, and no mandatory cloud lock-in.

> **Binary & Source Separation Policy**
> Compiled `.apk` artifacts are **never committed to the Git source tree**. Pre-built Android installers are published exclusively under **[GitHub Releases](https://github.com/blazertooth-99/money-gone/releases)**, keeping the repository clean and lightweight.

---

## Download & Install (Android)

| Edition | Version / Tag | Branch | Target | Direct Download |
| :--- | :--- | :--- | :--- | :--- |
| **MoneyGone Retro (Theme v1)** | [`v1.3.0`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.0) | [`main`](https://github.com/blazertooth-99/money-gone/tree/main) | Android 7.0+ (API 24+) | [**Download `MoneyGone-v1.3.0-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.0/MoneyGone-v1.3.0-android.apk) |
| **MonGone Meow (Theme v2 · Latest)** | [`v1.3.3-meow`](https://github.com/blazertooth-99/money-gone/releases/tag/v1.3.3-meow) | [`theme/meow-cat-v2`](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2) | Android 7.0+ (API 24+) | [**Download `MoneyGone-Meow-v1.3.3-meow-android.apk`**](https://github.com/blazertooth-99/money-gone/releases/download/v1.3.3-meow/MoneyGone-Meow-v1.3.3-meow-android.apk) |
| **Release Notes & History** | All | — | — | [View GitHub Releases](https://github.com/blazertooth-99/money-gone/releases) |

### Sideload Installation Steps
1. Download your preferred edition APK (`MoneyGone-v1.3.0-android.apk` for Retro or `MoneyGone-Meow-v1.3.3-meow-android.apk` for Meow Edition) on your Android device — or install via ADB (`adb install -r <file>.apk`).
2. If installing directly on-device, allow **Install unknown apps** for your browser/file manager when prompted.
3. *(Optional)* To enable automatic bank/e-wallet draft capture, open **Settings → Notification Access** (`Pengaturan → Akses Notifikasi`) in-app and grant Notification Listener permission.

---

## Theme Editions: Retro (`main`) vs. Meow Edition (`theme/meow-cat-v2`)

MoneyGone maintains **two visual editions** with **100% feature and SQLite database parity**:

- **Retro Edition ([`main`](https://github.com/blazertooth-99/money-gone/tree/main))** — Minimalist *Retro Warm Paper* (Light) and *Retro Dark Navy* (Dark) aesthetic.
- **Meow Edition — Theme v2 ([`theme/meow-cat-v2`](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2))** — Cozy hand-drawn cat ledger featuring:
  - **Three curated palettes**: *Meow Warm* (warm cream & pastel), *Meow Pink* (botanical petal-pink & sage), and *Meow Cocoa* (espresso dark mode with warm-cream die-cut cat stickers), controlled via a 2-tier theme picker in Settings.
  - **Custom hand-drawn cat branding**: Redesigned `MonGone` / `MoneyGone` cat wordmark, reactive crying/smiling balance cats, floating pill navigation, pastel vertical timeline, and peeking cat accents across screens.
  - **Seamless upgrade**: Uses the same `com.mongone.app` package ID by default (preserving local SQLite data and Google OAuth), with an opt-in `APP_VARIANT=meow-standalone` build for side-by-side installation.

> **Explore Theme v2 Source, Preview Gallery & Build Guide:**
> Visit the [**`theme/meow-cat-v2` branch**](https://github.com/blazertooth-99/money-gone/tree/theme/meow-cat-v2) or switch locally with `git checkout theme/meow-cat-v2`.

---

## Core Capabilities

### 1. Four Frictionless Input Pipelines
- **Manual Entry**: Fast income/expense form with integer-only Rupiah input, admin fee tracking, and auto-categorization.
- **Indonesian Voice Input**: On-device Speech-to-Text (`expo-speech-recognition`) parsed into structured amount, merchant, admin fee, and category.
- **Offline Receipt OCR & Android Share Sheet**: High-resolution upright OCR with automatic vertical tiling for long thermal receipts (decoupled from 1280px archive compression), bottom-up total prioritization with candidate selection, or direct transfer proof sharing via Android Share Sheet (`expo-share-intent`).
- **Auto-Capture Notification Listener**: Native Kotlin `NotificationListenerService` captures transaction notifications into a **Drafts** inbox, with live OS permission verification for both `Notification Access` and `Battery (No Restrictions)`.
  - **Strict 5-App Whitelist**: `m-BCA / myBCA`, `OCTO Mobile`, `GoPay / Gojek`, `Shopee / ShopeePay`, and `DANA`.
  - **Smart Deduplication**: SHA-256 content hashing (60-second window) + bounded 100-item FIFO queue.

### 2. Dual History View & Retro Adaptive Theme
- **List & Calendar/Detail Views**: Switch seamlessly between grouped chronological transaction lists (powered by `@shopify/flash-list`) and calendar/period breakdowns with search, type/category filters, sorting, **in-place Edit Transaction**, and **Single / Multi-Select Batch Delete** (atomic SQLite transaction + orphan receipt cleanup).
- **Retro Light & Dark Themes**: Built with **Uniwind (Tailwind v4)** and **PanelUI Native**, featuring *Retro Warm Paper* (Light) and *Retro Dark Navy* (Dark) palettes plus system theme sync.
- **60fps Animated Splash**: Smooth UI-thread morphing (`MonGone` → `MoneyGone`) via React Native Reanimated that automatically skips on Share Intent cold starts.

### 3. Local-First Backup & Reporting
- **Structured Receipt Archive**: Receipts are compressed on-device (`max width 1280px`, JPEG quality `0.8`) and stored cleanly under `YYYY-MM/NOTA_YYYYMMDD_HHmmss.jpg`, with built-in storage purge utilities.
- **Spreadsheet Export**: Export monthly or yearly ledgers to local `.xlsx` files (SheetJS) or multi-tab **Google Sheets** (API v4).
- **Google Drive Backup**: Optional manual/foreground backup via Google OAuth 2.0 using minimal scopes (`drive.file` & `spreadsheets`).

---

## Google Account, Drive & Sheets API Setup

Because MoneyGone is a **100% local-first, serverless** open-source app distributed as a sideloaded APK (not via Google Play), Google Sign-In, Google Drive Backup, and Google Sheets Export require registering an Android OAuth 2.0 Client in your own **Google Cloud Console** project for package **`com.mongone.app`**.

> **Note:** Offline features (SQLite ledger, Manual/Voice/OCR input, Notification Auto-Capture, Analytics, and local `.xlsx` export) work immediately without Google setup. Complete the steps below only if you want **Google Drive Backup** and **Google Sheets Export**.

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
2. Click **Get Started** / **Create**, set:
   - **App name**: `MonGone`
   - **User support email**: your Gmail address
   - **Audience / User Type**: **External**
   - **Developer contact information**: your Gmail address
3. Open **Data Access → Add or Remove Scopes**, then add these two minimal scopes:
   - `https://www.googleapis.com/auth/drive.file` *(access only files created by MonGone)*
   - `https://www.googleapis.com/auth/spreadsheets` *(create and write exported spreadsheets)*
4. Save the scopes.
5. Open **Audience → Test users → Add users**, and add the exact Gmail address(es) you will use to sign in on MonGone.
   > **Why this matters:** While your OAuth app stays in **Testing** mode (no Google verification review required for personal use), only accounts listed under **Test users** are allowed to sign in. Skipping this step causes `Error 403: access_denied`.

### Step 4: Get the Android SHA-1 Certificate Fingerprint
Google Sign-In validates both the Android **Package Name** (`com.mongone.app`) and the **SHA-1 signing certificate** of the APK installed on your device.

- **Option A — From a downloaded GitHub Release APK:**
  ```bash
  keytool -printcert -jarfile MoneyGone-v1.3.0-android.apk | grep SHA1
  # Windows PowerShell:
  keytool -printcert -jarfile MoneyGone-v1.3.0-android.apk | Select-String "SHA1"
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
   - **Package name**: `com.mongone.app` *(exact match required; if building the side-by-side Meow standalone variant `APP_VARIANT=meow-standalone`, create a second Android client with `com.mongone.app.meow`)*
   - **SHA-1 certificate fingerprint**: paste the `SHA1` fingerprint obtained in Step 4.
4. Click **Create**.
5. *(Optional)* If you build from source and want an OAuth ID token alongside access tokens, create a **Web application** OAuth Client ID and add it to `.env` before building:
   ```env
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-web-client-id.apps.googleusercontent.com
   ```

### Step 6: Connect Your Google Account in MonGone
1. Wait **2–5 minutes** for Google Cloud Console changes to propagate.
2. Open **MonGone** on your Android device → go to **Pengaturan** (*Settings*) → **Google Account & Backup Drive**.
3. Tap **Hubungkan Akun Google**, choose the Gmail account added in Step 3, and approve the `Google Drive` and `Google Sheets` permissions.
4. Once connected, you can immediately use **Backup Manual ke Google Drive (.db + Nota)** and **Export → Google Sheets**.

#### Troubleshooting Common Google Sign-In Errors
| Error | Cause | Fix |
| :--- | :--- | :--- |
| **`DEVELOPER_ERROR (10)`** | Package name or SHA-1 fingerprint in Google Cloud Console does not match the installed APK. | Re-check Step 4 & Step 5: ensure package is `com.mongone.app` and the exact SHA-1 of the installed APK is registered. |
| **`Error 403: access_denied`** | Signing in with a Gmail account not listed under OAuth Test Users. | Add your Gmail under **Google Auth Platform → Audience → Test users** (Step 3). |
| **`403 API has not been used / disabled`** | Drive API or Sheets API is not enabled on the active project. | Enable both **Google Drive API** and **Google Sheets API** in Step 2. |
| **`401 Unauthorized` / Session Expired** | Cached OAuth token expired or was revoked. | Tap **Reconnect Google** in Settings — local SQLite data and selected filters are preserved. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Inputs["Input Channels (On-Device)"]
        M[Manual Form]
        V[Voice STT]
        O[Camera / Share OCR]
        N[Kotlin NotificationListener]
    end

    subgraph Engine["Parsing & Storage Core"]
        P[Regex Parsers & Auto-Categorizer]
        Q[SharedPrefs FIFO Queue<br/>SHA-256 Dedup]
        DB[(Expo SQLite + Drizzle ORM<br/>INTEGER Rupiah / ISO Dates)]
        FS[Compressed Receipt Archive<br/>YYYY-MM/NOTA_*.jpg]
    end

    subgraph Outputs["UI & Reporting"]
        UI[Expo Router Tabs<br/>Dashboard · Riwayat · Catat · Draf · Pengaturan]
        EX[XLSX / Google Sheets v4 / Drive Backup]
    end

    M --> DB
    V --> P --> DB
    O --> P --> DB
    O --> FS
    N --> Q -->|AppState active batch tx| P --> DB
    DB --> UI
    DB --> EX
```

### Engineering Guardrails
- **Battery Drain Guard**: Non-whitelisted packages are dropped on the first line of `NotificationListenerService`. Zero background API calls or background Drive sync workers.
- **Storage Guard**: Mandatory image downscaling (`<= 1280px`) before OCR/archiving, immediate temporary cache cleanup, and bounded native queue (max 100 entries).
- **Data Integrity Guard**: All monetary values (`amount`, `admin_fee`) are stored as `INTEGER` (whole Rupiah, zero floating-point drift), dates as ISO `YYYY-MM-DD HH:mm:ss`, and deduplicated via unique `raw_hash`.
- **Permission Resilience**: Revoking Camera, Microphone, Notification Access, or OAuth tokens never crashes the app—every capability degrades gracefully with in-app recovery prompts.

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | React Native `0.79` · Expo SDK `53` · Expo Router `5` · TypeScript `5.8` | Native prebuild / dev-client mobile app |
| **UI & Styling** | Uniwind (`Tailwind v4`) · PanelUI Native · Lucide Icons · Reanimated `4` | Adaptive Light/Dark UI & 60fps UI-thread motion |
| **Database** | `expo-sqlite` · Drizzle ORM | Local-first relational persistence & batch transactions |
| **Native Android** | Custom Expo Module (Kotlin) · Expo Config Plugin | `NotificationListenerService` + FIFO `SharedPreferences` bridge |
| **OCR & Voice** | `@react-native-ml-kit/text-recognition` · `expo-speech-recognition` | Offline receipt OCR & Indonesian voice input |
| **Share & Media** | `expo-share-intent` · `expo-image-manipulator` · `expo-image` | Share sheet ingestion, compression & fast thumbnails |
| **Export & Cloud** | SheetJS (`xlsx`) · `@react-native-google-signin/google-signin` | Local `.xlsx`, Google Sheets v4 & Drive backup |
| **Testing** | Jest · `ts-jest` | Unit tests for parsers, categorizer & utilities |

---

## Project Structure

```text
money-gone/
├── assets/                   # Brand icons, adaptive icons, lettering & splash assets
├── modules/
│   └── notification-listener/ # Native Kotlin Expo Module (NotificationListenerService)
├── plugins/
│   └── withNotificationListener.js # Expo config plugin for AndroidManifest wiring
├── src/
│   ├── app/                  # Expo Router screens ((tabs) & quick-confirm modal)
│   ├── components/           # Shared UI (TransactionCard, TransactionForm, AnimatedSplashOverlay)
│   ├── constants/            # Retro Light/Dark palettes & brand tokens
│   ├── db/                   # Drizzle schema, SQLite client & repository helpers
│   ├── parsers/              # Voice, OCR receipt, marketplace & notification regex parsers
│   ├── services/             # OCR, voice, notification ingest, receipt storage, Google Auth/Export
│   ├── theme/                # ThemeProvider (Uniwind + persisted preference)
│   └── utils/                # Formatting, date helpers & internal transfer detection
├── app.json                  # Expo app & native plugin configuration
├── metro.config.js           # Metro + Uniwind bundler configuration
└── package.json              # Scripts & dependencies
```

---

## Local Development & Build from Source

### Prerequisites
- **Node.js** 18+ & npm
- **JDK 17** and **Android SDK** (API 35, Build Tools 35.0.0, NDK 27.1.12297006)
- Android device with **USB Debugging** enabled (or Android Emulator)

### Setup & Verification
```bash
# 1. Clone repository
git clone https://github.com/blazertooth-99/money-gone.git
cd money-gone

# 2. Install dependencies
npm install --legacy-peer-deps

# 3. Typecheck & unit tests
npm run typecheck
npm test
```

### Build & Install Android Release APK
```bash
# 1. Generate native Android project (icons, manifest & Kotlin module)
npx expo prebuild --platform android --clean --no-install

# 2. Compile standalone release APK
cd android
./gradlew assembleRelease      # macOS/Linux
.\gradlew.bat assembleRelease  # Windows PowerShell

# 3. Install to connected Android device via USB Debugging
adb install -r app/build/outputs/apk/release/app-release.apk
```

---

## Release & Versioning

MoneyGone follows **Semantic Versioning (`vMAJOR.MINOR.PATCH`)**:
- Source code is tracked on `main` (without `android/` build outputs or `.apk` binaries).
- Each version tag (`v1.0.0`, `v1.1.0`, `v1.2.0`, ...) corresponds to a **[GitHub Release](https://github.com/blazertooth-99/money-gone/releases)** containing the signed standalone `.apk` asset and changelog.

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
