import type { ImageSourcePropType } from "react-native";
import type { TransactionType } from "@/db/schema";

export type CatExpression =
  | "cat_angry_orange"
  | "cat_wink_white"
  | "cat_shocked_white"
  | "cat_nervous_calico"
  | "cat_calm_white"
  | "cat_worried_flat"
  | "cat_sleepy_orange"
  | "cat_peeking_grey"
  | "cat_starry_yellow"
  | "cat_sparkle_white"
  | "cat_dead_orange"
  | "cat_laugh_beige"
  | "cat_cheerful_calico"
  | "cat_tired_grey"
  | "cat_thinking_orange"
  | "cat_sideeye_grey"
  | "cat_love_yellow"
  | "cat_sad_cream"
  | "cat_yay_cream"
  | "cat_blush_yellow"
  | "cat_puppy_white"
  | "cat_smug_yellow"
  | "cat_question_grey"
  | "cat_wink_calico"
  | "cat_dizzy_calico"
  | "cat_sad_white"
  | "cat_about_hat"
  | "cat_about_love";

export type CategoryTintKey = "peach" | "butter" | "mint" | "sky" | "blush";

interface CatAssetPair {
  light: ImageSourcePropType;
  dark: ImageSourcePropType;
}

export const CAT_ASSETS: Record<CatExpression, CatAssetPair> = {
  cat_angry_orange: {
    light: require("../../assets/cats/light/cat_angry_orange.png"),
    dark: require("../../assets/cats/dark/cat_angry_orange.png"),
  },
  cat_wink_white: {
    light: require("../../assets/cats/light/cat_wink_white.png"),
    dark: require("../../assets/cats/dark/cat_wink_white.png"),
  },
  cat_shocked_white: {
    light: require("../../assets/cats/light/cat_shocked_white.png"),
    dark: require("../../assets/cats/dark/cat_shocked_white.png"),
  },
  cat_nervous_calico: {
    light: require("../../assets/cats/light/cat_nervous_calico.png"),
    dark: require("../../assets/cats/dark/cat_nervous_calico.png"),
  },
  cat_calm_white: {
    light: require("../../assets/cats/light/cat_calm_white.png"),
    dark: require("../../assets/cats/dark/cat_calm_white.png"),
  },
  cat_worried_flat: {
    light: require("../../assets/cats/light/cat_worried_flat.png"),
    dark: require("../../assets/cats/dark/cat_worried_flat.png"),
  },
  cat_sleepy_orange: {
    light: require("../../assets/cats/light/cat_sleepy_orange.png"),
    dark: require("../../assets/cats/dark/cat_sleepy_orange.png"),
  },
  cat_peeking_grey: {
    light: require("../../assets/cats/light/cat_peeking_grey.png"),
    dark: require("../../assets/cats/dark/cat_peeking_grey.png"),
  },
  cat_starry_yellow: {
    light: require("../../assets/cats/light/cat_starry_yellow.png"),
    dark: require("../../assets/cats/dark/cat_starry_yellow.png"),
  },
  cat_sparkle_white: {
    light: require("../../assets/cats/light/cat_sparkle_white.png"),
    dark: require("../../assets/cats/dark/cat_sparkle_white.png"),
  },
  cat_dead_orange: {
    light: require("../../assets/cats/light/cat_dead_orange.png"),
    dark: require("../../assets/cats/dark/cat_dead_orange.png"),
  },
  cat_laugh_beige: {
    light: require("../../assets/cats/light/cat_laugh_beige.png"),
    dark: require("../../assets/cats/dark/cat_laugh_beige.png"),
  },
  cat_cheerful_calico: {
    light: require("../../assets/cats/light/cat_cheerful_calico.png"),
    dark: require("../../assets/cats/dark/cat_cheerful_calico.png"),
  },
  cat_tired_grey: {
    light: require("../../assets/cats/light/cat_tired_grey.png"),
    dark: require("../../assets/cats/dark/cat_tired_grey.png"),
  },
  cat_thinking_orange: {
    light: require("../../assets/cats/light/cat_thinking_orange.png"),
    dark: require("../../assets/cats/dark/cat_thinking_orange.png"),
  },
  cat_sideeye_grey: {
    light: require("../../assets/cats/light/cat_sideeye_grey.png"),
    dark: require("../../assets/cats/dark/cat_sideeye_grey.png"),
  },
  cat_love_yellow: {
    light: require("../../assets/cats/light/cat_love_yellow.png"),
    dark: require("../../assets/cats/dark/cat_love_yellow.png"),
  },
  cat_sad_cream: {
    light: require("../../assets/cats/light/cat_sad_cream.png"),
    dark: require("../../assets/cats/dark/cat_sad_cream.png"),
  },
  cat_yay_cream: {
    light: require("../../assets/cats/light/cat_yay_cream.png"),
    dark: require("../../assets/cats/dark/cat_yay_cream.png"),
  },
  cat_blush_yellow: {
    light: require("../../assets/cats/light/cat_blush_yellow.png"),
    dark: require("../../assets/cats/dark/cat_blush_yellow.png"),
  },
  cat_puppy_white: {
    light: require("../../assets/cats/light/cat_puppy_white.png"),
    dark: require("../../assets/cats/dark/cat_puppy_white.png"),
  },
  cat_smug_yellow: {
    light: require("../../assets/cats/light/cat_smug_yellow.png"),
    dark: require("../../assets/cats/dark/cat_smug_yellow.png"),
  },
  cat_question_grey: {
    light: require("../../assets/cats/light/cat_question_grey.png"),
    dark: require("../../assets/cats/dark/cat_question_grey.png"),
  },
  cat_wink_calico: {
    light: require("../../assets/cats/light/cat_wink_calico.png"),
    dark: require("../../assets/cats/dark/cat_wink_calico.png"),
  },
  cat_dizzy_calico: {
    light: require("../../assets/cats/light/cat_dizzy_calico.png"),
    dark: require("../../assets/cats/dark/cat_dizzy_calico.png"),
  },
  cat_sad_white: {
    light: require("../../assets/cats/light/cat_sad_white.png"),
    dark: require("../../assets/cats/dark/cat_sad_white.png"),
  },
  cat_about_hat: {
    light: require("../../assets/cats/light/cat_about_hat.png"),
    dark: require("../../assets/cats/dark/cat_about_hat.png"),
  },
  cat_about_love: {
    light: require("../../assets/cats/light/cat_about_love.png"),
    dark: require("../../assets/cats/dark/cat_about_love.png"),
  },
};

