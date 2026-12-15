import { useState } from "react";
import { Plus, X } from "lucide-react";
import { css } from "@styled-system/css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OscParamMeta } from "@/lib/osc";

export type OscParamAddressCardProps = {
  meta: OscParamMeta;
  /** このパラメータに割り当てられた送信先アドレス。空なら送信されない。 */
  addresses: string[];
  onAdd: (address: string) => void;
  onRemove: (address: string) => void;
};

// 1つのOSCパラメータについて、送信先アドレスの一覧と追加フォームを表示する。
// 入力中の文字列はカード内のローカル状態に閉じ込め、親の再描画を減らす。
export function OscParamAddressCard({ meta, addresses, onAdd, onRemove }: OscParamAddressCardProps) {
  const [draft, setDraft] = useState("");

  const handleAdd = () => {
    const trimmed = draft.trim();
    // 空入力と重複は黙って無視する。ここでエラー表示するほどの操作ではない。
    if (!trimmed || addresses.includes(trimmed)) return;
    onAdd(trimmed);
    setDraft("");
  };

  return (
    <div
      className={css({
        display: "flex",
        flexDirection: "column",
        gap: "2",
        rounded: "item",
        bg: "bg.subtle",
        px: "5",
        py: "4",
        borderWidth: "thin",
        borderStyle: "solid",
        borderColor: "border.subtle",
      })}
    >
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1",
        })}
      >
        <span className={css({ fontSize: "xs", fontWeight: "bold" })}>{meta.label}</span>
        {addresses.length > 0 && (
          <Badge variant="secondary" className={css({ h: "4", px: "1", fontSize: "2xs" })}>
            {addresses.length}件
          </Badge>
        )}
      </div>
      {addresses.length > 0 ? (
        <div className={css({ display: "flex", flexDirection: "column", gap: "1" })}>
          {addresses.map((address) => (
            <div key={address} className={css({ display: "flex", alignItems: "center", gap: "1" })}>
              <code
                className={css({
                  minW: "0",
                  wordBreak: "break-all",
                  fontFamily: "mono",
                  fontSize: "xs",
                  lineHeight: "relaxed",
                  color: "fg.muted",
                })}
              >
                {address}
              </code>
              <button
                type="button"
                onClick={() => onRemove(address)}
                className={css({
                  display: "inline-flex",
                  w: "4",
                  h: "4",
                  flexShrink: 0,
                  alignItems: "center",
                  justifyContent: "center",
                  rounded: "pill",
                  color: "fg.muted",
                  cursor: "pointer",
                  _hover: {
                    bg: "status.danger.bg",
                    color: "status.danger.fg",
                  },
                })}
                aria-label={`${address} を削除`}
              >
                <X className={css({ w: "2.5", h: "2.5" })} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className={css({ fontSize: "xs", color: "fg.muted" })}>アドレス未設定</p>
      )}
      <div className={css({ display: "flex", gap: "1" })}>
        <Input
          size="sm"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAdd();
          }}
          placeholder="/avatar/parameters/..."
          className={css({ h: "control.xs", fontSize: "xs" })}
        />
        <Button
          type="button"
          variant="default"
          size="xs"
          onClick={handleAdd}
          aria-label={`${meta.label} にアドレスを追加`}
        >
          <Plus className={css({ w: "3", h: "3" })} />
        </Button>
      </div>
    </div>
  );
}
