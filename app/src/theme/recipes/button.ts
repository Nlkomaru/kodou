import { defineRecipe } from "@pandacss/dev";
import { focusRing } from "./shared/focus-ring";

const primaryVariant = {
  bg: "brand.solid",
  color: "fg.contrast",
  boxShadow: "inset.raised",
  _hover: {
    bg: "brand.solid.hover",
    boxShadow: "inset.raised.hover",
  },
  _active: {
    bg: "brand.solid.active",
  },
};

export const buttonRecipe = defineRecipe({
  className: "button",
  description: "Kodou button primitive",
  base: {
    display: "inline-flex",
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    rounded: "control",
    borderWidth: "thin",
    borderStyle: "solid",
    borderColor: "transparent",
    bgClip: "padding-box",
    fontSize: "sm",
    fontWeight: "medium",
    lineHeight: "none",
    whiteSpace: "nowrap",
    cursor: "pointer",
    userSelect: "none",
    transitionProperty: "background-color, border-color, color, box-shadow, transform",
    transitionDuration: "fast",
    transitionTimingFunction: "default",
    outlineStyle: "none",
    ...focusRing,
    _active: {
      "&:not([aria-haspopup])": {
        transform: "translateY(1px)",
      },
    },
    _disabled: {
      pointerEvents: "none",
      opacity: 0.5,
      cursor: "not-allowed",
    },
    "&[aria-invalid=true]": {
      borderColor: "status.danger.border",
      outlineStyle: "solid",
      outlineWidth: "2px",
      outlineColor: "status.danger.border",
    },
    "& svg": {
      pointerEvents: "none",
      flexShrink: 0,
      width: "16px",
      height: "16px",
    },
  },
  variants: {
    variant: {
      default: primaryVariant,
      primary: primaryVariant,
      outline: {
        borderColor: "border.DEFAULT",
        bg: "bg.panel",
        color: "fg.DEFAULT",
        boxShadow: "xs",
        _hover: {
          bg: "bg.panel.hover",
          borderColor: "border.interactive",
        },
        "&[aria-expanded=true]": {
          bg: "bg.subtle",
          color: "fg.DEFAULT",
        },
      },
      secondary: {
        bg: "bg.subtle",
        color: "fg.DEFAULT",
        _hover: {
          bg: "bg.muted",
        },
        "&[aria-expanded=true]": {
          bg: "bg.muted",
        },
      },
      ghost: {
        bg: "transparent",
        color: "fg.DEFAULT",
        _hover: {
          bg: "bg.subtle",
        },
      },
      destructive: {
        bg: "status.danger.bg",
        color: "status.danger.fg",
        borderColor: "status.danger.border",
        _hover: {
          bg: "status.danger.border",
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
    size: {
      default: {
        h: "control.sm",
        gap: "1.5",
        px: "3",
      },
      xs: {
        h: "control.xs",
        gap: "1",
        px: "2",
        rounded: "item",
        fontSize: "xs",
        "& svg": {
          width: "14px",
          height: "14px",
        },
      },
      sm: {
        h: "control.sm",
        gap: "1.5",
        px: "2.5",
        rounded: "item",
        fontSize: "xs",
        "& svg": {
          width: "14px",
          height: "14px",
        },
      },
      md: {
        h: "control.md",
        gap: "2",
        px: "3.5",
      },
      lg: {
        h: "control.lg",
        gap: "2",
        px: "4",
        fontSize: "md",
      },
      icon: {
        w: "control.sm",
        h: "control.sm",
        p: "0",
      },
      "icon-xs": {
        w: "control.xs",
        h: "control.xs",
        p: "0",
        rounded: "item",
        "& svg": {
          width: "14px",
          height: "14px",
        },
      },
      "icon-sm": {
        w: "control.sm",
        h: "control.sm",
        p: "0",
        rounded: "item",
      },
      "icon-lg": {
        w: "control.lg",
        h: "control.lg",
        p: "0",
      },
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});
