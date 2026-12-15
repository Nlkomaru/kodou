import type { SemanticTokens } from "@pandacss/types";

export const semanticShadows = {
  xs: {
    value: {
      base: "0 1px 2px rgba(68, 50, 34, 0.05)",
      _dark: "0 1px 2px rgba(15, 10, 6, 0.28)",
    },
  },
  sm: {
    value: {
      base: "0 2px 5px rgba(68, 50, 34, 0.08), 0 1px 2px rgba(68, 50, 34, 0.05)",
      _dark: "0 2px 6px rgba(15, 10, 6, 0.34), 0 1px 2px rgba(15, 10, 6, 0.24)",
    },
  },
  md: {
    value: {
      base: "0 4px 12px rgba(68, 50, 34, 0.10), 0 2px 4px rgba(68, 50, 34, 0.06)",
      _dark: "0 4px 12px rgba(15, 10, 6, 0.42), 0 2px 4px rgba(15, 10, 6, 0.28)",
    },
  },
  lg: {
    value: {
      base: "0 12px 28px rgba(68, 50, 34, 0.13), 0 4px 10px rgba(68, 50, 34, 0.07)",
      _dark: "0 12px 28px rgba(15, 10, 6, 0.52), 0 4px 10px rgba(15, 10, 6, 0.36)",
    },
  },
  xl: {
    value: {
      base: "0 20px 48px rgba(68, 50, 34, 0.16), 0 8px 16px rgba(68, 50, 34, 0.08)",
      _dark: "0 20px 48px rgba(15, 10, 6, 0.64), 0 8px 16px rgba(15, 10, 6, 0.44)",
    },
  },
  raised: { value: "{shadows.sm}" },
  overlay: { value: "{shadows.lg}" },
  floating: { value: "{shadows.xl}" },
  inset: {
    raised: {
      DEFAULT: {
        value: {
          base: "inset 0 1px 0 rgba(255, 253, 248, 0.45), 0 2px 4px rgba(68, 50, 34, 0.10)",
          _dark: "inset 0 1px 0 rgba(255, 253, 248, 0.18), 0 2px 4px rgba(15, 10, 6, 0.34)",
        },
      },
      hover: {
        value: {
          base: "inset 0 1px 0 rgba(255, 253, 248, 0.60), 0 3px 6px rgba(68, 50, 34, 0.12)",
          _dark: "inset 0 1px 0 rgba(255, 253, 248, 0.24), 0 3px 6px rgba(15, 10, 6, 0.42)",
        },
      },
      subtle: {
        value: {
          base: "inset 0 1px 0 rgba(255, 253, 248, 0.65)",
          _dark: "inset 0 1px 0 rgba(255, 253, 248, 0.06)",
        },
      },
    },
  },
} satisfies NonNullable<SemanticTokens["shadows"]>;
