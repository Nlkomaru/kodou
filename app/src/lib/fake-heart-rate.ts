import type { HeartRateReading } from "./heart-rate-types";

export type FakeHrMode = "rng" | "replay";

export type FakeHrConfig = {
  meanBpm: number;
  stdDevBpm: number;
  intervalMs: number;
  rsaEnabled: boolean;
  replaySpeed: number;
  replayLoop: boolean;
};

export const DEFAULT_FAKE_HR_CONFIG: FakeHrConfig = {
  meanBpm: 70,
  stdDevBpm: 5,
  intervalMs: 1000,
  rsaEnabled: true,
  replaySpeed: 1,
  replayLoop: true,
};

const MIN_BPM = 30;
const MAX_BPM = 220;
const MIN_REPLAY_DELAY_MS = 50;
const MAX_REPLAY_DELAY_MS = 5000;
// 呼吸性洞性不整脈(RSA)の代表的な呼吸周波数（約0.22Hz = 1分あたり約13回呼吸）。
const RSA_FREQUENCY_HZ = 0.22;
const RSA_AMPLITUDE_BPM = 4;

// Box-Muller 法で標準正規分布 N(0, 1) の乱数を1つ生成する。
function sampleStandardNormal(random: () => number): number {
  const u1 = Math.max(1e-12, random());
  const u2 = random();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function clampBpm(bpm: number): number {
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

// 1サンプル分の擬似心拍データを生成する。
// 前回値との AR(1) 平滑化とオプションの呼吸性ゆらぎを組み合わせ、急激な飛びを抑える。
export function generateNextFakeReading(
  config: FakeHrConfig,
  state: { prevBpm: number | null; elapsedMs: number },
  random: () => number = Math.random,
): HeartRateReading {
  const mean = Math.min(MAX_BPM, Math.max(MIN_BPM, config.meanBpm));
  const stdDev = Math.max(0, config.stdDevBpm);
  const rsaOffset = config.rsaEnabled
    ? Math.sin((2 * Math.PI * RSA_FREQUENCY_HZ * state.elapsedMs) / 1000) * RSA_AMPLITUDE_BPM
    : 0;

  const targetBpm = mean + rsaOffset + sampleStandardNormal(random) * stdDev;
  const smoothedBpm =
    state.prevBpm == null ? targetBpm : state.prevBpm * 0.55 + targetBpm * 0.45;
  const bpm = clampBpm(smoothedBpm);

  // BPM と通知間隔から、この間隔内に含まれる拍数分の RR 間隔(ms)を逆算する。
  const baseRrMs = 60_000 / bpm;
  const intervalMs = Math.max(200, config.intervalMs);
  const beatCount = Math.max(1, Math.round(intervalMs / baseRrMs));
  const rrIntervalsMs: number[] = [];
  for (let i = 0; i < beatCount; i += 1) {
    const jitter = (random() - 0.5) * 16;
    rrIntervalsMs.push(Math.max(250, Math.round(baseRrMs + jitter)));
  }

  return {
    deviceId: "demo-rng",
    bpm,
    rrIntervalsMs,
    energyExpended: null,
    sensorContactDetected: true,
    batteryPercent: 100,
  };
}

// 履歴リプレイ時の次サンプルまでの待機時間(ms)をタイムスタンプ差と再生倍率から計算する。
// 記録が長時間途切れていた区間でも待ちすぎないよう [50, 5000]ms に収める。
export function computeReplayDelayMs(currentTs: number, nextTs: number, speed: number): number {
  const safeSpeed = Math.max(0.1, speed);
  const rawDelay = Math.max(0, nextTs - currentTs) / safeSpeed;
  return Math.min(MAX_REPLAY_DELAY_MS, Math.max(MIN_REPLAY_DELAY_MS, Math.round(rawDelay)));
}
