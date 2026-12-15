import type * as React from "react";
import { Toaster as Sonner } from "sonner";
import { token } from "@styled-system/tokens";

// shadcn の Toaster。標準の実装は next-themes に依存するが、
// このアプリはテーマ切り替えを持たないため CSS 変数だけで見た目を合わせる。
function Toaster({ ...props }: React.ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      className="toaster group"
      position="bottom-right"
      style={
        {
          "--normal-bg": token("colors.bg.panel"),
          "--normal-text": token("colors.fg"),
          "--normal-border": token("colors.border"),
        } as React.CSSProperties
      }
      {...props}
    />
  );
}

export { Toaster };
