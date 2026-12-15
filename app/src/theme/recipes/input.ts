import { defineRecipe } from "@pandacss/dev";
import { focusRingCompact } from "./shared/focus-ring";

export const inputRecipe = defineRecipe({
  className: "input",
  description: "Kodou text input",
  base: {
    w: "full",
    minW: "0",
    rounded: "control",
    borderWidth: "thin",
    borderStyle: "solid",
    borderColor: "border.DEFAULT",
    bg: "bg.panel",
    color: "fg.DEFAULT",
    fontSize: "sm",
    outlineStyle: "none",
    transitionProperty: "border-color, box-shadow, background-color",
    transitionDuration: "fast",
    transitionTimingFunction: "default",
    _placeholder: {
      color: "fg.subtle",
    },
    _hover: {
      borderColor: "border.interactive",
    },
    ...focusRingCompact,
    _focusVisible: {
      outlineStyle: "solid",
      outlineWidth: "2px",
      outlineColor: "focus.ring",
      outlineOffset: "1px",
      borderColor: "focus.ring",
    },
    _disabled: {
      cursor: "not-allowed",
      opacity: 0.5,
      bg: "bg.disabled",
    },
    "&[aria-invalid=true]": {
      borderColor: "status.danger.border",
    },
  },
  variants: {
    size: {
      sm: {
        h: "control.sm",
        px: "3",
        fontSize: "xs",
      },
      md: {
        h: "control.md",
        px: "3.5",
        fontSize: "sm",
      },
      lg: {
        h: "control.lg",
        px: "4",
        fontSize: "md",
      },
    },
  },
  defaultVariants: {
    size: "md",
  },
});
