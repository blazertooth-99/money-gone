import { useEffect, useMemo, useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
} from "lucide-react-native";
import { AnimatedPressable, Button } from "panelui-native";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";
import { DAY_SHORT_ID, MONTH_NAMES_ID, MONTH_SHORT_ID } from "@/utils/format";

interface SimpleDatePickerModalProps {
  visible: boolean;
  value: string;
  onClose: () => void;
  onConfirm: (isoDateTime: string) => void;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function parseIsoParts(raw: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const now = new Date();
  const m =
    /^(\d{4})-(\d{2})-(\d{2})(?:[\sT](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(
      raw.trim()
    );
  if (!m) {
    return {
      year: now.getFullYear(),
      month: now.getMonth() + 1,
      day: now.getDate(),
      hour: now.getHours(),
      minute: now.getMinutes(),
      second: 0,
    };
  }
  const year = Math.min(2099, Math.max(2000, Number.parseInt(m[1] ?? "", 10) || now.getFullYear()));
  const month = Math.min(12, Math.max(1, Number.parseInt(m[2] ?? "", 10) || 1));
  const maxDay = new Date(year, month, 0).getDate();
  const day = Math.min(maxDay, Math.max(1, Number.parseInt(m[3] ?? "", 10) || 1));
  const hour = Math.min(23, Math.max(0, Number.parseInt(m[4] ?? "12", 10) || 0));
  const minute = Math.min(59, Math.max(0, Number.parseInt(m[5] ?? "0", 10) || 0));
  const second = Math.min(59, Math.max(0, Number.parseInt(m[6] ?? "0", 10) || 0));
  return { year, month, day, hour, minute, second };
}

function buildCalendarDays(year: number, month: number): Array<number | null> {
  const firstDow = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function SimpleDatePickerModal({
  visible,
  value,
  onClose,
  onConfirm,
}: SimpleDatePickerModalProps) {
  const { colors } = useAppTheme();
  const initial = useMemo(() => parseIsoParts(value), [value]);

  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);
  const [pickedYear, setPickedYear] = useState(initial.year);
  const [pickedMonth, setPickedMonth] = useState(initial.month);
  const [pickedDay, setPickedDay] = useState(initial.day);
  const [hourText, setHourText] = useState(pad2(initial.hour));
  const [minuteText, setMinuteText] = useState(pad2(initial.minute));
  const [mode, setMode] = useState<"calendar" | "year-month">("calendar");

  useEffect(() => {
    if (!visible) return;
    const parts = parseIsoParts(value);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setPickedYear(parts.year);
    setPickedMonth(parts.month);
    setPickedDay(parts.day);
    setHourText(pad2(parts.hour));
    setMinuteText(pad2(parts.minute));
    setMode("calendar");
  }, [visible, value]);

  const cells = useMemo(
    () => buildCalendarDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const today = new Date();
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth() + 1;
  const todayDay = today.getDate();

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth() + 1);
  };

  const handleToday = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    setViewYear(y);
    setViewMonth(m);
    setPickedYear(y);
    setPickedMonth(m);
    setPickedDay(d);
    setHourText(pad2(now.getHours()));
    setMinuteText(pad2(now.getMinutes()));
    setMode("calendar");
  };

  const handleConfirm = () => {
    const h = Math.min(23, Math.max(0, Number.parseInt(hourText || "0", 10) || 0));
    const min = Math.min(
      59,
      Math.max(0, Number.parseInt(minuteText || "0", 10) || 0)
    );
    const maxDay = new Date(pickedYear, pickedMonth, 0).getDate();
    const safeDay = Math.min(maxDay, Math.max(1, pickedDay));
    onConfirm(
      `${pickedYear}-${pad2(pickedMonth)}-${pad2(safeDay)} ${pad2(h)}:${pad2(min)}:00`
    );
    onClose();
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
        className="flex-1 items-center justify-center bg-black/60 px-5"
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ width: "100%", maxWidth: 380 }}
        >
          <Animated.View
            entering={ZoomIn.duration(160)}
            style={{ paddingTop: 26 }}
          >
            {/* Peeking cat corner mascot safely clear of interactive controls */}
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                top: 0,
                right: 26,
                zIndex: 10,
              }}
            >
              <CatSticker
                name={mode === "calendar" ? "cat_wink_white" : "cat_question_grey"}
                size={46}
              />
            </View>

            <View className="rounded-3xl border border-border bg-card p-5">
            {/* Header */}
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-extrabold tracking-tight text-foreground">
                Pilih Tanggal &amp; Waktu
              </Text>
              <AnimatedPressable
                pressScale={0.9}
                onPress={onClose}
                className="h-8 w-8 items-center justify-center rounded-full border border-border bg-surface"
                accessibilityLabel="Tutup pemilih tanggal"
              >
                <X size={15} color={colors.muted} />
              </AnimatedPressable>
            </View>

            {/* Month/Year Nav Bar */}
            <View className="mt-3.5 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-2 py-1.5">
              <AnimatedPressable
                pressScale={0.9}
                onPress={() =>
                  mode === "calendar"
                    ? shiftMonth(-1)
                    : setViewYear((y) => Math.max(2000, y - 1))
                }
                className="p-2"
                accessibilityLabel="Sebelumnya"
              >
                <ChevronLeft size={16} color={colors.muted} />
              </AnimatedPressable>

              <AnimatedPressable
                pressScale={0.96}
                onPress={() =>
                  setMode((prev) =>
                    prev === "calendar" ? "year-month" : "calendar"
                  )
                }
                className="flex-row items-center rounded-xl px-3 py-1"
                style={{ backgroundColor: colors.card }}
              >
                <Text
                  className="text-sm font-bold text-foreground"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {mode === "calendar"
                    ? `${MONTH_NAMES_ID[viewMonth - 1] ?? ""} ${viewYear}`
                    : `Tahun ${viewYear}`}
                </Text>
                <ChevronDown
                  size={14}
                  color={colors.muted}
                  style={{
                    marginLeft: 4,
                    transform: [
                      { rotate: mode === "year-month" ? "180deg" : "0deg" },
                    ],
                  }}
                />
              </AnimatedPressable>

              <AnimatedPressable
                pressScale={0.9}
                onPress={() =>
                  mode === "calendar"
                    ? shiftMonth(1)
                    : setViewYear((y) => Math.min(2099, y + 1))
                }
                className="p-2"
                accessibilityLabel="Berikutnya"
              >
                <ChevronRight size={16} color={colors.muted} />
              </AnimatedPressable>
            </View>

            {/* Body: Calendar Grid OR Year-Month Quick Selector */}
            {mode === "calendar" ? (
              <Animated.View
                key="cal-grid"
                entering={FadeIn.duration(140)}
                className="mt-3"
              >
                <View className="mb-1.5 flex-row">
                  {DAY_SHORT_ID.map((label) => (
                    <View key={label} className="flex-1 items-center">
                      <Text className="text-[11px] font-bold text-muted-foreground">
                        {label}
                      </Text>
                    </View>
                  ))}
                </View>

                {Array.from({ length: cells.length / 7 }, (_, weekIdx) => {
                  const row = cells.slice(weekIdx * 7, weekIdx * 7 + 7);
                  return (
                    <View key={`dp-w-${weekIdx}`} className="mb-1 flex-row">
                      {row.map((dayNum, colIdx) => {
                        if (dayNum === null) {
                          return (
                            <View
                              key={`dp-e-${weekIdx}-${colIdx}`}
                              className="h-9 flex-1"
                            />
                          );
                        }
                        const isPicked =
                          viewYear === pickedYear &&
                          viewMonth === pickedMonth &&
                          dayNum === pickedDay;
                        const isToday =
                          viewYear === todayYear &&
                          viewMonth === todayMonth &&
                          dayNum === todayDay;

                        return (
                          <AnimatedPressable
                            key={`dp-d-${dayNum}`}
                            pressScale={0.9}
                            onPress={() => {
                              setPickedYear(viewYear);
                              setPickedMonth(viewMonth);
                              setPickedDay(dayNum);
                            }}
                            className="h-9 flex-1 items-center justify-center rounded-xl border"
                            style={{
                              backgroundColor: isPicked
                                ? colors.primary
                                : "transparent",
                              borderColor: isPicked
                                ? colors.primary
                                : isToday
                                  ? colors.accent
                                  : "transparent",
                            }}
                          >
                            <Text
                              className="text-xs font-bold"
                              style={{
                                color: isPicked
                                  ? colors.primaryText
                                  : isToday
                                    ? colors.accent
                                    : colors.text,
                                fontVariant: ["tabular-nums"],
                              }}
                            >
                              {dayNum}
                            </Text>
                          </AnimatedPressable>
                        );
                      })}
                    </View>
                  );
                })}
              </Animated.View>
            ) : (
              <Animated.View
                key="ym-grid"
                entering={FadeIn.duration(140)}
                className="mt-3"
              >
                <Text className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Pilih Bulan ({viewYear})
                </Text>
                <View className="flex-row flex-wrap">
                  {MONTH_SHORT_ID.map((mLabel, idx) => {
                    const monthNum = idx + 1;
                    const active = monthNum === viewMonth;
                    return (
                      <View
                        key={mLabel}
                        style={{ width: "25%" }}
                        className="p-1"
                      >
                        <AnimatedPressable
                          pressScale={0.94}
                          onPress={() => {
                            setViewMonth(monthNum);
                            setPickedYear(viewYear);
                            setPickedMonth(monthNum);
                            const maxDay = new Date(
                              viewYear,
                              monthNum,
                              0
                            ).getDate();
                            if (pickedDay > maxDay) setPickedDay(maxDay);
                            setMode("calendar");
                          }}
                          className="items-center rounded-xl border py-2.5"
                          style={{
                            backgroundColor: active
                              ? colors.primary
                              : colors.surface,
                            borderColor: active
                              ? colors.primary
                              : colors.border,
                          }}
                        >
                          <Text
                            className="text-xs font-bold"
                            style={{
                              color: active ? colors.primaryText : colors.text,
                            }}
                          >
                            {mLabel}
                          </Text>
                        </AnimatedPressable>
                      </View>
                    );
                  })}
                </View>
              </Animated.View>
            )}

            {/* Time Row + Hari Ini shortcut */}
            <View className="mt-3 flex-row items-center justify-between rounded-2xl border border-border bg-surface px-3.5 py-2.5">
              <View className="flex-row items-center">
                <Clock size={14} color={colors.muted} />
                <Text className="ml-1.5 text-xs font-semibold text-muted-foreground">
                  Jam
                </Text>
                <TextInput
                  value={hourText}
                  onChangeText={(t) =>
                    setHourText(t.replace(/[^\d]/g, "").slice(0, 2))
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                  className="ml-2.5 w-10 rounded-lg border border-border bg-card py-1 text-center text-xs font-bold text-foreground"
                  style={{ fontVariant: ["tabular-nums"] }}
                />
                <Text className="mx-1 text-xs font-bold text-muted-foreground">
                  :
                </Text>
                <TextInput
                  value={minuteText}
                  onChangeText={(t) =>
                    setMinuteText(t.replace(/[^\d]/g, "").slice(0, 2))
                  }
                  keyboardType="number-pad"
                  maxLength={2}
                  className="w-10 rounded-lg border border-border bg-card py-1 text-center text-xs font-bold text-foreground"
                  style={{ fontVariant: ["tabular-nums"] }}
                />
              </View>

              <AnimatedPressable
                pressScale={0.95}
                onPress={handleToday}
                className="rounded-lg border border-border bg-card px-2.5 py-1.5"
              >
                <Text
                  className="text-[11px] font-bold"
                  style={{ color: colors.accent }}
                >
                  Hari Ini
                </Text>
              </AnimatedPressable>
            </View>

            {/* Footer Actions */}
            <View className="mt-4 flex-row gap-2.5">
              <Button
                size="sm"
                variant="outline"
                onPress={onClose}
                className="flex-1 rounded-xl border-border bg-surface shadow-none"
              >
                <Text className="text-xs font-semibold text-muted-foreground">
                  Batal
                </Text>
              </Button>
              <Button
                size="sm"
                onPress={handleConfirm}
                className="flex-1 rounded-xl border-0 shadow-none"
                style={{ backgroundColor: colors.accent }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: colors.accentText }}
                >
                  Pilih Tanggal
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
