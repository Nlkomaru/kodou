import { definePreset } from "@pandacss/dev";
import { colors } from "./tokens/colors";
import {
  borderWidths,
  durations,
  easings,
  radii,
  sizes,
  spacing,
  zIndex,
} from "./tokens/layout";
import {
  fonts,
  fontSizes,
  fontWeights,
  letterSpacings,
  lineHeights,
  textStyles,
} from "./tokens/typography";
import { semanticColors } from "./semantic-tokens/colors";
import { semanticRadii } from "./semantic-tokens/radii";
import { semanticShadows } from "./semantic-tokens/shadows";
import { recipes, slotRecipes } from "./recipes";

export const kodouPreset = definePreset({
  name: "kodou",
  theme: {
    extend: {
      breakpoints: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
      },
      tokens: {
        colors,
        fonts,
        fontSizes,
        fontWeights,
        lineHeights,
        letterSpacings,
        spacing,
        sizes,
        radii,
        borderWidths,
        durations,
        easings,
        zIndex,
      },
      semanticTokens: {
        colors: semanticColors,
        radii: semanticRadii,
        shadows: semanticShadows,
      },
      textStyles,
      recipes,
      slotRecipes,
    },
  },
});
