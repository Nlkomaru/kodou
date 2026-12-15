import { useState } from "react";
import { Plus, Send, X } from "lucide-react";
import { css } from "@styled-system/css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SectionHeading } from "./section-heading";

export type OscTargetListProps = {
  /** 現在の送信先一覧（"IP:ポート" 形式）。 */
  targets: string[];
  /** バリデーションを通過した送信先だけが渡る。 */
  onAdd: (target: string) => void;
  onRemove: (target: string) => void;
};

// 入力値が "IP:ポート" 形式かどうかだけを見る素朴な検証。
// 到達性まではここでは判定できないため、書式の取り違えを弾くことに絞る。
function validateTarget(input: string, existing: string[]): string {
  const parts = input.split(":");
  if (parts.length !== 2 || parts[1] === "" || isNaN(Number(parts[1]))) {
    return "IP:ポート形式で入力してください（例: 127.0.0.1:9000）";
  }
  if (existing.includes(input)) return "この送信先は既に追加されています";
  return "";
}

// OSCの送信先一覧と追加フォーム。入力状態と検証はこの中で完結させる。
export function OscTargetList({ targets, onAdd, onRemove }: OscTargetListProps) {
  const [newTarget, setNewTarget] = useState("");
  const [error, setError] = useState("");

  const handleAdd = () => {
    const trimmed = newTarget.trim();
    if (!trimmed) return;
    const message = validateTarget(trimmed, targets);
    if (message) {
      setError(message);
      return;
    }
    setError("");
    onAdd(trimmed);
    setNewTarget("");
  };

  return (
    <section className={css({ display: "grid", gap: "2" })}>
      <SectionHeading icon={Send} label="送信先" count={targets.length} />
      {targets.length > 0 ? (
        <div className={css({ display: "flex", flexDirection: "column", gap: "1.5" })}>
          {targets.map((target) => (
            <div key={target} className={css({ display: "flex", alignItems: "center", gap: "1.5" })}>
              <Badge variant="secondary" className={css({ fontFamily: "mono", fontSize: "xs" })}>
                {target}
              </Badge>
              <button
                type="button"
                onClick={() => onRemove(target)}
                className={css({
                  display: "inline-flex",
                  w: "5",
                  h: "5",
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
                aria-label={`${target} を削除`}
              >
                <X className={css({ w: "3", h: "3" })} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className={css({ fontSize: "xs", color: "fg.muted" })}>送信先が設定されていません</p>
      )}
      <div className={css({ display: "flex", gap: "1.5" })}>
        <Input
          size="sm"
          value={newTarget}
          onChange={(e) => {
            setNewTarget(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAdd();
          }}
          placeholder="127.0.0.1:9000"
        />
        <Button type="button" variant="default" size="sm" onClick={handleAdd}>
          <Plus className={css({ w: "3", h: "3" })} />
          追加
        </Button>
      </div>
      {error && <p className={css({ fontSize: "xs", color: "status.danger.fg" })}>{error}</p>}
    </section>
  );
}
