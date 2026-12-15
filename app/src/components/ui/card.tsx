import * as React from "react";
import { card, type CardVariantProps } from "@styled-system/recipes";
import { cn } from "@/lib/utils";

const CardContext = React.createContext<ReturnType<typeof card>>(card());

function Card({
  className,
  variant = "elevated",
  size = "default",
  ...props
}: React.ComponentProps<"div"> & CardVariantProps) {
  const styles = card({ variant, size });
  return (
    <CardContext.Provider value={styles}>
      <div
        data-slot="card"
        data-size={size}
        className={cn(styles.root, className)}
        {...props}
      />
    </CardContext.Provider>
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-header"
      className={cn(styles.header, className)}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-title"
      className={cn(styles.title, className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-description"
      className={cn(styles.description, className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-action"
      className={cn(styles.action, className)}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-content"
      className={cn(styles.content, className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  const styles = React.useContext(CardContext);
  return (
    <div
      data-slot="card-footer"
      className={cn(styles.footer, className)}
      {...props}
    />
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
};
