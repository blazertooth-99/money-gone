import { memo } from "react";
import { Alert, Linking, Modal, Pressable, Text, View } from "react-native";
import Constants from "expo-constants";
import Animated, { ZoomIn } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { X } from "lucide-react-native";
import { AnimatedPressable } from "panelui-native";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";

const GITHUB_PROFILE_URL = "https://github.com/blazertooth-99";

interface AboutDialogProps {
  visible: boolean;
  onClose: () => void;
}

/** Crisp GitHub Mark vector icon (theme-aware) */
function GitHubMark({ size = 22, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        fill={color}
      />
    </Svg>
  );
}

/**
 * Centered About pop-up dialog with an overlapping top-center circular cat avatar,
 * soft circular Close (×) button at top-right, dynamic app version, developer credit,
 * and direct GitHub profile link.
 */
export const AboutDialog = memo(function AboutDialog({
  visible,
  onClose,
}: AboutDialogProps) {
  const { colors, isDark, resolvedTheme } = useAppTheme();
  const appVersion = Constants.expoConfig?.version ?? "1.3.2";

  const avatarBg = isDark
    ? colors.surfaceSecondary
    : resolvedTheme === "pink"
      ? "#F7C6C2"
      : colors.tints.blush;

  const handleOpenGitHub = () => {
    Linking.openURL(GITHUB_PROFILE_URL).catch(() => {
      Alert.alert(
        "Tidak Dapat Membuka Tautan",
        `Buka secara manual di browser: ${GITHUB_PROFILE_URL}`
      );
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-black/55 px-6"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ width: "100%", maxWidth: 336 }}
        >
          <Animated.View
            entering={ZoomIn.duration(160)}
            style={{ paddingTop: 42 }}
          >
            {/* Overlapping Top-Center Circular Cat Avatar (unclipped) */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                alignItems: "center",
                zIndex: 10,
              }}
            >
              <View
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 42,
                  backgroundColor: colors.card,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 4,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <View
                  style={{
                    width: 74,
                    height: 74,
                    borderRadius: 37,
                    backgroundColor: avatarBg,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CatSticker
                    name="cat_about_love"
                    size={56}
                    accessibilityLabel="MoneyGone Meow"
                  />
                </View>
              </View>
            </View>

            {/* Main Pop-up Card */}
            <View
              className="rounded-[28px] border border-border bg-card px-6 pb-6 pt-14"
              style={{ position: "relative" }}
            >
              {/* Soft Circular Close (×) Button — Top Right, 48dp+ effective hit target */}
              <View
                style={{
                  position: "absolute",
                  top: 12,
                  right: 12,
                  zIndex: 12,
                }}
              >
                <AnimatedPressable
                  pressScale={0.9}
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup dialog About"
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <X size={16} color={colors.muted} strokeWidth={2.4} />
                </AnimatedPressable>
              </View>

              {/* Centered App Info */}
              <Text className="text-center text-lg font-extrabold tracking-tight text-foreground">
                MoneyGone Meow
              </Text>

              <View className="mt-2 items-center">
                <View
                  className="rounded-full border px-3 py-0.5"
                  style={{
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  }}
                >
                  <Text
                    className="text-xs font-bold text-muted-foreground"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    v {appVersion}
                  </Text>
                </View>
              </View>

              <Text className="mt-3.5 text-center text-xs font-medium leading-5 text-muted-foreground">
                Developed by{" "}
                <Text className="font-bold text-foreground">Lancea</Text>{" "}
                (blazertooth-99)
              </Text>

              {/* Subtle Divider */}
              <View
                className="mx-8 my-4 h-px"
                style={{ backgroundColor: colors.border }}
              />

              {/* GitHub Profile Icon Button */}
              <View className="items-center">
                <AnimatedPressable
                  pressScale={0.93}
                  onPress={handleOpenGitHub}
                  accessibilityRole="link"
                  accessibilityLabel="Buka profil GitHub blazertooth-99"
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 16,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <GitHubMark size={23} color={colors.text} />
                </AnimatedPressable>
                <Text className="mt-1.5 text-[11px] font-semibold text-muted-foreground">
                  github.com/blazertooth-99
                </Text>
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
});