/** Maps seeded category icon identifiers to consistent cat expressions & soft pastel card tints */
export function getCategoryCatMeta(
  categoryIcon?: string | null,
  type: TransactionType = "EXPENSE"
): { cat: CatExpression; tint: CategoryTintKey } {
  switch (categoryIcon) {
    case "utensils":
      return { cat: "cat_starry_yellow", tint: "peach" };
    case "car":
      return { cat: "cat_peeking_grey", tint: "sky" };
    case "shopping-bag":
      return { cat: "cat_love_yellow", tint: "blush" };
    case "zap":
      return { cat: "cat_shocked_white", tint: "mint" };
    case "heart-pulse":
      return { cat: "cat_blush_yellow", tint: "blush" };
    case "film":
      return { cat: "cat_cheerful_calico", tint: "butter" };
    case "arrow-left-right":
      return { cat: "cat_nervous_calico", tint: "sky" };
    case "circle-ellipsis":
      return { cat: "cat_calm_white", tint: "butter" };
    case "briefcase":
      return { cat: "cat_sparkle_white", tint: "mint" };
    case "sparkles":
      return { cat: "cat_puppy_white", tint: "mint" };
    case "store":
      return { cat: "cat_smug_yellow", tint: "butter" };
    case "wallet":
      return { cat: "cat_yay_cream", tint: "mint" };
    default:
      return type === "INCOME"
        ? { cat: "cat_wink_calico", tint: "mint" }
        : { cat: "cat_calm_white", tint: "peach" };
  }
}

/** Reactive cat expression for Dashboard net balance */
export function getBalanceMoodCat(netBalance: number): CatExpression {
  if (netBalance > 0) return "cat_starry_yellow";
  if (netBalance < 0) return "cat_worried_flat";
  return "cat_calm_white";
}
