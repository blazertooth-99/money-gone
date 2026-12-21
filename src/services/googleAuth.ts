import {
  GoogleSignin,
  isSuccessResponse,
  type User,
} from "@react-native-google-signin/google-signin";

export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/spreadsheets",
] as const;

export class GoogleAuthExpiredError extends Error {
  readonly code = "AUTH_EXPIRED" as const;

  constructor(
    message = "Sesi Google berakhir. Silakan hubungkan ulang akun Google Anda."
  ) {
    super(message);
    this.name = "GoogleAuthExpiredError";
  }
}

let configured = false;

export function configureGoogleSignIn(): void {
  if (configured) return;
  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
  GoogleSignin.configure({
    scopes: [...GOOGLE_SCOPES],
    webClientId: webClientId || undefined,
    offlineAccess: false,
  });
  configured = true;
}

export function getCurrentGoogleUser(): User | null {
  try {
    configureGoogleSignIn();
    return GoogleSignin.getCurrentUser();
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<User> {
  configureGoogleSignIn();
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  try {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) {
      throw new Error("Login Google dibatalkan.");
    }
    return response.data;
  } catch (err) {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code ?? "")
        : "";
    if (code === "10" || code === "DEVELOPER_ERROR") {
      throw new Error(
        "DEVELOPER_ERROR (10): OAuth Client Android untuk com.mongone.app + SHA-1 debug belum terdaftar di Google Cloud Console."
      );
    }
    throw err;
  }
}

export async function signOutGoogle(): Promise<void> {
  try {
    configureGoogleSignIn();
    await GoogleSignin.signOut();
  } catch {
    // Ignore sign-out errors if already signed out
  }
}

export async function getValidAccessToken(
  forceRefresh = false
): Promise<string> {
  configureGoogleSignIn();

  try {
    if (forceRefresh) {
      try {
        const prev = await GoogleSignin.getTokens();
        if (prev.accessToken) {
          await GoogleSignin.clearCachedAccessToken(prev.accessToken);
        }
      } catch {
        // Proceed to silent refresh even if no cached token exists
      }
      const silent = await GoogleSignin.signInSilently();
      if (silent.type !== "success") {
        throw new GoogleAuthExpiredError();
      }
    }

    const tokens = await GoogleSignin.getTokens();
    if (tokens.accessToken) {
      return tokens.accessToken;
    }

    const silent = await GoogleSignin.signInSilently();
    if (silent.type !== "success") {
      throw new GoogleAuthExpiredError();
    }
    const refreshed = await GoogleSignin.getTokens();
    if (!refreshed.accessToken) {
      throw new GoogleAuthExpiredError();
    }
    return refreshed.accessToken;
  } catch (err) {
    if (err instanceof GoogleAuthExpiredError) throw err;
    throw new GoogleAuthExpiredError();
  }
}

export async function googleAuthorizedFetch(
  url: string,
  init: RequestInit = {}
): Promise<Response> {
  const token = await getValidAccessToken(false);
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(url, { ...init, headers });
  if (response.status !== 401) {
    return response;
  }

  // Silent refresh once on 401 Unauthorized; abort gracefully on failure without touching SQLite
  const refreshedToken = await getValidAccessToken(true);
  const retryHeaders = new Headers(init.headers);
  retryHeaders.set("Authorization", `Bearer ${refreshedToken}`);

  const retryResponse = await fetch(url, { ...init, headers: retryHeaders });
  if (retryResponse.status === 401) {
    throw new GoogleAuthExpiredError();
  }
  return retryResponse;
}
