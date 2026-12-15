import { defineSlotRecipe } from "@pandacss/dev";

export const cardRecipe = defineSlotRecipe({
  className: "card",
  description: "Kodou card container",
  slots: ["root", "header", "title", "description", "action", "content", "footer"],
  base: {
    root: {
      display: "flex",
      flexDirection: "column",
      overflow: "hidden",
      rounded: "panel",
      color: "fg.DEFAULT",
      fontSize: "sm",
      gap: "var(--card-spacing)",
      py: "var(--card-spacing)",
      "--card-spacing": "{spacing.5}",
      "&:has([data-slot=card-footer])": {
        pb: "0",
      },
      "&:has(> img:first-child)": {
        pt: "0",
      },
      "& > img:first-child": {
        roundedTop: "panel",
      },
      "& > img:last-child": {
        roundedBottom: "panel",
      },
    },
    header: {
      display: "grid",
      gridAutoRows: "min-content",
      alignItems: "start",
      gap: "1",
      roundedTop: "panel",
      px: "var(--card-spacing)",
      "&:has([data-slot=card-action])": {
        gridTemplateColumns: "1fr auto",
      },
      "&:has([data-slot=card-description])": {
        gridTemplateRows: "auto auto",
      },
    },
    title: {
      fontFamily: "display",
      fontSize: "md",
      lineHeight: "snug",
      fontWeight: "semibold",
    },
    description: {
      fontSize: "sm",
      color: "fg.muted",
    },
    action: {
      gridColumnStart: 2,
      gridRow: "span 2",
      gridRowStart: 1,
      alignSelf: "start",
      justifySelf: "end",
    },
    content: {
      px: "var(--card-spacing)",
    },
    footer: {
      display: "flex",
      alignItems: "center",
      roundedBottom: "panel",
      borderTopWidth: "thin",
      borderTopStyle: "solid",
      borderTopColor: "border.subtle",
      bg: "bg.subtle",
      p: "var(--card-spacing)",
    },
  },
  variants: {
    variant: {
      elevated: {
        root: {
          bg: "bg.panel",
          borderWidth: "thin",
          borderStyle: "solid",
          borderColor: "border.subtle",
          boxShadow: "raised",
        },
      },
      outline: {
        root: {
          bg: "bg.panel",
          borderWidth: "thin",
          borderStyle: "solid",
          borderColor: "border.DEFAULT",
        },
      },
      subtle: {
        root: {
          bg: "bg.subtle",
          borderWidth: "thin",
          borderStyle: "solid",
          borderColor: "transparent",
        },
      },
    },
    size: {
      default: {
        root: {
          "--card-spacing": "{spacing.5}",
        },
      },
      sm: {
        root: {
          "--card-spacing": "{spacing.4}",
        },
        title: {
          fontSize: "sm",
        },
      },
      md: {
        root: {
          "--card-spacing": "{spacing.5}",
        },
      },
    },
  },
  defaultVariants: {
    variant: "elevated",
    size: "default",
  },
});
