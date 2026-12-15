import { alertRecipe } from "./alert";
import { badgeRecipe } from "./badge";
import { buttonRecipe } from "./button";
import { cardRecipe } from "./card";
import { checkboxRecipe } from "./checkbox";
import { dialogRecipe } from "./dialog";
import { inputRecipe } from "./input";
import { labelRecipe } from "./label";
import { selectRecipe } from "./select";
import { separatorRecipe } from "./separator";
import { switchRecipe } from "./switch";

export const recipes = {
  button: buttonRecipe,
  badge: badgeRecipe,
  input: inputRecipe,
  label: labelRecipe,
  checkbox: checkboxRecipe,
  separator: separatorRecipe,
};

export const slotRecipes = {
  card: cardRecipe,
  alert: alertRecipe,
  switchControl: switchRecipe,
  select: selectRecipe,
  dialog: dialogRecipe,
};
