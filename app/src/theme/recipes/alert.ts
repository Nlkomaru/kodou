import { defineSlotRecipe } from "@pandacss/dev";

export const alertRecipe = defineSlotRecipe({
  className: "alert",
  description: "Kodou alert banner",
  slots: ["root", "title", "description", "action"],
  base: {
    root: {
      position: "relative",
      display: "grid",
      w: "full",
      gap: "0.5",
      rounded: "lg",
      borderWidth: "thin",
      borderStyle: "solid",
      px: "4",
      py: "3",
      textAlign: "left",
      fontSize: "sm",
      "&:has([data-slot=alert-action])": {
        pr: "20",
      },
      "&:has(> svg)": {
        gridTemplateColumns: "auto 1fr",
        columnGap: "2",
      },
      "& > svg": {
        gridRow: "span 2",
        transform: "translateY(2px)",
        color: "currentColor",
        width: "16px",
        height: "16px",
      },
    },
    title: {
      fontWeight: "medium",
      "[data-slot=alert]:has(> svg) &": {
        gridColumnStart: 2,
      },
      "& a": {
        textDecoration: "underline",
        textUnderlineOffset: "3px",
        _hover: {
          color: "fg.DEFAULT",
        },
      },
    },
    description: {
      fontSize: "sm",
      color: "fg.muted",
      "[data-slot=alert]:has(> svg) &": {
        gridColumnStart: 2,
      },
      "& a": {
        textDecoration: "underline",
        textUnderlineOffset: "3px",
        _hover: {
          color: "fg.DEFAULT",
        },
      },
      "& p:not(:last-child)": {
        mb: "4",
      },
    },
    action: {
      position: "absolute",
      top: "3",
      right: "3",
    },
  },
  variants: {
    variant: {
      default: {
        root: {
          bg: "bg.panel",
          borderColor: "border.DEFAULT",
          color: "fg.DEFAULT",
        },
      },
      destructive: {
        root: {
          bg: "status.danger.bg",
          borderColor: "status.danger.border",
          color: "status.danger.fg",
        },
        description: {
          color: "status.danger.fg",
        },
      },
      warning: {
        root: {
          bg: "status.warning.bg",
          borderColor: "status.warning.border",
          color: "status.warning.fg",
        },
        description: {
          color: "status.warning.fg",
        },
      },
      info: {
        root: {
          bg: "status.info.bg",
          borderColor: "status.info.border",
          color: "status.info.fg",
        },
        description: {
          color: "status.info.fg",
        },
      },
      success: {
        root: {
          bg: "status.connected.bg",
          borderColor: "status.connected.border",
          color: "status.connected.fg",
        },
        description: {
          color: "status.connected.fg",
        },
      },
    },
  },
  defaultVariants: {
    variant: "default",
  },
});
