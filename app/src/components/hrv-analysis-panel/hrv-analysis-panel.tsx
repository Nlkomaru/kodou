import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { css, cx } from "@styled-system/css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatTime } from "@/lib/heart-rate";
import {
  HRV_MIN_DURATION_SEC,
  HRV_MIN_VALID_BEATS,
  type HrvAnalysisMethod,
  type HrvConfidence,
  type HrvFrequencyAnalysis,
  type HrvTimelinePoint,
  type PsdPoint,
} from "@/lib/hrv-frequency";

const METHOD_LABEL_MAP: Record<HrvAnalysisMethod, string> = {
  welch: "Welch 法",
  "lomb-scargle": "Lomb–Scargle 法",
};

export type HrvAnalysisPanelProps = {
  analysis: HrvFrequencyAnalysis;
  timeline?: HrvTimelinePoint[];
  title?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  /** リアルタイム計測中かどうか（収集中プログレスバーの連続補間に使用） */
  isLive?: boolean;
};

// 信頼度バッジの表示ラベルとテーマ対応スタイル
const CONFIDENCE_BADGE_MAP: Record<
  HrvConfidence,
  { label: string; variant: "secondary" | "warning" | "info" | "success" }
> = {
  insufficient: {
    label: "収集中",
    variant: "secondary",
  },
  low: {
    label: "暫定",
    variant: "warning",
  },
  medium: {
    label: "標準",
    variant: "info",
  },
  high: {
    label: "高精度",
    variant: "success",
  },
};

const RECOMMENDED_DURATION_SEC = 300;
const PROGRESS_MAX_EXTRAPOLATION_SEC = 1.5;

// PSDグラフのSVG座標系定義
const PSD_WIDTH = 720;
const PSD_HEIGHT = 170;
const PSD_PADDING = { top: 14, right: 0, bottom: 26, left: 0 };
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
    rectClass: css({ fill: "chart.vlf" }),
    rectOpacity: 0.14,
    dotClass: css({ bg: "chart.vlf" }),
  },
  {
    key: "lf",
    label: "LF (0.04–0.15 Hz)",
    fromHz: 0.04,
    toHz: 0.15,
    rectClass: css({ fill: "chart.lf" }),
    rectOpacity: 0.16,
    dotClass: css({ bg: "chart.lf" }),
  },
  {
    key: "hf",
    label: "HF (0.15–0.40 Hz)",
    fromHz: 0.15,
    toHz: 0.4,
    rectClass: css({ fill: "chart.hf" }),
    rectOpacity: 0.16,
    dotClass: css({ bg: "chart.hf" }),
  },
] as const;

