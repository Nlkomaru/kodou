import { defineSlotRecipe } from "@pandacss/dev";
import { focusRingCompact } from "./shared/focus-ring";

export const dialogRecipe = defineSlotRecipe({
  className: "dialog",
  description: "Kodou modal dialog",
  slots: ["overlay", "content", "close", "header", "footer", "title", "description"],
  base: {
    overlay: {
      position: "fixed",
      inset: "0",
      zIndex: "modal",
      bg: "overlay.DEFAULT",
    },
    content: {
      position: "fixed",
      top: "50%",
      left: "50%",
      zIndex: "modal",
      display: "grid",
      w: "full",
      maxW: "calc(100% - 32px)",
      transform: "translate(-50%, -50%)",
      gap: "4",
      rounded: "panel",
      borderWidth: "thin",
      borderStyle: "solid",
      borderColor: "border.DEFAULT",
      bg: "bg.panel",
      color: "fg.DEFAULT",
      p: "6",
      boxShadow: "floating",
      sm: {
        maxW: "512px",
      },
    },
    close: {
      position: "absolute",
      top: "4",
      right: "4",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      rounded: "xs",
      opacity: 0.7,
      cursor: "pointer",
      color: "fg.muted",
      transitionProperty: "opacity, background-color, color",
      transitionDuration: "fast",
      _hover: {
        opacity: 1,
        color: "fg.DEFAULT",
      },
      ...focusRingCompact,
      _disabled: {
        pointerEvents: "none",
      },
      "& svg": {
        pointerEvents: "none",
        flexShrink: 0,
        width: "16px",
        height: "16px",
      },
    },
    header: {
      display: "flex",
      flexDirection: "column",
      gap: "2",
      textAlign: "center",
      sm: {
        textAlign: "left",
      },
    },
    footer: {
      display: "flex",
      flexDirection: "column-reverse",
      gap: "2",
      sm: {
        flexDirection: "row",
        justifyContent: "flex-end",
      },
    },
    title: {
      fontFamily: "display",
      fontSize: "lg",
      lineHeight: "none",
      fontWeight: "semibold",
      color: "fg.DEFAULT",
    },
    description: {
      fontSize: "sm",
      color: "fg.muted",
    },
  },
});
