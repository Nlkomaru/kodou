import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatTime } from "@/lib/heart-rate";
import type {
  HrvConfidence,
  HrvFrequencyAnalysis,
  HrvTimelinePoint,
  PsdPoint,
} from "@/lib/hrv-frequency";
import { cn } from "@/lib/utils";

export type HrvAnalysisPanelProps = {
  analysis: HrvFrequencyAnalysis;
  timeline?: HrvTimelinePoint[];
  title?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
};

// 信頼度バッジの表示ラベルとテーマ対応スタイル
const CONFIDENCE_BADGE_MAP: Record<
  HrvConfidence,
  { label: string; variant: "secondary" | "outline" | "default"; className?: string }
> = {
  insufficient: {
    label: "収集中",
    variant: "secondary",
  },
  low: {
    label: "暫定",
    variant: "outline",
    className:
      "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300",
  },
  medium: {
    label: "標準",
    variant: "outline",
    className:
      "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:border-sky-400/40 dark:bg-sky-400/15 dark:text-sky-300",
  },
  high: {
    label: "高精度",
    variant: "outline",
    className:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/40 dark:bg-emerald-400/15 dark:text-emerald-300",
  },
};

const MIN_DURATION_SEC = 60;
const RECOMMENDED_DURATION_SEC = 300;

// PSDグラフのSVG座標系定義
const PSD_WIDTH = 720;
const PSD_HEIGHT = 170;
const PSD_PADDING = { top: 14, right: 20, bottom: 26, left: 46 };
const PSD_PLOT_WIDTH = PSD_WIDTH - PSD_PADDING.left - PSD_PADDING.right;
const PSD_PLOT_HEIGHT = PSD_HEIGHT - PSD_PADDING.top - PSD_PADDING.bottom;
const PSD_BASELINE_Y = PSD_HEIGHT - PSD_PADDING.bottom;
const PSD_MAX_FREQ_HZ = 0.5;
const PSD_TICKS_HZ = [0.04, 0.15, 0.4] as const;

// 周波数帯域の定義（Task Force 1996 基準）
const PSD_BANDS = [
  {
    key: "vlf",
    label: "VLF (0.0033–0.04 Hz)",
    fromHz: 0.0033,
    toHz: 0.04,
    rectClass: "fill-stone-500/12 dark:fill-stone-400/15",
    dotClass: "bg-stone-400 dark:bg-stone-500",
  },
  {
    key: "lf",
    label: "LF (0.04–0.15 Hz)",
    fromHz: 0.04,
    toHz: 0.15,
    rectClass: "fill-amber-500/15 dark:fill-amber-400/18",
    dotClass: "bg-amber-500 dark:bg-amber-400",
  },
  {
    key: "hf",
    label: "HF (0.15–0.40 Hz)",
    fromHz: 0.15,
    toHz: 0.4,
    rectClass: "fill-sky-500/15 dark:fill-sky-400/18",
    dotClass: "bg-sky-500 dark:bg-sky-400",
  },
] as const;

// LF/HF タイムライングラフのSVG座標系定義
const TIMELINE_WIDTH = 720;
const TIMELINE_HEIGHT = 130;
const TIMELINE_PADDING = { top: 14, right: 20, bottom: 24, left: 46 };
const TIMELINE_PLOT_WIDTH = TIMELINE_WIDTH - TIMELINE_PADDING.left - TIMELINE_PADDING.right;
const TIMELINE_PLOT_HEIGHT = TIMELINE_HEIGHT - TIMELINE_PADDING.top - TIMELINE_PADDING.bottom;
const TIMELINE_BASELINE_Y = TIMELINE_HEIGHT - TIMELINE_PADDING.bottom;

function formatNumber(value: number | null, decimals = 2): string {
  if (value == null || !Number.isFinite(value)) return "--";
  return value.toFixed(decimals);
}

// 折れ線座標をCatmull-Romスプライン相当の3次ベジェ曲線に変換する
function buildSmoothPath(coords: [number, number][]): string {
  if (coords.length === 0) return "";
  if (coords.length === 1) return `M ${coords[0][0].toFixed(2)} ${coords[0][1].toFixed(2)}`;

  let path = `M ${coords[0][0].toFixed(2)} ${coords[0][1].toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const prev = coords[i - 1] ?? coords[i];
    const curr = coords[i];
    const next = coords[i + 1];
    const afterNext = coords[i + 2] ?? next;

    const cp1x = curr[0] + (next[0] - prev[0]) / 6;
    const cp1y = curr[1] + (next[1] - prev[1]) / 6;
    const cp2x = next[0] - (afterNext[0] - curr[0]) / 6;
    const cp2y = next[1] - (afterNext[1] - curr[1]) / 6;

    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${next[0].toFixed(2)} ${next[1].toFixed(2)}`;
  }
  return path;
}

