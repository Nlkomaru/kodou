import * as React from "react";
import { alert, type AlertVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

const AlertContext = React.createContext<ReturnType<typeof alert>>(alert());

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & AlertVariantProps) {
  const styles = alert({ variant });
  return (
    <AlertContext.Provider value={styles}>
      <div
        data-slot="alert"
        role="alert"
        className={cn(styles.root, className)}
        {...props}
      />
    </AlertContext.Provider>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(AlertContext);
  return (
    <div
      data-slot="alert-title"
      className={cn(styles.title, className)}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const styles = React.useContext(AlertContext);
  return (
    <div
      data-slot="alert-description"
      className={cn(styles.description, className)}
      {...props}
    />
  );
}

function AlertAction({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(AlertContext);
  return (
    <div
      data-slot="alert-action"
      className={cn(styles.action, className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, AlertAction };
