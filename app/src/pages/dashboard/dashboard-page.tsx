import { useAtom, useAtomValue } from "jotai";
import { FlaskConical, Square } from "lucide-react";
import { DataHeader } from "@/components/data-header/data-header";
import { HrChartPanel, type HrChartPanelStats } from "@/components/hr-chart-panel/hr-chart-panel";
import { HrvAnalysisPanel } from "@/components/hrv-analysis-panel/hrv-analysis-panel";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { computeSdnn, computeStats, getWallClockTimeDomain, pointsWithinWindow } from "@/lib/heart-rate";
import { useWallClockNow } from "@/hooks/use-wall-clock-now";
import type { MetricPoint } from "@/lib/heart-rate-types";
import { fakeHrEnabledAtom, fakeHrModeAtom, replayProgressAtom, replayTargetAtom } from "@/state/fake-hr";
import {
  bpmHistoryAtom,
  heartRateStatsAtom,
  hrvAnalysisAtom,
  readingAtom,
  rrHistoryAtom,
  statsWindowMsAtom,
} from "@/state/heart-rate";

const FIVE_MINUTES_MS = 5 * 60_000;

function formatValue(value: number | null, unit: string) {
  return value == null ? null : `${value} ${unit}`;
}

// RR間隔チャート用の最大・最小・平均。BPM用のcomputeStatsと同じ丸め方に揃える。
function summarizeRr(points: MetricPoint[]) {
  if (points.length === 0) {
    return { max: null, min: null, avg: null } as const;
  }

  let sum = 0;
  let max = -Infinity;
  let min = Infinity;
  for (const point of points) {
    sum += point.value;
    if (point.value > max) max = point.value;
    if (point.value < min) min = point.value;
  }

  return {
    max: Math.round(max),
    min: Math.round(min),
    avg: Math.round((sum / points.length) * 10) / 10,
  } as const;
}

export function DashboardPage() {
  const reading = useAtomValue(readingAtom);
  const bpmHistory = useAtomValue(bpmHistoryAtom);
  const rrHistory = useAtomValue(rrHistoryAtom);
  const stats = useAtomValue(heartRateStatsAtom);
  const hrvAnalysis = useAtomValue(hrvAnalysisAtom);
  const statsWindowMs = useAtomValue(statsWindowMsAtom);
  const [demoEnabled, setDemoEnabled] = useAtom(fakeHrEnabledAtom);
  const demoMode = useAtomValue(fakeHrModeAtom);
  const replayTarget = useAtomValue(replayTargetAtom);
  const replayProgress = useAtomValue(replayProgressAtom);
  // 2つのチャートで同じ時刻を使い、X軸を揃えたまま壁時計で流し続ける。
  const now = useWallClockNow();
  const timeDomain = getWallClockTimeDomain(now);

  const fiveMinuteStats = computeStats(bpmHistory, rrHistory, FIVE_MINUTES_MS);
  const sdnnMs = computeSdnn(rrHistory, statsWindowMs);
  const latestRr = rrHistory.length > 0 ? rrHistory[rrHistory.length - 1].value : null;
  const rrSummary = summarizeRr(pointsWithinWindow(rrHistory, statsWindowMs));

  const hrStats: HrChartPanelStats = {
    max: formatValue(stats.maxBpm, "bpm"),
    min: formatValue(stats.minBpm, "bpm"),
    avg: formatValue(stats.avgBpm, "bpm"),
    avg5min: formatValue(fiveMinuteStats.avgBpm, "bpm"),
    rmssd: formatValue(stats.rmssdMs, "ms"),
    hrv: formatValue(sdnnMs, "ms"),
  };

  const rrStats: HrChartPanelStats = {
    max: formatValue(rrSummary.max, "ms"),
    min: formatValue(rrSummary.min, "ms"),
    avg: formatValue(rrSummary.avg, "ms"),
    avg5min: formatValue(summarizeRr(pointsWithinWindow(rrHistory, FIVE_MINUTES_MS)).avg, "ms"),
    rmssd: formatValue(stats.rmssdMs, "ms"),
    hrv: formatValue(sdnnMs, "ms"),
  };

  return (
    <div className="flex flex-col gap-4">
      {demoEnabled && (
        <Alert className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <FlaskConical className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <AlertTitle>
                {demoMode === "replay" ? "デモモード（履歴リプレイ）" : "デモモード（乱数生成）"}
              </AlertTitle>
              <AlertDescription>
                {demoMode === "replay"
                  ? `${replayTarget?.name ?? "記録ファイル"} を再生中${
                      replayProgress ? `（${replayProgress.currentIndex} / ${replayProgress.total}）` : ""
                    }`
                  : "擬似心拍データを生成して送信しています。"}
              </AlertDescription>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDemoEnabled(false)}
          >
            <Square className="size-3.5" aria-hidden="true" />
            デモを停止
          </Button>
        </Alert>
      )}
      <DataHeader bpm={reading?.bpm ?? null} rrMs={latestRr != null ? Math.round(latestRr) : null} />
      <HrChartPanel title="HR" unit="bpm" current={reading?.bpm ?? null} points={bpmHistory} stats={hrStats} timeDomain={timeDomain} />
      <HrChartPanel title="RR-interval" unit="ms" current={latestRr} points={rrHistory} stats={rrStats} color="var(--chart-rr, #0090FF)" smooth={false} timeDomain={timeDomain} />
      <HrvAnalysisPanel analysis={hrvAnalysis} collapsible defaultExpanded />
    </div>
  );
}
