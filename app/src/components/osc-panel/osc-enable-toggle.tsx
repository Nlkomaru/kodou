import { css } from "@styled-system/css";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export type OscEnableToggleProps = {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
};

// OSC送信のON/OFF。有効時は枠と背景で強調し、送信中であることを一目で分かるようにする。
export function OscEnableToggle({ checked, onCheckedChange }: OscEnableToggleProps) {
  return (
    <Label
      className={css({
        display: "flex",
        flexShrink: 0,
        alignItems: "center",
        gap: "2",
        rounded: "pill",
        borderWidth: "thin",
        borderStyle: "solid",
        px: "3",
        py: "1.5",
        fontSize: "sm",
        fontWeight: "bold",
        cursor: "pointer",
        transitionProperty: "background-color, border-color, color",
        transitionDuration: "fast",
        borderColor: checked ? "brand.border" : "border",
        bg: checked ? "brand.surface" : "bg.subtle",
        color: checked ? "fg" : "fg.muted",
      })}
    >
      <Switch checked={checked} onCheckedChange={(value) => onCheckedChange(value === true)} />
      送信を有効化
    </Label>
  );
}
