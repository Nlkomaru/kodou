import { defineRecipe } from "@pandacss/dev";

export const separatorRecipe = defineRecipe({
  className: "separator",
  description: "Kodou divider separator",
  base: {
    flexShrink: 0,
    bg: "border.subtle",
    "&[data-orientation=horizontal]": {
      h: "1px",
      w: "full",
    },
    "&[data-orientation=vertical]": {
      w: "1px",
      alignSelf: "stretch",
    },
  },
  variants: {
    orientation: {
      horizontal: {
        h: "1px",
        w: "full",
      },
      vertical: {
        w: "1px",
        alignSelf: "stretch",
      },
    },
  },
  defaultVariants: {
    orientation: "horizontal",
  },
});
