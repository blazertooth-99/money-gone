import { View } from "react-native";
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
  TSpan,
  Text as SvgText,
} from "react-native-svg";
import { CatSticker } from "@/components/CatSticker";
import { useAppTheme } from "@/theme/ThemeProvider";

interface WordmarkColors {
  outline: string;
  dieCut: string;
  useDieCut: boolean;
  monFill: string;
  goneFill: string;
  earInner: string;
  blush: string;
  pawFill: string;
  ribbonFill: string;
  ribbonBorder: string;
  ribbonText: string;
  sparkle: string;
}

function getWordmarkPalette(
  resolvedTheme: "light" | "pink" | "dark"
): WordmarkColors {
  if (resolvedTheme === "dark") {
    return {
      outline: "#3B2B26",
      dieCut: "#FFF6E9",
      useDieCut: true,
      monFill: "#FBF5EC",
      goneFill: "#F0C48B",
      earInner: "#F5B8B2",
      blush: "#F2A7A0",
      pawFill: "#E8B780",
      ribbonFill: "#332926",
      ribbonBorder: "#F0C48B",
      ribbonText: "#F7EFE5",
      sparkle: "#ECC06A",
    };
  }
  if (resolvedTheme === "pink") {
    return {
      outline: "#3E3031",
      dieCut: "#FFF9F8",
      useDieCut: false,
      monFill: "#F7C6C2",
      goneFill: "#F7A49E",
      earInner: "#FCEEED",
      blush: "#F48F88",
      pawFill: "#948D71",
      ribbonFill: "#D9D7C2",
      ribbonBorder: "#948D71",
      ribbonText: "#3E3031",
      sparkle: "#F7A49E",
    };
  }
  // Meow Warm (Light)
  return {
    outline: "#3C2B27",
    dieCut: "#FFF8EE",
    useDieCut: false,
    monFill: "#FFF2DB",
    goneFill: "#F4C293",
    earInner: "#F7B5AE",
    blush: "#F4A69E",
    pawFill: "#C98A2C",
    ribbonFill: "#FDEBD8",
    ribbonBorder: "#3C2B27",
    ribbonText: "#3C2B27",
    sparkle: "#E09A43",
  };
}

/** Cute mini 4-toe cat paw print rendered in SVG coordinates */
function MiniPaw({
  x,
  y,
  scale = 1,
  color,
  rotate = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  color: string;
  rotate?: number;
}) {
  return (
    <G transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <Ellipse cx="0" cy="2.6" rx="4.2" ry="3.1" fill={color} />
      <Circle cx="-4.3" cy="-2.2" r="1.7" fill={color} />
      <Circle cx="-1.5" cy="-4.1" r="1.75" fill={color} />
      <Circle cx="1.6" cy="-4.1" r="1.75" fill={color} />
      <Circle cx="4.3" cy="-2.2" r="1.7" fill={color} />
    </G>
  );
}

/** 4-point hand-drawn star sparkle */
function SparkleStar({
  x,
  y,
  size = 6,
  color,
}: {
  x: number;
  y: number;
  size?: number;
  color: string;
}) {
  const s = size;
  const i = size * 0.28;
  return (
    <Path
      d={`M ${x} ${y - s} Q ${x + i} ${y - i} ${x + s} ${y} Q ${x + i} ${y + i} ${x} ${y + s} Q ${x - i} ${y + i} ${x - s} ${y} Q ${x - i} ${y - i} ${x} ${y - s} Z`}
      fill={color}
    />
  );
}

