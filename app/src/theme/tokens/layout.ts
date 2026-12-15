import type { Tokens } from "@pandacss/types";

export const spacing = {
  0: { value: "0px" },
  0.5: { value: "2px" },
  1: { value: "4px" },
  1.5: { value: "6px" },
  2: { value: "8px" },
  2.5: { value: "10px" },
  3: { value: "12px" },
  3.5: { value: "14px" },
  4: { value: "16px" },
  5: { value: "20px" },
  6: { value: "24px" },
  8: { value: "32px" },
  10: { value: "40px" },
  12: { value: "48px" },
} satisfies NonNullable<Tokens["spacing"]>;

export const sizes = {
  0: { value: "0px" },
  0.5: { value: "2px" },
  1: { value: "4px" },
  1.5: { value: "6px" },
  2: { value: "8px" },
  2.5: { value: "10px" },
  3: { value: "12px" },
  3.5: { value: "14px" },
  4: { value: "16px" },
  5: { value: "20px" },
  6: { value: "24px" },
  8: { value: "32px" },
  10: { value: "40px" },
  11: { value: "44px" },
  12: { value: "48px" },
  control: {
    xs: { value: "28px" },
    sm: { value: "32px" },
    md: { value: "36px" },
    lg: { value: "44px" },
  },
  sidebar: { value: "260px" },
  full: { value: "100%" },
} satisfies NonNullable<Tokens["sizes"]>;

export const radii = {
  none: { value: "0px" },
  xs: { value: "4px" },
  sm: { value: "6px" },
  md: { value: "8px" },
  lg: { value: "12px" },
  xl: { value: "16px" },
  "2xl": { value: "20px" },
  full: { value: "9999px" },
} satisfies NonNullable<Tokens["radii"]>;

export const borderWidths = {
  none: { value: "0px" },
  thin: { value: "1px" },
  medium: { value: "1.5px" },
  thick: { value: "2px" },
} satisfies NonNullable<Tokens["borderWidths"]>;

export const durations = {
  instant: { value: "50ms" },
  fast: { value: "120ms" },
  normal: { value: "200ms" },
  slow: { value: "300ms" },
} satisfies NonNullable<Tokens["durations"]>;

export const easings = {
  default: { value: "cubic-bezier(0.2, 0, 0, 1)" },
  in: { value: "cubic-bezier(0.4, 0, 1, 1)" },
  out: { value: "cubic-bezier(0, 0, 0.2, 1)" },
  inOut: { value: "cubic-bezier(0.4, 0, 0.2, 1)" },
} satisfies NonNullable<Tokens["easings"]>;

export const zIndex = {
  base: { value: 0 },
  dropdown: { value: 20 },
  sticky: { value: 30 },
  overlay: { value: 40 },
  modal: { value: 50 },
  toast: { value: 60 },
  tooltip: { value: 70 },
} satisfies NonNullable<Tokens["zIndex"]>;
