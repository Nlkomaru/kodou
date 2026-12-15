import type { Meta, StoryObj } from "@storybook/react-vite";
import type { HrvFrequencyAnalysis, HrvTimelinePoint, PsdPoint } from "@/lib/hrv-frequency";
import { HrvAnalysisPanel } from "./hrv-analysis-panel";

// LF (0.10 Hz) と HF (0.25 Hz) にピークを持つ決定論的なサンプルPSDを生成する
function buildSamplePsd(lfPeak: number, hfPeak: number, vlfBase: number): PsdPoint[] {
  const df = 4 / 1024;
  const points: PsdPoint[] = [];
  for (let freq = 0; freq <= 0.5001; freq += df) {
    const vlf = vlfBase * Math.exp(-Math.pow(freq / 0.025, 2));
    const lf = lfPeak * Math.exp(-Math.pow((freq - 0.1) / 0.022, 2));
    const hf = hfPeak * Math.exp(-Math.pow((freq - 0.25) / 0.032, 2));
    const floor = 18 * Math.exp(-freq * 2.5);
    points.push({
      freqHz: Number(freq.toFixed(5)),
      power: Number((vlf + lf + hf + floor).toFixed(2)),
    });
  }
  return points;
}

const COLLECTING_ANALYSIS: HrvFrequencyAnalysis = {
  method: "welch",
  durationSec: 28,
  continuousDurationSec: 28,
  longestContinuousDurationSec: 28,
  validBeats: 34,
  artifactRatio: 0,
  confidence: "insufficient",
  insufficientReason: "short_duration",
  vlfPower: null,
  lfPower: null,
  hfPower: null,
  totalPower: null,
  lfHfRatio: null,
  lfNu: null,
  hfNu: null,
  pnn50: 18.2,
  rmssdMs: 36.4,
  sdnnMs: 41.2,
  psd: [],
};

const COLLECTING_AFTER_GAP_ANALYSIS: HrvFrequencyAnalysis = {
  method: "welch",
  durationSec: 78,
  continuousDurationSec: 22,
  longestContinuousDurationSec: 35,
  validBeats: 82,
  artifactRatio: 0,
  confidence: "insufficient",
  insufficientReason: "gap_interrupted",
  vlfPower: null,
  lfPower: null,
  hfPower: null,
  totalPower: null,
  lfHfRatio: null,
  lfNu: null,
  hfNu: null,
  pnn50: 16.5,
  rmssdMs: 34.1,
  sdnnMs: 39.8,
  psd: [],
};

const REALTIME_MEDIUM_ANALYSIS: HrvFrequencyAnalysis = {
  method: "welch",
  durationSec: 165,
  continuousDurationSec: 165,
  longestContinuousDurationSec: 165,
  validBeats: 198,
  artifactRatio: 0.015,
  confidence: "medium",
  insufficientReason: null,
  vlfPower: null,
  lfPower: 512.4,
  hfPower: 384.2,
  totalPower: 1120.8,
  lfHfRatio: 1.33,
  lfNu: 57.1,
  hfNu: 42.9,
  pnn50: 21.4,
  rmssdMs: 40.8,
  sdnnMs: 48.5,
  psd: buildSamplePsd(8200, 4400, 1600),
};

const HIGH_CONFIDENCE_ANALYSIS: HrvFrequencyAnalysis = {
  method: "welch",
  durationSec: 300,
  continuousDurationSec: 300,
  longestContinuousDurationSec: 300,
  validBeats: 362,
  artifactRatio: 0.008,
  confidence: "high",
  insufficientReason: null,
  vlfPower: 420.6,
  lfPower: 645.8,
  hfPower: 298.4,
  totalPower: 1364.8,
  lfHfRatio: 2.16,
  lfNu: 68.4,
  hfNu: 31.6,
  pnn50: 14.8,
  rmssdMs: 33.2,
  sdnnMs: 52.1,
  psd: buildSamplePsd(11200, 3400, 4200),
};

const SAMPLE_TIMELINE: HrvTimelinePoint[] = (() => {
  const baseMs = new Date(2026, 0, 1, 21, 0, 0).getTime();
  const ratios = [1.82, 2.05, 2.34, 2.16, 1.74, 1.48, 1.29, 1.41, 1.65];
  return ratios.map((ratio, idx) => ({
    timestampMs: baseMs + idx * 60_000,
    lfHfRatio: ratio,
    lfPower: Number((520 + idx * 18).toFixed(2)),
    hfPower: Number(((520 + idx * 18) / ratio).toFixed(2)),
  }));
})();

const meta = {
  title: "HeartRate/HrvAnalysisPanel",
  component: HrvAnalysisPanel,
  parameters: {
    layout: "padded",
  },
} satisfies Meta<typeof HrvAnalysisPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Collecting: Story = {
  args: {
    analysis: COLLECTING_ANALYSIS,
  },
};

export const CollectingAfterGap: Story = {
  args: {
    analysis: COLLECTING_AFTER_GAP_ANALYSIS,
    isLive: true,
  },
};

export const RealtimeMedium: Story = {
  args: {
    analysis: REALTIME_MEDIUM_ANALYSIS,
  },
};

export const HighConfidence: Story = {
  args: {
    analysis: HIGH_CONFIDENCE_ANALYSIS,
  },
};

export const WithTimeline: Story = {
  args: {
    analysis: HIGH_CONFIDENCE_ANALYSIS,
    timeline: SAMPLE_TIMELINE,
    collapsible: false,
  },
};
