import { defineSlotRecipe } from "@pandacss/dev";
import { focusRingCompact } from "./shared/focus-ring";

export const switchRecipe = defineSlotRecipe({
  className: "switch",
  description: "Kodou switch toggle",
  slots: ["root", "thumb"],
  base: {
    root: {
      position: "relative",
      display: "inline-flex",
      flexShrink: 0,
      alignItems: "center",
      rounded: "pill",
      borderWidth: "thin",
      borderStyle: "solid",
      borderColor: "transparent",
      cursor: "pointer",
      outlineStyle: "none",
      transitionProperty: "background-color, border-color, box-shadow",
      transitionDuration: "fast",
      transitionTimingFunction: "default",
      _after: {
        content: '""',
        position: "absolute",
        insetInline: "-12px",
        insetBlock: "-8px",
      },
      ...focusRingCompact,
      "&[data-state=checked]": {
        bg: "brand.solid",
      },
      "&[data-state=unchecked]": {
        bg: "border.emphasized",
      },
      "&[data-disabled]": {
        cursor: "not-allowed",
        opacity: 0.5,
      },
      "&[aria-invalid=true]": {
        borderColor: "status.danger.border",
      },
    },
    thumb: {
      pointerEvents: "none",
      display: "block",
      rounded: "pill",
      bg: "white",
      boxShadow: "xs",
      transitionProperty: "transform",
      transitionDuration: "fast",
      transitionTimingFunction: "default",
      "&[data-state=unchecked]": {
        transform: "translateX(0)",
      },
      "&[data-state=checked]": {
        transform: "translateX(calc(100% - 2px))",
      },
    },
  },
  variants: {
    size: {
      default: {
        root: {
          h: "18.4px",
          w: "32px",
        },
        thumb: {
          w: "4",
          h: "4",
        },
      },
      sm: {
        root: {
          h: "14px",
          w: "24px",
        },
        thumb: {
          w: "3",
          h: "3",
        },
      },
    },
  },
  defaultVariants: {
    size: "default",
  },
});
