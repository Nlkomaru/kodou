import { defineRecipe } from "@pandacss/dev";

export const labelRecipe = defineRecipe({
  className: "label",
  description: "Kodou form label",
  base: {
    display: "flex",
    alignItems: "center",
    gap: "2",
    fontSize: "sm",
    lineHeight: "none",
    fontWeight: "medium",
    color: "fg.DEFAULT",
    userSelect: "none",
    "[data-disabled=true] &": {
      pointerEvents: "none",
      opacity: 0.5,
    },
  },
});
