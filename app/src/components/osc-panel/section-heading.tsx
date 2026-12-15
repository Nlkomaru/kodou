import type { LucideIcon } from "lucide-react";
import { css } from "@styled-system/css";
import { Badge } from "@/components/ui/badge";

export type SectionHeadingProps = {
  icon: LucideIcon;
  label: string;
  /** 件数バッジ。undefined なら表示しない。 */
  count?: number;
};

// OSC設定の各セクションの見出し。アイコン＋ラベルで統一し、必要なら件数バッジを添える。
export function SectionHeading({ icon: Icon, label, count }: SectionHeadingProps) {
  return (
    <div
      className={css({
        display: "flex",
        alignItems: "center",
        gap: "1.5",
        fontSize: "xs",
        fontWeight: "bold",
        color: "fg.muted",
      })}
    >
      <Icon className={css({ w: "3.5", h: "3.5" })} aria-hidden="true" />
      {label}
      {count !== undefined && (
        <Badge
          variant="secondary"
          className={css({
            h: "4",
            px: "1.5",
            fontSize: "2xs",
            fontWeight: "semibold",
          })}
        >
          {count}件
        </Badge>
      )}
    </div>
  );
}
