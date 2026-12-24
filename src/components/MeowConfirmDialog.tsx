import { Modal, Pressable, Text, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { Button } from "panelui-native";
import type { CatExpression } from "@/constants/catAssets";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";

interface MeowConfirmDialogProps {
  visible: boolean;
  cat: CatExpression;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Cozy confirmation modal with a peeking cat mascot perched on the top edge.
 * Used for single delete (shocked/sad cat) and batch delete (dramatic X-X cat).
 */
export function MeowConfirmDialog({
  visible,
  cat,
  title,
  message,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  destructive = true,
  onCancel,
  onConfirm,
}: MeowConfirmDialogProps) {
  const { colors } = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <Pressable
        onPress={onCancel}
        className="flex-1 items-center justify-center bg-black/55 px-6"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ width: "100%", maxWidth: 348 }}
        >
          <Animated.View
            entering={ZoomIn.duration(160)}
            style={{ paddingTop: 34 }}
          >
            {/* Peeking Cat Mascot perched cleanly on top edge */}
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
              <CatSticker
                name={cat}
                size={68}
                animate="bob"
                accessibilityLabel={title}
              />
            </View>

            <View
              className="rounded-3xl border border-border bg-card px-5 pb-5 pt-10"
              style={{
                borderColor: destructive ? colors.expense : colors.border,
              }}
            >
              <Text className="text-center text-base font-extrabold tracking-tight text-foreground">
                {title}
              </Text>
              <Text className="mt-2 text-center text-xs leading-5 text-muted-foreground">
                {message}
              </Text>

              <View className="mt-5 flex-row gap-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  onPress={onCancel}
                  className="flex-1 rounded-2xl border-border bg-surface shadow-none"
                >
                  <Text className="text-xs font-bold text-muted-foreground">
                    {cancelLabel}
                  </Text>
                </Button>
                <Button
                  size="sm"
                  onPress={onConfirm}
                  className="flex-1 rounded-2xl border-0 shadow-none"
                  style={{
                    backgroundColor: destructive
                      ? colors.expense
                      : colors.accent,
                  }}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{ color: colors.accentText }}
                  >
                    {confirmLabel}
                  </Text>
                </Button>
              </View>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