/** Round cat-head emblem shaped like an expressive 'M' badge */
function CatHeadEmblem({
  cx,
  cy,
  scale = 1,
  palette,
}: {
  cx: number;
  cy: number;
  scale?: number;
  palette: WordmarkColors;
}) {
  return (
    <G transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      {palette.useDieCut ? (
        <Path
          d="M -14 -4 L -16 -17 Q -16 -19 -13 -17 L -5 -12 Q 0 -13 5 -12 L 13 -17 Q 16 -19 16 -17 L 14 -4 Q 17 1 15 8 Q 12 15 0 15 Q -12 15 -15 8 Q -17 1 -14 -4 Z"
          fill={palette.dieCut}
          stroke={palette.dieCut}
          strokeWidth={5.5}
          strokeLinejoin="round"
        />
      ) : null}
      {/* Ears + round head outline */}
      <Path
        d="M -14 -4 L -16 -17 Q -16 -19 -13 -17 L -5 -12 Q 0 -13 5 -12 L 13 -17 Q 16 -19 16 -17 L 14 -4 Q 17 1 15 8 Q 12 15 0 15 Q -12 15 -15 8 Q -17 1 -14 -4 Z"
        fill={palette.monFill}
        stroke={palette.outline}
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {/* Inner ears */}
      <Path
        d="M -12.8 -6 L -13.8 -13.8 L -7.6 -10.2 Z"
        fill={palette.earInner}
      />
      <Path
        d="M 12.8 -6 L 13.8 -13.8 L 7.6 -10.2 Z"
        fill={palette.earInner}
      />
      {/* Cute 'M' forehead tabby stripes */}
      <Path
        d="M -3.5 -10.5 L -1.8 -7.5 L 0 -9.6 L 1.8 -7.5 L 3.5 -10.5"
        fill="none"
        stroke={palette.outline}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Eyes */}
      <Circle cx="-5.5" cy="1.2" r="1.9" fill={palette.outline} />
      <Circle cx="5.5" cy="1.2" r="1.9" fill={palette.outline} />
      <Circle cx="-6.1" cy="0.5" r="0.65" fill="#FFFFFF" />
      <Circle cx="4.9" cy="0.5" r="0.65" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <Ellipse
        cx="-9.5"
        cy="4.2"
        rx="2.7"
        ry="1.6"
        fill={palette.blush}
        opacity={0.85}
      />
      <Ellipse
        cx="9.5"
        cy="4.2"
        rx="2.7"
        ry="1.6"
        fill={palette.blush}
        opacity={0.85}
      />
      {/* Cute ':3' mouth */}
      <Path
        d="M -3 4.8 Q -1.5 6.8 0 4.8 Q 1.5 6.8 3 4.8"
        fill="none"
        stroke={palette.outline}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Whiskers */}
      <Path
        d="M -13.5 2.5 L -18.5 1.5 M -13.2 5.6 L -18 6.4 M 13.5 2.5 L 18.5 1.5 M 13.2 5.6 L 18 6.4"
        stroke={palette.outline}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </G>
  );
}

interface MeowHeaderLogoProps {
  /** Compact height in dp for Dashboard top-left header */
  height?: number;
}

/**
 * Compact, high-legibility hand-drawn cat logo for the Dashboard header:
 * Cat-head 'M' emblem + single-run TSpan 'MonGone' lettering + mini paw + curled tail.
 */
export function MeowHeaderLogo({ height = 34 }: MeowHeaderLogoProps) {
  const { resolvedTheme } = useAppTheme();
  const palette = getWordmarkPalette(resolvedTheme);
  const width = Math.round(height * 4.7);

  return (
    <View
      style={{ width, height, justifyContent: "center" }}
      accessibilityRole="header"
      accessibilityLabel="MonGone Meow Edition"
    >
      <Svg width={width} height={height} viewBox="0 0 188 40">
        {/* Cat-head emblem on left */}
        <CatHeadEmblem cx={22} cy={22} scale={0.92} palette={palette} />

        {/* Die-cut outer stroke for Dark Mode */}
        {palette.useDieCut ? (
          <SvgText
            x={46}
            y={30}
            fontSize={23}
            fontWeight="900"
            letterSpacing={-0.4}
            fill={palette.dieCut}
            stroke={palette.dieCut}
            strokeWidth={7.2}
            strokeLinejoin="round"
          >
            MonGone
          </SvgText>
        ) : null}

        {/* Espresso hand-drawn outline layer */}
        <SvgText
          x={46}
          y={30}
          fontSize={23}
          fontWeight="900"
          letterSpacing={-0.4}
          fill={palette.outline}
          stroke={palette.outline}
          strokeWidth={4.1}
          strokeLinejoin="round"
        >
          MonGone
        </SvgText>

        {/* Single-run TSpan fill guarantees exact kerning across all Android OEM fonts */}
        <SvgText
          x={46}
          y={30}
          fontSize={23}
          fontWeight="900"
          letterSpacing={-0.4}
        >
          <TSpan fill={palette.monFill}>Mon</TSpan>
          <TSpan fill={palette.goneFill}>Gone</TSpan>
        </SvgText>

        {/* Tiny cat ears perched above 'M' */}
        <Path
          d="M 48 12 L 46.5 6.8 L 52 10 Z"
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Path
          d="M 62 12 L 63.5 6.8 L 58 10 Z"
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />

        {/* Mini paw mark floating gently above 'o'/'G' */}
        <MiniPaw
          x={110}
          y={9.5}
          scale={0.55}
          color={palette.pawFill}
          rotate={12}
        />

        {/* Delicate curled cat tail flicking off the end */}
        {palette.useDieCut ? (
          <Path
            d="M 161 25 Q 172 26 175 17 Q 177 11 171 11"
            fill="none"
            stroke={palette.dieCut}
            strokeWidth={6}
            strokeLinecap="round"
          />
        ) : null}
        <Path
          d="M 161 25 Q 172 26 175 17 Q 177 11 171 11"
          fill="none"
          stroke={palette.outline}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <Path
          d="M 161 25 Q 172 26 175 17 Q 177 11 171 11"
          fill="none"
          stroke={palette.goneFill}
          strokeWidth={1.3}
          strokeLinecap="round"
        />

        {/* Tiny sparkle accent near tail */}
        <SparkleStar x={180} y={9} size={3.6} color={palette.sparkle} />
      </Svg>
    </View>
  );
}

