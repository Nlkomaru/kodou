import * as React from "react";
import { Slot } from "radix-ui";
import { button, type ButtonVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

const buttonVariants = button;

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  ButtonVariantProps & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(button({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