// LF/HF タイムライングラフのSVG座標系定義
const TIMELINE_WIDTH = 720;
const TIMELINE_HEIGHT = 130;
const TIMELINE_PADDING = { top: 14, right: 0, bottom: 24, left: 0 };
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
    <div className={css({ display: "flex", flexDirection: "column", gap: "2" })}>
      <div
        className={css({
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "2",
        })}
      >
        <span className={css({ fontSize: "xs", fontWeight: "medium", color: "fg.secondary" })}>
          パワースペクトル密度 (PSD)
        </span>
        <div
          className={css({
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: "3",
            fontSize: "2xs",
            color: "fg.muted",
          })}
        >
          {PSD_BANDS.map((band) => (
            <span
              key={band.key}
              className={css({ display: "inline-flex", alignItems: "center", gap: "1.5" })}
            >
              <span
                className={cx(
                  css({ display: "inline-block", w: "8px", h: "8px", rounded: "pill" }),
                  band.dotClass,
                )}
                aria-hidden="true"
              />
              {band.label}
            </span>
          ))}
        </div>
      </div>

      <svg
        className={css({ display: "block", h: "auto", w: "full" })}
        viewBox={`0 0 ${PSD_WIDTH} ${PSD_HEIGHT}`}
        role="img"
        aria-label="HRVパワースペクトル密度グラフ (0.00 - 0.50 Hz)"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop
              offset="0%"
              style={{ stopColor: "var(--kdu-colors-brand-solid, #D43148)" }}
              stopOpacity="0.32"
            />
            <stop
              offset="100%"
              style={{ stopColor: "var(--kdu-colors-brand-solid, #D43148)" }}
              stopOpacity="0.02"
            />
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
              fillOpacity={band.rectOpacity}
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
                className={css({ stroke: "border.subtle" })}
                strokeWidth="0.7"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
              />
              <text
                x={4}
                y={y - 3}
                textAnchor="start"
                className={css({
                  fill: "fg.muted",
                  fontSize: "9px",
                  fontFamily: "mono",
                  fontVariantNumeric: "tabular-nums",
                })}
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
                className={css({ stroke: "border.DEFAULT" })}
                strokeWidth="0.8"
                strokeDasharray="2 3"
              />
              <text
                x={x}
                y={PSD_BASELINE_Y + 15}
                textAnchor="middle"
                className={css({
                  fill: "fg.muted",
                  fontSize: "10px",
                  fontFamily: "mono",
                  fontVariantNumeric: "tabular-nums",
                })}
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
          className={css({
            fill: "fg.muted",
            fontSize: "10px",
            fontFamily: "mono",
            fontVariantNumeric: "tabular-nums",
          })}
        >
          0.00
        </text>
        <text
          x={PSD_WIDTH - PSD_PADDING.right}
          y={PSD_BASELINE_Y + 15}
          textAnchor="end"
          className={css({
            fill: "fg.muted",
            fontSize: "10px",
            fontFamily: "mono",
            fontVariantNumeric: "tabular-nums",
          })}
        >
          0.50 Hz
        </text>

        {/* PSD曲線と塗りつぶし */}
        {coords.length >= 2 && (
          <g clipPath={`url(#${clipId})`}>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
              d={linePath}
              className={css({ fill: "none", stroke: "brand.solid" })}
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
    <div className={css({ display: "flex", flexDirection: "column", gap: "2" })}>
      <div className={css({ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2" })}>
        <span className={css({ fontSize: "xs", fontWeight: "medium", color: "fg.secondary" })}>
          LF / HF 推移タイムライン
        </span>
        <span className={css({ fontSize: "2xs", color: "fg.muted" })}>
          {timeline.length} 区間（5分窓 / 1分ステップ）
        </span>
      </div>

      <svg
        className={css({ display: "block", h: "auto", w: "full" })}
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
                className={css({ stroke: "border.subtle" })}
                strokeWidth="0.7"
                strokeDasharray={idx === 0 ? undefined : "3 3"}
              />
              <text
                x={4}
                y={y - 3}
                textAnchor="start"
                className={css({
                  fill: "fg.muted",
                  fontSize: "9px",
                  fontFamily: "mono",
                  fontVariantNumeric: "tabular-nums",
                })}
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
            className={css({ stroke: "chart.lf" })}
            strokeOpacity="0.55"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        )}

        <polyline
          fill="none"
          points={polylinePoints}
          className={css({ stroke: "brand.solid" })}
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
            className={css({ fill: "brand.solid" })}
          />
        ))}

        {/* X軸の開始・中間・終了時刻 */}
        <text
          x={TIMELINE_PADDING.left}
          y={TIMELINE_BASELINE_Y + 14}
          textAnchor="start"
          className={css({
            fill: "fg.muted",
            fontSize: "10px",
            fontFamily: "mono",
            fontVariantNumeric: "tabular-nums",
          })}
        >
          {formatTime(startMs)}
        </text>
        {timeline.length >= 3 && (
          <text
            x={TIMELINE_PADDING.left + TIMELINE_PLOT_WIDTH / 2}
            y={TIMELINE_BASELINE_Y + 14}
            textAnchor="middle"
            className={css({
              fill: "fg.muted",
              fontSize: "10px",
              fontFamily: "mono",
              fontVariantNumeric: "tabular-nums",
            })}
          >
            {formatTime(midMs)}
          </text>
        )}
        <text
          x={TIMELINE_WIDTH - TIMELINE_PADDING.right}
          y={TIMELINE_BASELINE_Y + 14}
          textAnchor="end"
          className={css({
            fill: "fg.muted",
            fontSize: "10px",
            fontFamily: "mono",
            fontVariantNumeric: "tabular-nums",
          })}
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
    <div
      className={css({
        display: "flex",
        minW: "0",
        flexDirection: "column",
        gap: "0.5",
        rounded: "item",
        bg: "bg.subtle",
        px: "3",
        py: "2.5",
      })}
    >
      <span className={css({ fontSize: "xs", color: "fg.muted" })}>{label}</span>
      <div className={css({ display: "flex", alignItems: "baseline", gap: "1.5" })}>
        <span
          className={css({
            fontFamily: "mono",
            fontSize: "md",
            fontWeight: "semibold",
            fontVariantNumeric: "tabular-nums",
            color: "fg.DEFAULT",
          })}
        >
          {value}
        </span>
        {subValue && (
          <span
            className={css({
              fontFamily: "mono",
              fontSize: "xs",
              fontVariantNumeric: "tabular-nums",
              color: "fg.secondary",
            })}
          >
            {subValue}
          </span>
        )}
      </div>
    </div>
  );
}

