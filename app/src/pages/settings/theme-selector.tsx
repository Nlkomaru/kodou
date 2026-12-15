import { useAtom } from "jotai";
import { Button } from "@/components/ui/button";
import { type ThemePreference } from "@/lib/theme";
import { themePreferenceAtom } from "@/state/theme";

// 表示名はこの設定UIのために日本語で統一する。
const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "システム" },
  { value: "light", label: "ライト" },
  { value: "dark", label: "ダーク" },
];

export function ThemeSelector() {
  const [preference, setPreference] = useAtom(themePreferenceAtom);

  return (
    <div className="flex flex-col gap-2">
      <div role="radiogroup" aria-label="テーマ" className="flex flex-wrap gap-2">
        {THEME_OPTIONS.map((option) => {
          const selected = preference === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              variant={selected ? "default" : "outline"}
              size="sm"
              onClick={() => setPreference(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">システムを選ぶとOSの設定に追従します。</p>
    </div>
  );
}
