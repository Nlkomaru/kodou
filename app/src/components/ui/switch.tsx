import * as React from "react";
import { Switch as SwitchPrimitive } from "radix-ui";
import { switchControl, type SwitchControlVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

function Switch({
  className,
  size = "default",
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root> & SwitchControlVariantProps) {
  const styles = switchControl({ size });
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(styles.root, className)}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={styles.thumb}
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
