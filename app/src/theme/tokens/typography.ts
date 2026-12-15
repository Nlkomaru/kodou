import type { TextStyles, Tokens } from "@pandacss/types";

export const fonts = {
  display: { value: '"Poppins", "Zen Kaku Gothic New", sans-serif' },
  sans: { value: '"Zen Kaku Gothic New", "Poppins", sans-serif' },
  mono: { value: '"IBM Plex Mono", monospace' },
} satisfies NonNullable<Tokens["fonts"]>;

export const fontSizes = {
  "2xs": { value: "10px" },
  xs: { value: "12px" },
  sm: { value: "14px" },
  md: { value: "16px" },
  lg: { value: "18px" },
  xl: { value: "20px" },
  "2xl": { value: "24px" },
  "3xl": { value: "30px" },
  "4xl": { value: "36px" },
} satisfies NonNullable<Tokens["fontSizes"]>;

export const fontWeights = {
  normal: { value: "400" },
  medium: { value: "500" },
  semibold: { value: "600" },
  bold: { value: "700" },
} satisfies NonNullable<Tokens["fontWeights"]>;

export const lineHeights = {
  none: { value: "1" },
  tight: { value: "1.2" },
  snug: { value: "1.35" },
  normal: { value: "1.5" },
  relaxed: { value: "1.65" },
} satisfies NonNullable<Tokens["lineHeights"]>;

export const letterSpacings = {
  tighter: { value: "-0.04em" },
  tight: { value: "-0.02em" },
  normal: { value: "0em" },
  wide: { value: "0.02em" },
  wider: { value: "0.04em" },
} satisfies NonNullable<Tokens["letterSpacings"]>;

export const textStyles = {
  "heading.xl": {
    value: {
      fontFamily: "display",
      fontSize: "2xl",
      fontWeight: "semibold",
      lineHeight: "tight",
      letterSpacing: "tight",
    },
  },
  "heading.lg": {
    value: {
      fontFamily: "display",
      fontSize: "xl",
      fontWeight: "semibold",
      lineHeight: "tight",
      letterSpacing: "tight",
    },
  },
  "heading.md": {
    value: {
      fontFamily: "display",
      fontSize: "lg",
      fontWeight: "semibold",
      lineHeight: "snug",
    },
  },
  "heading.sm": {
    value: {
      fontFamily: "sans",
      fontSize: "md",
      fontWeight: "semibold",
      lineHeight: "snug",
    },
  },
  "body.md": {
    value: {
      fontFamily: "sans",
      fontSize: "sm",
      fontWeight: "normal",
      lineHeight: "normal",
    },
  },
  "body.sm": {
    value: {
      fontFamily: "sans",
      fontSize: "xs",
      fontWeight: "normal",
      lineHeight: "normal",
    },
  },
  "metric.hero": {
    value: {
      fontFamily: "mono",
      fontSize: "4xl",
      fontWeight: "bold",
      lineHeight: "none",
      letterSpacing: "tight",
    },
  },
  "metric.md": {
    value: {
      fontFamily: "mono",
      fontSize: "xl",
      fontWeight: "semibold",
      lineHeight: "tight",
    },
  },
  code: {
    value: {
      fontFamily: "mono",
      fontSize: "xs",
      fontWeight: "medium",
      lineHeight: "normal",
    },
  },
} satisfies TextStyles;
