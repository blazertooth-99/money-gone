import { ExpoSpeechRecognitionModule } from "expo-speech-recognition";

export interface VoicePermissionResult {
  granted: boolean;
  canAskAgain: boolean;
  error: string | null;
}

export function isVoiceRecognitionAvailable(): boolean {
  try {
    return ExpoSpeechRecognitionModule.isRecognitionAvailable();
  } catch {
    return false;
  }
}

export async function requestVoicePermission(): Promise<VoicePermissionResult> {
  try {
    const status = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    return {
      granted: Boolean(status.granted),
      canAskAgain: Boolean(status.canAskAgain),
      error: status.granted ? null : "Izin mikrofon ditolak.",
    };
  } catch (err) {
    return {
      granted: false,
      canAskAgain: false,
      error:
        err instanceof Error
          ? err.message
          : "Gagal meminta izin mikrofon.",
    };
  }
}

export function startIndonesianVoiceRecognition(): {
  started: boolean;
  error: string | null;
} {
  try {
    ExpoSpeechRecognitionModule.start({
      lang: "id-ID",
      interimResults: true,
      maxAlternatives: 1,
      continuous: false,
      requiresOnDeviceRecognition: false,
    });
    return { started: true, error: null };
  } catch (err) {
    return {
      started: false,
      error:
        err instanceof Error
          ? err.message
          : "Gagal memulai pengenalan suara.",
    };
  }
}

export function stopVoiceRecognition(): void {
  try {
    ExpoSpeechRecognitionModule.stop();
  } catch {
    // Ignore if already stopped
  }
}

export function abortVoiceRecognition(): void {
  try {
    ExpoSpeechRecognitionModule.abort();
  } catch {
    // Ignore if already aborted
  }
}
