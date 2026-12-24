import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Ellipse, Path } from "react-native-svg";
import { useAppTheme } from "@/theme/ThemeProvider";

/**
 * Ultra-subtle ambient paw & sparkle decoration rendered at 3–5% opacity
 * behind screen headers without reducing text or figure legibility.
 */
export const PawWatermark = memo(function PawWatermark() {
  const { isDark, colors } = useAppTheme();
  const fill = isDark ? colors.primary : colors.text;
  const opacity = isDark ? 0.032 : 0.045;

  return (
    <View pointerEvents="none" style={styles.container}>
      <Svg width={220} height={140} viewBox="0 0 220 140">
        {/* Soft paw cluster top-right */}
        <Ellipse cx={175} cy={46} rx={11} ry={9} fill={fill} opacity={opacity} />
        <Circle cx={162} cy={31} r={4.5} fill={fill} opacity={opacity} />
        <Circle cx={172} cy={25} r={4.5} fill={fill} opacity={opacity} />
        <Circle cx={183} cy={27} r={4.5} fill={fill} opacity={opacity} />
        <Circle cx={191} cy={35} r={4} fill={fill} opacity={opacity} />

        {/* Secondary tiny paw */}
        <Ellipse cx={120} cy={88} rx={7.5} ry={6} fill={fill} opacity={opacity * 0.85} />
        <Circle cx={111} cy={78} r={3.2} fill={fill} opacity={opacity * 0.85} />
        <Circle cx={118} cy={74} r={3.2} fill={fill} opacity={opacity * 0.85} />
        <Circle cx={126} cy={76} r={3.2} fill={fill} opacity={opacity * 0.85} />

        {/* Subtle 4-point sparkle */}
        <Path
          d="M52 28 Q54 36 62 38 Q54 40 52 48 Q50 40 42 38 Q50 36 52 28 Z"
          fill={fill}
          opacity={opacity * 1.1}
        />
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    right: 0,
    zIndex: 0,
  },
});