function formatCollectingCopy(
  reason: HrvFrequencyAnalysis["insufficientReason"],
  isLive: boolean,
  collectedSec: number,
  method: HrvAnalysisMethod,
): { heading: string; description: string } {
  const recommendedMin = RECOMMENDED_DURATION_SEC / 60;

  if (reason === "gap_interrupted") {
    if (method === "lomb-scargle") {
      return {
        heading: "有効なRR間隔データが不足しています",
        description: isLive
          ? "途切れが長いため有効なRR間隔が足りません。計測を続けるとデータが揃い次第解析を開始します。"
          : "途切れが長いため有効なRR間隔が不足しており、周波数解析を実行できません。",
      };
    }
    if (isLive) {
      return {
        heading: "RR間隔が途切れたため、連続データを再収集中です",
        description: `5秒を超えるRR間隔の途切れがあったため再計測しています。途切れなく ${HRV_MIN_DURATION_SEC} 秒揃うと暫定表示を開始します（安定した周波数解析には ${recommendedMin} 分以上の計測を推奨）。`,
      };
    }
    return {
      heading: `連続 ${HRV_MIN_DURATION_SEC} 秒以上のRR間隔区間が不足しています`,
      description: `5秒を超えるRR間隔の途切れにより連続区間が分割されています（最長連続区間: ${collectedSec} 秒 / 最低 ${HRV_MIN_DURATION_SEC} 秒必要）。`,
    };
  }

  if (reason === "few_beats") {
    return {
      heading: "周波数解析に必要なRR間隔データを収集中です",
      description: `最低 ${HRV_MIN_DURATION_SEC} 秒かつ ${HRV_MIN_VALID_BEATS} 拍以上の有効データから暫定表示を開始します（安定した周波数解析には ${recommendedMin} 分以上の計測を推奨）。`,
    };
  }

  if (method === "lomb-scargle") {
    return {
      heading: "周波数解析に必要なRR間隔データを収集中です",
      description: `最低 ${HRV_MIN_DURATION_SEC} 秒のRR間隔データから暫定表示を開始します（5秒超の途切れがあっても補間なしで解析・安定した周波数解析には ${recommendedMin} 分以上の計測を推奨）。`,
    };
  }

  return {
    heading: "周波数解析に必要なRR間隔データを収集中です",
    description: `途切れなく最低 ${HRV_MIN_DURATION_SEC} 秒揃うと暫定表示を開始します（安定した周波数解析には ${recommendedMin} 分以上の計測を推奨）。`,
  };
}