function formatAxisPower(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  if (value >= 100) return Math.round(value).toString();
  if (value >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

type PsdChartProps = {
  psd: PsdPoint[];
};

// パワースペクトル密度（PSD）のSVGチャート
function PsdChart({ psd }: PsdChartProps) {
  const gradientId = useId();
  const clipId = useId();

  // 0.00〜0.50 Hzの範囲に絞って描画する
  const visiblePoints = psd.filter((pt) => pt.freqHz >= 0 && pt.freqHz <= PSD_MAX_FREQ_HZ);
  const rawMaxPower = visiblePoints.reduce((max, pt) => (pt.power > max ? pt.power : max), 0);
  const maxPower = rawMaxPower > 0 ? rawMaxPower * 1.1 : 1;

  const xForFreq = (freqHz: number) =>
    PSD_PADDING.left + (Math.min(PSD_MAX_FREQ_HZ, Math.max(0, freqHz)) / PSD_MAX_FREQ_HZ) * PSD_PLOT_WIDTH;
  const yForPower = (power: number) =>
    PSD_BASELINE_Y - (Math.min(maxPower, Math.max(0, power)) / maxPower) * PSD_PLOT_HEIGHT;

  const coords: [number, number][] = visiblePoints.map((pt) => [
    xForFreq(pt.freqHz),
    yForPower(pt.power),
  ]);
  const linePath = buildSmoothPath(coords);
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1][0].toFixed(2)} ${PSD_BASELINE_Y.toFixed(2)} L ${coords[0][0].toFixed(2)} ${PSD_BASELINE_Y.toFixed(2)} Z`
      : "";

  const yTicks = [0, maxPower / 2, maxPower];

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-secondary-foreground">
          パワースペクトル密度 (PSD)
        </span>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          {PSD_BANDS.map((band) => (
            <span key={band.key} className="inline-flex items-center gap-1.5">
              <span className={cn("inline-block size-2 rounded-full", band.dotClass)} aria-hidden="true" />
              {band.label}
            </span>
          ))}
        </div>
      </div>

      <svg
        className="block h-auto w-full"
        viewBox={`0 0 ${PSD_WIDTH} ${PSD_HEIGHT}`}
        role="img"
        aria-label="HRVパワースペクトル密度グラフ (0.00 - 0.50 Hz)"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" className="[stop-color:var(--primary)]" stopOpacity="0.32" />
            <stop offset="100%" className="[stop-color:var(--primary)]" stopOpacity="0.02" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect
              x={PSD_PADDING.left}
              y={PSD_PADDING.top}
              width={PSD_PLOT_WIDTH}
              height={PSD_PLOT_HEIGHT}
            />
          </clipPath>
        </defs>

        {/* 周波数帯域ごとの背景シェーディング */}
        {PSD_BANDS.map((band) => {
          const x1 = xForFreq(band.fromHz);
          const x2 = xForFreq(band.toHz);
          return (
            <rect
              key={band.key}
              x={x1}
              y={PSD_PADDING.top}
              width={Math.max(0, x2 - x1)}
              height={PSD_PLOT_HEIGHT}
              className={band.rectClass}
            />
          );
        })}

        {/* 水平グリッド線とY軸ラベル */}
        {yTicks.map((val, idx) => {
          const y = yForPower(val);
          return (
            <g key={idx}>
              <line
                x1={PSD_PADDING.left}
                x2={PSD_WIDTH - PSD_PADDING.right}
                y1={y}
                y2={y}
                className="stroke-border/60"
                strokeWidth="0.7"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
              />
              <text
                x={PSD_PADDING.left - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-muted-foreground text-[9px] tabular-nums"
              >
                {formatAxisPower(val)}
              </text>
            </g>
          );
        })}

        {/* 帯域境界の垂直ガイド線とX軸目盛り（0.04, 0.15, 0.40 Hz） */}
        {PSD_TICKS_HZ.map((freq) => {
          const x = xForFreq(freq);
          return (
            <g key={freq}>
              <line
                x1={x}
                x2={x}
                y1={PSD_PADDING.top}
                y2={PSD_BASELINE_Y}
                className="stroke-border"
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />
              <text
                x={x}
                y={PSD_BASELINE_Y + 15}
                textAnchor="middle"
                className="fill-muted-foreground text-[10px] tabular-nums"
              >
                {freq.toFixed(2)} Hz
              </text>
            </g>
          );
        })}

        {/* 0.00 Hz と 0.50 Hz の端点ラベル */}
        <text
          x={PSD_PADDING.left}
          y={PSD_BASELINE_Y + 15}
          textAnchor="start"
          className="fill-muted-foreground text-[10px] tabular-nums"
        >
          0.00
        </text>
        <text
          x={PSD_WIDTH - PSD_PADDING.right}
          y={PSD_BASELINE_Y + 15}
          textAnchor="end"
          className="fill-muted-foreground text-[10px] tabular-nums"
        >
          0.50 Hz
        </text>

        {/* PSD曲線と塗りつぶし */}
        {coords.length >= 2 && (
          <g clipPath={`url(#${clipId})`}>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
              d={linePath}
              className="fill-none stroke-primary"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

type TimelineChartProps = {
  timeline: HrvTimelinePoint[];
};

// 長時間記録時のLF/HF比の推移を表示するSVG折れ線チャート
function LfHfTimelineChart({ timeline }: TimelineChartProps) {
  const startMs = timeline[0].timestampMs;
  const endMs = timeline[timeline.length - 1].timestampMs;
  const spanMs = Math.max(1, endMs - startMs);

  const rawMaxRatio = timeline.reduce((max, pt) => (pt.lfHfRatio > max ? pt.lfHfRatio : max), 0);
  const maxRatio = Math.max(2, rawMaxRatio * 1.15);

  const xForTime = (timestampMs: number) =>
    TIMELINE_PADDING.left + ((timestampMs - startMs) / spanMs) * TIMELINE_PLOT_WIDTH;
  const yForRatio = (ratio: number) =>
    TIMELINE_BASELINE_Y - (Math.min(maxRatio, Math.max(0, ratio)) / maxRatio) * TIMELINE_PLOT_HEIGHT;

  const polylinePoints = timeline
    .map((pt) => `${xForTime(pt.timestampMs).toFixed(2)},${yForRatio(pt.lfHfRatio).toFixed(2)}`)
    .join(" ");

  const yTicks = [0, maxRatio / 2, maxRatio];
  const midMs = startMs + spanMs / 2;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-secondary-foreground">
          LF / HF 推移タイムライン
        </span>
        <span className="text-[11px] text-muted-foreground">
          {timeline.length} 区間（5分窓 / 1分ステップ）
        </span>
      </div>

      <svg
        className="block h-auto w-full"
        viewBox={`0 0 ${TIMELINE_WIDTH} ${TIMELINE_HEIGHT}`}
        role="img"
        aria-label="LF/HF比の時系列推移グラフ"
      >
        {yTicks.map((val, idx) => {
          const y = yForRatio(val);
          return (
            <g key={idx}>
              <line
                x1={TIMELINE_PADDING.left}
                x2={TIMELINE_WIDTH - TIMELINE_PADDING.right}
                y1={y}
                y2={y}
                className="stroke-border/60"
                strokeWidth="0.7"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
              />
              <text
                x={TIMELINE_PADDING.left - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-muted-foreground text-[9px] tabular-nums"
              >
                {val.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* 均衡ライン (LF/HF = 1.0) */}
        {maxRatio > 1.0 && (
          <line
            x1={TIMELINE_PADDING.left}
            x2={TIMELINE_WIDTH - TIMELINE_PADDING.right}
            y1={yForRatio(1.0)}
            y2={yForRatio(1.0)}
            className="stroke-amber-500/45 dark:stroke-amber-400/45"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        )}

        <polyline
          fill="none"
          points={polylinePoints}
          className="stroke-primary"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {timeline.map((pt) => (
          <circle
            key={pt.timestampMs}
            cx={xForTime(pt.timestampMs)}
            cy={yForRatio(pt.lfHfRatio)}
            r="2.6"
            className="fill-primary"
          />
        ))}

        {/* X軸の開始・中間・終了時刻 */}
        <text
          x={TIMELINE_PADDING.left}
          y={TIMELINE_BASELINE_Y + 14}
          textAnchor="start"
          className="fill-muted-foreground text-[10px] tabular-nums"
        >
          {formatTime(startMs)}
        </text>
        {timeline.length >= 3 && (
          <text
            x={TIMELINE_PADDING.left + TIMELINE_PLOT_WIDTH / 2}
            y={TIMELINE_BASELINE_Y + 14}
            textAnchor="middle"
            className="fill-muted-foreground text-[10px] tabular-nums"
          >
            {formatTime(midMs)}
          </text>
        )}
        <text
          x={TIMELINE_WIDTH - TIMELINE_PADDING.right}
          y={TIMELINE_BASELINE_Y + 14}
          textAnchor="end"
          className="fill-muted-foreground text-[10px] tabular-nums"
        >
          {formatTime(endMs)}
        </text>
      </svg>
    </div>
  );
}

type MetricTileProps = {
  label: string;
  value: string;
  subValue?: string | null;
};

function MetricTile({ label, value, subValue }: MetricTileProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-lg bg-muted/45 px-3 py-2.5">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex items-baseline gap-1.5">
        <span className="text-base font-semibold tabular-nums text-foreground">{value}</span>
        {subValue && (
          <span className="text-xs tabular-nums text-secondary-foreground">{subValue}</span>
        )}
      </div>
    </div>
  );
}

/**
 * HRV周波数領域解析（VLF / LF / HF）の結果とPSD・推移チャートを表示するパネル。
 */
export function HrvAnalysisPanel({
  analysis,
  timeline,
  title = "HRV 周波数解析 (LF / HF)",
  collapsible = true,
  defaultExpanded = true,
}: HrvAnalysisPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isExpanded = collapsible ? expanded : true;
  const badge = CONFIDENCE_BADGE_MAP[analysis.confidence];
  const collectedSec = Math.round(analysis.durationSec);
  const progressPercent = Math.min(100, Math.max(0, (analysis.durationSec / MIN_DURATION_SEC) * 100));

  const headerContent = (
    <div className="flex w-full items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {collapsible && (
          <ChevronDown
            className={cn(
              "size-5 shrink-0 text-muted-foreground transition-transform",
              !isExpanded && "-rotate-90",
            )}
            aria-hidden="true"
          />
        )}
        <span className="truncate text-lg font-semibold text-foreground">{title}</span>
        <Badge variant={badge.variant} className={badge.className}>
          {badge.label}
        </Badge>
      </div>
      <div className="flex shrink-0 items-baseline gap-1.5">
        <span className="text-xs text-muted-foreground">LF/HF</span>
        <span className="text-lg font-bold tabular-nums text-primary">
          {analysis.lfHfRatio != null ? analysis.lfHfRatio.toFixed(2) : "--"}
        </span>
      </div>
    </div>
  );

  return (
    <Card className="min-w-0 shadow-none">
      <CardContent className="flex flex-col gap-4">
        {collapsible ? (
          <Button
            type="button"
            variant="ghost"
            className="h-auto w-full justify-between px-0 py-0 hover:bg-transparent"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
          >
            {headerContent}
          </Button>
        ) : (
          headerContent
        )}

        {isExpanded && analysis.confidence === "insufficient" && (
          <div className="flex flex-col gap-2.5 rounded-lg bg-muted/40 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-secondary-foreground">
                周波数解析に必要なRR間隔データを収集中です
              </span>
              <span className="font-medium tabular-nums text-foreground">
                {collectedSec} / {MIN_DURATION_SEC} 秒
              </span>
            </div>
            <div
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={Math.min(collectedSec, MIN_DURATION_SEC)}
              aria-valuemin={0}
              aria-valuemax={MIN_DURATION_SEC}
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              最低 {MIN_DURATION_SEC} 秒から暫定表示を開始します（安定した周波数解析には{" "}
              {RECOMMENDED_DURATION_SEC / 60} 分以上の計測を推奨）。
            </p>
          </div>
        )}

        {isExpanded && analysis.confidence !== "insufficient" && (
          <div className="flex flex-col gap-4">
            {/* 主要指標グリッド */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <MetricTile
                label="LF / HF"
                value={formatNumber(analysis.lfHfRatio, 2)}
              />
              <MetricTile
                label="LF (ms²)"
                value={formatNumber(analysis.lfPower, 2)}
                subValue={analysis.lfNu != null ? `(${analysis.lfNu.toFixed(1)}%)` : null}
              />
              <MetricTile
                label="HF (ms²)"
                value={formatNumber(analysis.hfPower, 2)}
                subValue={analysis.hfNu != null ? `(${analysis.hfNu.toFixed(1)}%)` : null}
              />
              <MetricTile
                label="VLF (ms²)"
                value={formatNumber(analysis.vlfPower, 2)}
                subValue={analysis.vlfPower == null ? "180秒〜" : null}
              />
              <MetricTile
                label="Total Power (ms²)"
                value={formatNumber(analysis.totalPower, 2)}
              />
              <MetricTile
                label="pNN50 (%)"
                value={analysis.pnn50 != null ? `${analysis.pnn50.toFixed(1)}%` : "--"}
              />
            </div>

            {/* PSD チャート */}
            {analysis.psd.length > 0 && <PsdChart psd={analysis.psd} />}

            {/* 長時間計測時の LF/HF 推移チャート */}
            {timeline && timeline.length >= 2 && <LfHfTimelineChart timeline={timeline} />}

            {/* 解析メタ情報フッター */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
              <span>
                解析時間: {Math.round(analysis.durationSec)} 秒 ・ 有効拍数: {analysis.validBeats} 拍
              </span>
              <span>アーチファクト補正率: {(analysis.artifactRatio * 100).toFixed(1)}%</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
