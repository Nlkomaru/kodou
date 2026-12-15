import * as React from "react";
import { Slot } from "radix-ui";
import { badge, type BadgeVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

const badgeVariants = badge;

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  BadgeVariantProps & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badge({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
