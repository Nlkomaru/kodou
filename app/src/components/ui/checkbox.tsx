import * as React from "react";
import { Check } from "lucide-react";
import { css } from "@styled-system/css";
import { checkbox } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

function Checkbox({
  className,
  checked,
  onCheckedChange,
  disabled,
  ...props
}: Omit<React.ComponentProps<"button">, "onChange"> & {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked ?? false}
      data-state={checked ? "checked" : "unchecked"}
      disabled={disabled}
      data-slot="checkbox"
      onClick={() => onCheckedChange?.(!(checked ?? false))}
      className={cn(checkbox(), className)}
      {...props}
    >
      {checked ? <Check className={css({ w: "3", h: "3" })} strokeWidth={4} /> : null}
    </button>
  );
}

export { Checkbox };
