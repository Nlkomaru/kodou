import type { SemanticTokens } from "@pandacss/types";

export const semanticRadii = {
  control: { value: "14px" },
  panel: { value: "24px" },
  item: { value: "14px" },
  pill: { value: "9999px" },
} satisfies NonNullable<SemanticTokens["radii"]>;