interface MeowSplashWordmarkProps {
  /** "short" renders MonGone, "full" renders MoneyGone */
  word: "short" | "full";
  showRibbon?: boolean;
}

/**
 * Playful hand-drawn cat lettering for the Animated Splash Screen:
 * - Centered single-run TSpan lettering (zero OEM font overlap)
 * - Cat ears on 'M', paw motif by 'G', curled tail on 'e', resting peeking paws
 * - Theme-adaptive across Meow Warm, Meow Pink, and Meow Cocoa (with die-cut outline)
 * - Optional 'MEOW EDITION' ribbon banner flanked by mini paws & stars
 */
export function MeowSplashWordmark({
  word,
  showRibbon = false,
}: MeowSplashWordmarkProps) {
  const { resolvedTheme } = useAppTheme();
  const palette = getWordmarkPalette(resolvedTheme);

  const isFull = word === "full";
  const prefixText = isFull ? "Money" : "Mon";
  const fullLabel = `${prefixText}Gone`;
  const centerX = 158;
  const earBaseX = isFull ? 44 : 68;
  const tailBaseX = isFull ? 276 : 254;
  const pawG_X = isFull ? 180 : 162;

  return (
    <View style={{ alignItems: "center", justifyContent: "center" }}>
      <Svg
        width={316}
        height={showRibbon ? 136 : 96}
        viewBox={`0 0 316 ${showRibbon ? 136 : 96}`}
      >
        {/* Decorative sparkles */}
        <SparkleStar x={earBaseX - 18} y={24} size={5.5} color={palette.sparkle} />
        <SparkleStar x={tailBaseX + 22} y={22} size={6} color={palette.sparkle} />
        <SparkleStar x={tailBaseX + 12} y={68} size={3.8} color={palette.blush} />

        {/* Cat ears perched above 'M' */}
        {palette.useDieCut ? (
          <>
            <Path
              d={`M ${earBaseX} 34 L ${earBaseX - 4} 16 L ${earBaseX + 12} 27 Z`}
              fill={palette.dieCut}
              stroke={palette.dieCut}
              strokeWidth={6}
              strokeLinejoin="round"
            />
            <Path
              d={`M ${earBaseX + 26} 34 L ${earBaseX + 30} 16 L ${earBaseX + 14} 27 Z`}
              fill={palette.dieCut}
              stroke={palette.dieCut}
              strokeWidth={6}
              strokeLinejoin="round"
            />
          </>
        ) : null}
        <Path
          d={`M ${earBaseX} 34 L ${earBaseX - 4} 16 L ${earBaseX + 12} 27 Z`}
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={3.2}
          strokeLinejoin="round"
        />
        <Path
          d={`M ${earBaseX + 0.5} 30 L ${earBaseX - 1.5} 20.5 L ${earBaseX + 7.5} 27 Z`}
          fill={palette.earInner}
        />
        <Path
          d={`M ${earBaseX + 26} 34 L ${earBaseX + 30} 16 L ${earBaseX + 14} 27 Z`}
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={3.2}
          strokeLinejoin="round"
        />
        <Path
          d={`M ${earBaseX + 25.5} 30 L ${earBaseX + 27.5} 20.5 L ${earBaseX + 18.5} 27 Z`}
          fill={palette.earInner}
        />

        {/* Curled cat tail off the final 'e' */}
        {palette.useDieCut ? (
          <Path
            d={`M ${tailBaseX - 6} 62 Q ${tailBaseX + 16} 63 ${tailBaseX + 20} 46 Q ${tailBaseX + 23} 34 ${tailBaseX + 11} 35`}
            fill="none"
            stroke={palette.dieCut}
            strokeWidth={10}
            strokeLinecap="round"
          />
        ) : null}
        <Path
          d={`M ${tailBaseX - 6} 62 Q ${tailBaseX + 16} 63 ${tailBaseX + 20} 46 Q ${tailBaseX + 23} 34 ${tailBaseX + 11} 35`}
          fill="none"
          stroke={palette.outline}
          strokeWidth={6}
          strokeLinecap="round"
        />
        <Path
          d={`M ${tailBaseX - 6} 62 Q ${tailBaseX + 16} 63 ${tailBaseX + 20} 46 Q ${tailBaseX + 23} 34 ${tailBaseX + 11} 35`}
          fill="none"
          stroke={palette.goneFill}
          strokeWidth={2.4}
          strokeLinecap="round"
        />

        {/* Dark-mode warm die-cut outer stroke */}
        {palette.useDieCut ? (
          <SvgText
            x={centerX}
            y={70}
            textAnchor="middle"
            fontSize={42}
            fontWeight="900"
            letterSpacing={-0.8}
            fill={palette.dieCut}
            stroke={palette.dieCut}
            strokeWidth={13}
            strokeLinejoin="round"
          >
            {fullLabel}
          </SvgText>
        ) : null}

        {/* Soft warm depth shadow */}
        <SvgText
          x={centerX}
          y={73}
          textAnchor="middle"
          fontSize={42}
          fontWeight="900"
          letterSpacing={-0.8}
          fill={palette.outline}
          stroke={palette.outline}
          strokeWidth={8}
          strokeLinejoin="round"
          opacity={0.22}
        >
          {fullLabel}
        </SvgText>

        {/* Main espresso hand-drawn outline */}
        <SvgText
          x={centerX}
          y={70}
          textAnchor="middle"
          fontSize={42}
          fontWeight="900"
          letterSpacing={-0.8}
          fill={palette.outline}
          stroke={palette.outline}
          strokeWidth={7.5}
          strokeLinejoin="round"
        >
          {fullLabel}
        </SvgText>

        {/* Single-run TSpan fill: Mon/Money (cream/pink) + Gone (peach/coral) */}
        <SvgText
          x={centerX}
          y={70}
          textAnchor="middle"
          fontSize={42}
          fontWeight="900"
          letterSpacing={-0.8}
        >
          <TSpan fill={palette.monFill}>{prefixText}</TSpan>
          <TSpan fill={palette.goneFill}>Gone</TSpan>
        </SvgText>

        {/* Mini paw print accent by 'G' */}
        <MiniPaw
          x={pawG_X}
          y={26}
          scale={0.85}
          color={palette.pawFill}
          rotate={14}
        />

        {/* Cute resting paws of peeking cat above 'M/o' */}
        <Ellipse
          cx={centerX - 14}
          cy={35}
          rx={6}
          ry={3.8}
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={2}
        />
        <Ellipse
          cx={centerX + 14}
          cy={35}
          rx={6}
          ry={3.8}
          fill={palette.monFill}
          stroke={palette.outline}
          strokeWidth={2}
        />

        {/* Optional bottom illustrated ribbon: MEOW EDITION */}
        {showRibbon ? (
          <G transform="translate(0, 92)">
            <Path
              d="M 74 10 L 56 14 L 64 23 L 56 32 L 78 30 Z"
              fill={palette.ribbonFill}
              stroke={palette.ribbonBorder}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <Path
              d="M 242 10 L 260 14 L 252 23 L 260 32 L 238 30 Z"
              fill={palette.ribbonFill}
              stroke={palette.ribbonBorder}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <Path
              d="M 76 6 Q 158 1 240 6 Q 246 7 246 18 Q 246 29 240 30 Q 158 34 76 30 Q 70 29 70 18 Q 70 7 76 6 Z"
              fill={palette.ribbonFill}
              stroke={palette.ribbonBorder}
              strokeWidth={2}
              strokeLinejoin="round"
            />
            <MiniPaw
              x={92}
              y={18}
              scale={0.7}
              color={palette.pawFill}
              rotate={-12}
            />
            <SvgText
              x={158}
              y={22.5}
              textAnchor="middle"
              fontSize={11.5}
              fontWeight="800"
              letterSpacing={2}
              fill={palette.ribbonText}
            >
              MEOW EDITION
            </SvgText>
            <MiniPaw
              x={224}
              y={18}
              scale={0.7}
              color={palette.pawFill}
              rotate={12}
            />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

/** Peeking cat mascot perched playfully above the Splash wordmark */
export function MeowSplashPeekingMascot() {
  return (
    <View style={{ marginBottom: -30, zIndex: 5 }}>
      <CatSticker name="cat_wink_calico" size={76} animate="bob" />
    </View>
  );
}