function progressPercentToTransform(percent: number): string {
  const clamped = Math.min(100, Math.max(0, percent));
  return `translateX(${(clamped - 100).toFixed(3)}%)`;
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
  isLive = false,
}: HrvAnalysisPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isExpanded = collapsible ? expanded : true;
  const badge = CONFIDENCE_BADGE_MAP[analysis.confidence];

  const isBeatShortage = analysis.insufficientReason === "few_beats";
  const rawProgressSec =
    analysis.method === "lomb-scargle"
      ? analysis.durationSec
      : isLive
        ? analysis.continuousDurationSec
        : analysis.longestContinuousDurationSec;
  const targetSec = Math.min(HRV_MIN_DURATION_SEC - 0.1, Math.max(0, rawProgressSec));
  const collectedSec = Math.min(HRV_MIN_DURATION_SEC - 1, Math.floor(rawProgressSec));

  const collectedLabel = isBeatShortage
    ? `${Math.min(analysis.validBeats, HRV_MIN_VALID_BEATS - 1)} / ${HRV_MIN_VALID_BEATS} 拍`
    : `${collectedSec} / ${HRV_MIN_DURATION_SEC} 秒`;
  const staticPercent = isBeatShortage
    ? Math.min(
        ((HRV_MIN_VALID_BEATS - 1) / HRV_MIN_VALID_BEATS) * 100,
        Math.max(0, (analysis.validBeats / HRV_MIN_VALID_BEATS) * 100),
      )
    : Math.min(99.8, Math.max(0, (targetSec / HRV_MIN_DURATION_SEC) * 100));
  const ariaNow = isBeatShortage
    ? Math.min(analysis.validBeats, HRV_MIN_VALID_BEATS - 1)
    : collectedSec;
  const ariaMax = isBeatShortage ? HRV_MIN_VALID_BEATS : HRV_MIN_DURATION_SEC;

  const collectingCopy = formatCollectingCopy(
    analysis.insufficientReason,
    isLive,
    collectedSec,
    analysis.method,
  );

  const prefersReducedMotion =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const animateSmoothly =
    isLive &&
    isExpanded &&
    analysis.confidence === "insufficient" &&
    analysis.validBeats > 0 &&
    !isBeatShortage &&
    !prefersReducedMotion;

  const progressBarRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef({ baseSec: targetSec, updatedAt: performance.now() });
  const visualSecRef = useRef(targetSec);

  // 新しいサンプル到着時に補間の基準点を更新する（ギャップ発生によるリセット時は即時追従）
  useEffect(() => {
    const prevBase = anchorRef.current.baseSec;
    anchorRef.current = { baseSec: targetSec, updatedAt: performance.now() };
    if (targetSec < prevBase - 1) {
      visualSecRef.current = targetSec;
    }
  }, [targetSec, analysis.validBeats, analysis.durationSec]);

  // 初回ペイント前に初期transformをセットして100%位置での一瞬のちらつきを防ぐ
  useLayoutEffect(() => {
    if (!animateSmoothly) {
      visualSecRef.current = targetSec;
      return;
    }
    const el = progressBarRef.current;
    if (!el) return;
    const initialPct = Math.min(
      99.8,
      Math.max(0, (visualSecRef.current / HRV_MIN_DURATION_SEC) * 100),
    );
    el.style.transform = progressPercentToTransform(initialPct);
  }, [animateSmoothly, targetSec]);

  // 約1秒間隔のBLE更新のあいだも60fpsで滑らかにプログレスバーを進める
  useEffect(() => {
    if (!animateSmoothly) return;

    let rafId = 0;
    let lastFrameAt = performance.now();

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, Math.max(0, (now - lastFrameAt) / 1000));
      lastFrameAt = now;

      const { baseSec, updatedAt } = anchorRef.current;
      const sinceUpdateSec = Math.max(0, (now - updatedAt) / 1000);
      const predictedSec = Math.min(
        HRV_MIN_DURATION_SEC - 0.1,
        baseSec + Math.min(sinceUpdateSec, PROGRESS_MAX_EXTRAPOLATION_SEC),
      );

      const diff = predictedSec - visualSecRef.current;
      if (diff < -2) {
        visualSecRef.current = predictedSec;
      } else {
        const alpha = 1 - Math.exp(-dtSec * 8);
        visualSecRef.current += diff * alpha;
      }

      const el = progressBarRef.current;
      if (el) {
        const pct = Math.min(
          99.8,
          Math.max(0, (visualSecRef.current / HRV_MIN_DURATION_SEC) * 100),
        );
        el.style.transform = progressPercentToTransform(pct);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [animateSmoothly]);

  const headerContent = (
    <div
      className={css({
        display: "flex",
        w: "full",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "3",
      })}
    >
      <div className={css({ display: "flex", minW: "0", alignItems: "center", gap: "2" })}>
        {collapsible && (
          <ChevronDown
            className={cx(
              css({
                w: "20px",
                h: "20px",
                flexShrink: 0,
                color: "fg.muted",
                transitionProperty: "transform",
                transitionDuration: "fast",
              }),
              !isExpanded && css({ transform: "rotate(-90deg)" }),
            )}
            aria-hidden="true"
          />
        )}
        <span
          className={css({
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontFamily: "display",
            fontSize: "lg",
            fontWeight: "semibold",
            color: "fg.DEFAULT",
          })}
        >
          {title}
        </span>
        <Badge variant={badge.variant}>{badge.label}</Badge>
      </div>
      <div className={css({ display: "flex", flexShrink: 0, alignItems: "baseline", gap: "1.5" })}>
        <span className={css({ fontSize: "xs", color: "fg.muted" })}>LF/HF</span>
        <span
          className={css({
            fontFamily: "mono",
            fontSize: "lg",
            fontWeight: "bold",
            fontVariantNumeric: "tabular-nums",
            color: "brand.solid",
          })}
        >
          {analysis.lfHfRatio != null ? analysis.lfHfRatio.toFixed(2) : "--"}
        </span>
      </div>
    </div>
  );

  return (
    <Card variant="elevated" className={css({ minW: "0" })}>
      <CardContent className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
        {collapsible ? (
          <Button
            type="button"
            variant="ghost"
            className={css({
              h: "auto",
              w: "full",
              justifyContent: "space-between",
              px: "0",
              py: "0",
              _hover: { bg: "transparent" },
            })}
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
          >
            {headerContent}
          </Button>
        ) : (
          headerContent
        )}

        {isExpanded && analysis.confidence === "insufficient" && (
          <div
            className={css({
              display: "flex",
              flexDirection: "column",
              gap: "2.5",
              rounded: "item",
              bg: "bg.subtle",
              p: "4",
            })}
          >
            <div
              className={css({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "xs",
              })}
            >
              <span className={css({ fontWeight: "medium", color: "fg.secondary" })}>
                {collectingCopy.heading}
              </span>
              <span
                className={css({
                  fontFamily: "mono",
                  fontWeight: "medium",
                  fontVariantNumeric: "tabular-nums",
                  color: "fg.DEFAULT",
                })}
              >
                {collectedLabel}
              </span>
            </div>
            <div
              className={css({
                h: "8px",
                w: "full",
                overflow: "hidden",
                rounded: "pill",
                bg: "bg.muted",
              })}
              role="progressbar"
              aria-valuenow={ariaNow}
              aria-valuemin={0}
              aria-valuemax={ariaMax}
            >
              <div
                ref={progressBarRef}
                className={css({
                  h: "full",
                  w: "full",
                  rounded: "pill",
                  bg: "brand.solid",
                  willChange: "transform",
                })}
                style={animateSmoothly ? undefined : { transform: progressPercentToTransform(staticPercent) }}
              />
            </div>
            <p className={css({ fontSize: "xs", color: "fg.muted" })}>
              {collectingCopy.description}
            </p>
          </div>
        )}

        {isExpanded && analysis.confidence !== "insufficient" && (
          <div className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
            {/* 主要指標グリッド */}
            <div
              className={css({
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "2.5",
                sm: {
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                },
              })}
            >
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
            <div
              className={css({
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "2",
                borderTopWidth: "thin",
                borderTopStyle: "solid",
                borderTopColor: "border.subtle",
                pt: "2.5",
                fontSize: "xs",
                color: "fg.muted",
              })}
            >
              <span>
                解析時間: {Math.floor(analysis.durationSec)} 秒 ・ 有効拍数: {analysis.validBeats} 拍 ・{" "}
                {METHOD_LABEL_MAP[analysis.method]}
              </span>
              <span>アーチファクト補正率: {(analysis.artifactRatio * 100).toFixed(1)}%</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
