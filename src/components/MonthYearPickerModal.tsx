import { useEffect, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";
import { ChevronLeft, ChevronRight, X } from "lucide-react-native";
import { AnimatedPressable } from "panelui-native";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";
import { MONTH_SHORT_ID, getCurrentYearMonth } from "@/utils/format";

interface MonthYearPickerModalProps {
  visible: boolean;
  yearMonth: string;
  mode?: "month-year" | "year-only";
  onClose: () => void;
  onSelect: (nextYearMonth: string) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function MonthYearPickerModal({
  visible,
  yearMonth,
  mode = "month-year",
  onClose,
  onSelect,
}: MonthYearPickerModalProps) {
  const { colors } = useAppTheme();
  const currentYm = getCurrentYearMonth();
  const currentYear = new Date().getFullYear();

  const initialYear =
    Number.parseInt(yearMonth.slice(0, 4), 10) || currentYear;
  const initialMonth = Number.parseInt(yearMonth.slice(5, 7), 10) || 1;

  const [draftYear, setDraftYear] = useState(initialYear);

  useEffect(() => {
    if (!visible) return;
    setDraftYear(Number.parseInt(yearMonth.slice(0, 4), 10) || currentYear);
  }, [visible, yearMonth, currentYear]);

  // Quick year pills centered around draftYear (6 years visible, easily stepped)
  const yearRangeStart = Math.min(draftYear - 4, currentYear - 4);
  const quickYears = Array.from({ length: 6 }, (_, i) => yearRangeStart + i);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-black/60 px-5"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ width: "100%", maxWidth: 360 }}
        >
          <Animated.View
            entering={ZoomIn.duration(160)}
            style={{ paddingTop: 26 }}
          >
            {/* Peeking cat perched cleanly above top-right corner */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                right: 24,
                zIndex: 10,
              }}
            >
              <CatSticker name="cat_question_grey" size={46} />
            </View>

            <View className="rounded-3xl border border-border bg-card p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-extrabold tracking-tight text-foreground">
                {mode === "year-only" ? "Pilih Tahun" : "Pilih Bulan & Tahun"}
              </Text>
              <AnimatedPressable
                pressScale={0.9}
                onPress={onClose}
                className="h-8 w-8 items-center justify-center rounded-full border border-border bg-surface"
                accessibilityLabel="Tutup pemilih periode"
              >
                <X size={15} color={colors.muted} />
              </AnimatedPressable>
            </View>

            {/* Year Stepper */}
            <View className="mt-3.5 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-2 py-1.5">
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => setDraftYear((y) => Math.max(2000, y - 1))}
                className="p-2"
                accessibilityLabel="Tahun sebelumnya"
              >
                <ChevronLeft size={16} color={colors.muted} />
              </AnimatedPressable>
              <Text
                className="text-base font-extrabold text-foreground"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {draftYear}
              </Text>
              <AnimatedPressable
                pressScale={0.9}
                onPress={() => setDraftYear((y) => Math.min(2099, y + 1))}
                className="p-2"
                accessibilityLabel="Tahun berikutnya"
              >
                <ChevronRight size={16} color={colors.muted} />
              </AnimatedPressable>
            </View>

            {/* Quick Year Chips */}
            <View className="mt-2.5 flex-row flex-wrap gap-1.5">
              {quickYears.map((yr) => {
                const active = yr === draftYear;
                return (
                  <AnimatedPressable
                    key={yr}
                    pressScale={0.94}
                    onPress={() => {
                      if (mode === "year-only") {
                        onSelect(`${yr}-${pad2(initialMonth)}`);
                        onClose();
                      } else {
                        setDraftYear(yr);
                      }
                    }}
                    className="rounded-xl border px-3 py-1.5"
                    style={{
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{
                        color: active ? colors.primaryText : colors.text,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {yr}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>

            {/* 12-Month Grid (only in month-year mode) */}
            {mode === "month-year" ? (
              <View className="mt-3.5 flex-row flex-wrap">
                {MONTH_SHORT_ID.map((mLabel, idx) => {
                  const monthNum = idx + 1;
                  const targetYm = `${draftYear}-${pad2(monthNum)}`;
                  const isSelected = targetYm === yearMonth;
                  const isCurrent = targetYm === currentYm;

                  return (
                    <View
                      key={targetYm}
                      style={{ width: "25%" }}
                      className="p-1"
                    >
                      <AnimatedPressable
                        pressScale={0.94}
                        onPress={() => {
                          onSelect(targetYm);
                          onClose();
                        }}
                        className="items-center justify-center rounded-xl border py-2.5"
                        style={{
                          backgroundColor: isSelected
                            ? colors.primary
                            : colors.surface,
                          borderColor: isSelected
                            ? colors.primary
                            : isCurrent
                              ? colors.accent
                              : colors.border,
                        }}
                      >
                        <Text
                          className="text-xs font-bold"
                          style={{
                            color: isSelected
                              ? colors.primaryText
                              : isCurrent
                                ? colors.accent
                                : colors.text,
                          }}
                        >
                          {mLabel}
                        </Text>
                      </AnimatedPressable>
                    </View>
                  );
                })}
              </View>
            ) : null}

            {/* Quick Shortcut */}
            <View className="mt-3 flex-row items-center justify-between pt-1">
              <AnimatedPressable
                pressScale={0.95}
                onPress={() => {
                  onSelect(currentYm);
                  onClose();
                }}
                className="rounded-xl border border-border bg-surface px-3 py-2"
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.accent }}
                >
                  {mode === "year-only"
                    ? `Tahun Ini (${currentYear})`
                    : "Kembali ke Bulan Ini"}
                </Text>
              </AnimatedPressable>

              {mode === "year-only" ? (
                <AnimatedPressable
                  pressScale={0.95}
                  onPress={() => {
                    onSelect(`${draftYear}-${pad2(initialMonth)}`);
                    onClose();
                  }}
                  className="rounded-xl px-4 py-2"
                  style={{ backgroundColor: colors.accent }}
                >
                  <Text
                    className="text-xs font-bold"
                    style={{ color: colors.accentText }}
                  >
                    Terapkan {draftYear}
                  </Text>
                </AnimatedPressable>
              ) : null}
            </View>
            </View>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
