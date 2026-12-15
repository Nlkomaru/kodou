import { defineRecipe } from "@pandacss/dev";
import { focusRingCompact } from "./shared/focus-ring";

export const checkboxRecipe = defineRecipe({
  className: "checkbox",
  description: "Kodou checkbox primitive",
  base: {
    display: "inline-flex",
    w: "4",
    h: "4",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    rounded: "xs",
    borderWidth: "thin",
    borderStyle: "solid",
    borderColor: "border.interactive",
    bg: "transparent",
    color: "fg.contrast",
    cursor: "pointer",
    outlineStyle: "none",
    transitionProperty: "background-color, border-color, color",
    transitionDuration: "fast",
    transitionTimingFunction: "default",
    ...focusRingCompact,
    "&[data-state=checked]": {
      bg: "brand.solid",
      borderColor: "brand.solid",
      color: "fg.contrast",
    },
    _disabled: {
      cursor: "not-allowed",
      opacity: 0.5,
    },
  },
});
