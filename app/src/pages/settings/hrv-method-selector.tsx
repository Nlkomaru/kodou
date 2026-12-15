import { useAtom } from "jotai";
import { css } from "@styled-system/css";
import { Button } from "@/components/ui/button";
import type { HrvAnalysisMethod } from "@/lib/hrv-frequency";
import { hrvAnalysisMethodAtom } from "@/state/hrv";

const HRV_METHOD_OPTIONS: {
  value: HrvAnalysisMethod;
  label: string;
  description: string;
}[] = [
  {
    value: "welch",
    label: "Welch 法（標準）",
    description:
      "4Hz線形補間とWelch法（FFT）で算出します。5秒超のRR途切れがある場合は連続60秒以上の区間だけで解析します。",
  },
  {
    value: "lomb-scargle",
    label: "Lomb–Scargle 法（欠損耐性）",
    description:
      "不等間隔のRR間隔へ直接正弦波を当てはめて算出します。光学式センサーなどで5秒超の途切れが混ざる場合でも補間なしで解析できます。",
  },
];

export function HrvMethodSelector() {
  const [method, setMethod] = useAtom(hrvAnalysisMethodAtom);
  const activeOption =
    HRV_METHOD_OPTIONS.find((option) => option.value === method) ?? HRV_METHOD_OPTIONS[0];

  return (
    <div className={css({ display: "flex", flexDirection: "column", gap: "2" })}>
      <div
        role="radiogroup"
        aria-label="HRV 解析手法"
        className={css({ display: "flex", flexWrap: "wrap", gap: "2" })}
      >
        {HRV_METHOD_OPTIONS.map((option) => {
          const selected = method === option.value;
          return (
            <Button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              variant={selected ? "default" : "outline"}
              size="sm"
              onClick={() => setMethod(option.value)}
            >
              {option.label}
            </Button>
          );
        })}
      </div>
      <p className={css({ fontSize: "xs", color: "fg.muted" })}>{activeOption.description}</p>
    </div>
  );
}
