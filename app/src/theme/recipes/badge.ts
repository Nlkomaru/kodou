import { defineRecipe } from "@pandacss/dev";
import { focusRingCompact } from "./shared/focus-ring";

export const badgeRecipe = defineRecipe({
  className: "badge",
  description: "Kodou badge primitive",
  base: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "1",
    h: "20px",
    w: "fit-content",
    flexShrink: 0,
    overflow: "hidden",
    rounded: "pill",
    borderWidth: "thin",
    borderStyle: "solid",
    borderColor: "transparent",
    px: "2",
    py: "0.5",
    fontSize: "xs",
    fontWeight: "medium",
    lineHeight: "none",
    whiteSpace: "nowrap",
    transitionProperty: "background-color, border-color, color",
    transitionDuration: "fast",
    transitionTimingFunction: "default",
    ...focusRingCompact,
    "& > svg": {
      pointerEvents: "none",
      width: "12px",
      height: "12px",
    },
  },
  variants: {
    variant: {
      default: {
        bg: "brand.solid",
        color: "fg.contrast",
      },
      secondary: {
        bg: "bg.subtle",
        color: "fg.secondary",
      },
      outline: {
        borderColor: "border.DEFAULT",
        bg: "transparent",
        color: "fg.DEFAULT",
      },
      destructive: {
        bg: "status.danger.bg",
        color: "status.danger.fg",
        borderColor: "status.danger.border",
      },
      success: {
        bg: "status.connected.bg",
        color: "status.connected.fg",
        borderColor: "status.connected.border",
      },
      warning: {
        bg: "status.warning.bg",
        color: "status.warning.fg",
        borderColor: "status.warning.border",
      },
      info: {
        bg: "status.info.bg",
        color: "status.info.fg",
        borderColor: "status.info.border",
      },
      ghost: {
        bg: "transparent",
        color: "fg.muted",
        _hover: {
          bg: "bg.subtle",
          color: "fg.DEFAULT",
        },
      },
      link: {
        bg: "transparent",
        color: "brand.fg",
        textUnderlineOffset: "4px",
        _hover: {
          textDecoration: "underline",
        },
      },
    },
  },
  defaultVariants: {
    variant: "default",
  },
});
