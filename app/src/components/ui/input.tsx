import * as React from "react";
import { input, type InputVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

function Input({
  className,
  type,
  size,
  ...props
}: Omit<React.ComponentProps<"input">, "size"> & InputVariantProps) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(input({ size }), className)}
      {...props}
    />
  );
}

export { Input };
