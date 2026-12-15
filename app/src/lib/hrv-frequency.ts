import { rrIntervalsToPoints } from "./heart-rate.ts";
import type { MetricPoint, RecordedHeartRateSample } from "./heart-rate-types.ts";

// HRV解析の標準窓（5分 = 300秒）および最小解析時間（60秒）
export const HRV_WINDOW_MS = 300_000;
export const HRV_MIN_DURATION_SEC = 60;
// リアルタイム解析用に保持するRR間隔の上限点数（240 bpm × 5分 = 1200拍をカバー）
export const HRV_HISTORY_LIMIT = 1200;

export type HrvConfidence = "insufficient" | "low" | "medium" | "high";
export type HrvInsufficientReason = "short_duration" | "gap_interrupted" | "few_beats";
export type HrvAnalysisMethod = "welch" | "lomb-scargle";

export const DEFAULT_HRV_ANALYSIS_METHOD: HrvAnalysisMethod = "welch";

export function isHrvAnalysisMethod(value: unknown): value is HrvAnalysisMethod {
  return value === "welch" || value === "lomb-scargle";
}

export type PsdPoint = {
  freqHz: number;
  power: number;
};

export type HrvFrequencyAnalysis = {
  method: HrvAnalysisMethod;
  durationSec: number;
  continuousDurationSec: number;
  longestContinuousDurationSec: number;
  validBeats: number;
  artifactRatio: number;
  confidence: HrvConfidence;
  insufficientReason: HrvInsufficientReason | null;
  vlfPower: number | null;
  lfPower: number | null;
  hfPower: number | null;
  totalPower: number | null;
  lfHfRatio: number | null;
  lfNu: number | null;
  hfNu: number | null;
  pnn50: number | null;
  rmssdMs: number | null;
  sdnnMs: number | null;
  psd: PsdPoint[];
};

export type HrvTimelinePoint = {
  timestampMs: number;
  lfHfRatio: number;
  lfPower: number;
  hfPower: number;
};

// Task Force 1996 準拠の定数群
const MIN_RR_MS = 300;
const MAX_RR_MS = 2000;
const OUTLIER_THRESHOLD = 0.2;
const LOCAL_MEDIAN_HALF_WINDOW = 2;
const MIN_VALID_BEATS_FOR_FREQ = 30;
export const HRV_MIN_VALID_BEATS = MIN_VALID_BEATS_FOR_FREQ;
const MIN_BEATS_FOR_TIME_DOMAIN = 4;
const VLF_MIN_DURATION_SEC = 180;

const MAX_GAP_MS = 5_000;
const RESAMPLE_FS_HZ = 4;
const RESAMPLE_DT_MS = 1000 / RESAMPLE_FS_HZ; // 250ms

const WELCH_SEG_LEN = 256;
const WELCH_MIN_SEG_LEN = 240;
const FFT_SIZE = 1024;
const PSD_MAX_FREQ_HZ = 0.5;

// 窓付き Lomb-Scargle ペリオドグラムの定数（Welch 256サンプル@4Hz=64秒窓に揃える）
const LS_WINDOW_MS = 64_000;
const LS_STEP_MS = 32_000;
const LS_MIN_WINDOW_SPAN_SEC = 45;
const LS_MIN_ACTIVE_RR_SEC = 30;

const TIMELINE_STEP_MS = 60_000;

// 小数点丸め用ヘルパー（NaN・Infinity を絶対に返さない）
function roundTo(value: number, decimals: number): number | null {
  if (!Number.isFinite(value)) return null;
  const factor = 10 ** decimals;
  const rounded = Math.round(value * factor) / factor;
  return Number.isFinite(rounded) ? rounded : null;
}

function round1(value: number): number | null {
  return roundTo(value, 1);
}

function round2(value: number): number | null {
  return roundTo(value, 2);
}

// 60秒未満の計測値が丸めによって 60.0 秒に繰り上がるのを防ぐため 0.1 秒単位で切り捨てる
function floor1(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.floor(value * 10) / 10;
}

// 配列の中央値を計算する
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

// 生理学的範囲のフィルタリングと5拍移動中央値による外れ値検出・線形補間を行う
function preprocessRrPoints(points: MetricPoint[]): {
  cleaned: MetricPoint[];
  artifactRatio: number;
} {
  if (points.length === 0) {
    return { cleaned: [], artifactRatio: 0 };
  }

  // 元の配列を破壊しないよう時刻順にソートしたコピーを作成
  const sorted = [...points]
    .filter((p) => Number.isFinite(p.timestamp) && Number.isFinite(p.value))
    .sort((a, b) => a.timestamp - b.timestamp);

  if (sorted.length === 0) {
    return { cleaned: [], artifactRatio: 0 };
  }

  // 生理学的範囲（300〜2000 ms）外のデータを除外
  const inRange = sorted.filter((p) => p.value >= MIN_RR_MS && p.value <= MAX_RR_MS);
  const outOfRangeCount = sorted.length - inRange.length;

  if (inRange.length === 0) {
    return { cleaned: [], artifactRatio: 1 };
  }

  // 前後2拍を含む最大5拍の局所中央値から20%以上乖離した拍をアーティファクトとして検出
  const isArtifact = new Array<boolean>(inRange.length).fill(false);
  let outlierCount = 0;

  for (let i = 0; i < inRange.length; i += 1) {
    const start = Math.max(0, i - LOCAL_MEDIAN_HALF_WINDOW);
    const end = Math.min(inRange.length - 1, i + LOCAL_MEDIAN_HALF_WINDOW);
    const windowValues: number[] = [];
    for (let j = start; j <= end; j += 1) {
      windowValues.push(inRange[j].value);
    }
    const localMed = median(windowValues);
    if (localMed > 0 && Math.abs(inRange[i].value - localMed) / localMed > OUTLIER_THRESHOLD) {
      isArtifact[i] = true;
      outlierCount += 1;
    }
  }

  // 隣接する正常拍を用いてアーティファクトを線形補間する
  const cleaned: MetricPoint[] = inRange.map((p) => ({ ...p }));
  for (let i = 0; i < inRange.length; i += 1) {
    if (!isArtifact[i]) continue;

    let leftIdx = i - 1;
    while (leftIdx >= 0 && isArtifact[leftIdx]) {
      leftIdx -= 1;
    }

    let rightIdx = i + 1;
    while (rightIdx < inRange.length && isArtifact[rightIdx]) {
      rightIdx += 1;
    }

    if (leftIdx >= 0 && rightIdx < inRange.length) {
      const left = inRange[leftIdx];
      const right = inRange[rightIdx];
      const dt = right.timestamp - left.timestamp;
      if (dt > 0) {
        const ratio = (inRange[i].timestamp - left.timestamp) / dt;
        cleaned[i].value = left.value + (right.value - left.value) * ratio;
      } else {
        cleaned[i].value = (left.value + right.value) / 2;
      }
    } else if (leftIdx >= 0) {
      cleaned[i].value = inRange[leftIdx].value;
    } else if (rightIdx < inRange.length) {
      cleaned[i].value = inRange[rightIdx].value;
    }
  }

  const totalArtifacts = outOfRangeCount + outlierCount;
  const rawRatio = Math.min(1, Math.max(0, totalArtifacts / sorted.length));
  const artifactRatio = roundTo(rawRatio, 4) ?? 0;

  return { cleaned, artifactRatio };
}

// 時間領域指標（RMSSD・SDNN・pNN50）を算出する
function computeTimeDomainMetrics(values: number[]): {
  rmssdMs: number | null;
  sdnnMs: number | null;
  pnn50: number | null;
} {
  if (values.length < MIN_BEATS_FOR_TIME_DOMAIN) {
    return { rmssdMs: null, sdnnMs: null, pnn50: null };
  }

  const n = values.length;
  const mean = values.reduce((acc, v) => acc + v, 0) / n;
  let varianceSum = 0;
  for (let i = 0; i < n; i += 1) {
    const diff = values[i] - mean;
    varianceSum += diff * diff;
  }
  const sdnnMs = round1(Math.sqrt(varianceSum / n));

  let squaredDiffSum = 0;
  let nn50Count = 0;
  const diffCount = n - 1;

  for (let i = 1; i < n; i += 1) {
    const diff = values[i] - values[i - 1];
    squaredDiffSum += diff * diff;
    if (Math.abs(diff) > 50) {
      nn50Count += 1;
    }
  }

  const rmssdMs = round1(Math.sqrt(squaredDiffSum / diffCount));
  const pnn50 = round1((nn50Count / diffCount) * 100);

  return { rmssdMs, sdnnMs, pnn50 };
}

// 5秒を超えるギャップで系列を連続区間ごとに分割する
function splitContinuousSegments(points: MetricPoint[]): MetricPoint[][] {
  if (points.length === 0) return [];

  const segments: MetricPoint[][] = [];
  let current: MetricPoint[] = [points[0]];

  for (let i = 1; i < points.length; i += 1) {
    if (points[i].timestamp - points[i - 1].timestamp > MAX_GAP_MS) {
      segments.push(current);
      current = [points[i]];
    } else {
      current.push(points[i]);
    }
  }
  segments.push(current);
  return segments;
}

function segmentDurationSec(seg: MetricPoint[]): number {
  if (seg.length < 2) return 0;
  return Math.max(0, (seg[seg.length - 1].timestamp - seg[0].timestamp) / 1000);
}

// 各連続区間を4Hz（250ms間隔）で線形補間リサンプリングする
function resampleSegmentsAt4Hz(segments: MetricPoint[][]): number[][] {
  if (segments.length === 0) return [];

  const resampledSegments: number[][] = [];

  for (const seg of segments) {
    if (seg.length < 2) continue;
    const tStart = seg[0].timestamp;
    const tEnd = seg[seg.length - 1].timestamp;
    if (tEnd <= tStart) continue;

    const sampleCount = Math.floor((tEnd - tStart) / RESAMPLE_DT_MS) + 1;
    const out: number[] = [];
    let j = 0;

    for (let idx = 0; idx < sampleCount; idx += 1) {
      const t = tStart + idx * RESAMPLE_DT_MS;
      while (j + 1 < seg.length && seg[j + 1].timestamp < t) {
        j += 1;
      }
      if (j + 1 >= seg.length) {
        out.push(seg[seg.length - 1].value);
      } else {
        const p0 = seg[j];
        const p1 = seg[j + 1];
        const dt = p1.timestamp - p0.timestamp;
        if (dt <= 0) {
          out.push(p0.value);
        } else {
          const alpha = (t - p0.timestamp) / dt;
          out.push(p0.value + (p1.value - p0.value) * alpha);
        }
      }
    }

    if (out.length >= WELCH_MIN_SEG_LEN) {
      resampledSegments.push(out);
    }
  }

  return resampledSegments;
}

// セグメントの線形トレンドを最小二乗法で除去する
function detrendLinear(segment: number[]): Float64Array {
  const n = segment.length;
  const out = new Float64Array(n);
  if (n === 0) return out;

  const xMean = (n - 1) / 2;
  let ySum = 0;
  for (let i = 0; i < n; i += 1) {
    ySum += segment[i];
  }
  const yMean = ySum / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = i - xMean;
    num += dx * (segment[i] - yMean);
    den += dx * dx;
  }

  const slope = den > 0 ? num / den : 0;
  const intercept = yMean - slope * xMean;

  for (let i = 0; i < n; i += 1) {
    out[i] = segment[i] - (intercept + slope * i);
  }
  return out;
}

// Radix-2 Cooley-Tukey FFT（in-place、長さは2のべき乗）
function fftRadix2(re: Float64Array, im: Float64Array): void {
  const n = re.length;

  // ビット反転並べ替え
  let j = 0;
  for (let i = 0; i < n; i += 1) {
    if (i < j) {
      const tmpRe = re[i];
      re[i] = re[j];
      re[j] = tmpRe;

      const tmpIm = im[i];
      im[i] = im[j];
      im[j] = tmpIm;
    }
    let m = n >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // バタフライ演算
  for (let size = 2; size <= n; size <<= 1) {
    const halfSize = size >> 1;
    const angleStep = (-2 * Math.PI) / size;

    for (let start = 0; start < n; start += size) {
      for (let k = 0; k < halfSize; k += 1) {
        const angle = k * angleStep;
        const wr = Math.cos(angle);
        const wi = Math.sin(angle);

        const evenIdx = start + k;
        const oddIdx = evenIdx + halfSize;

        const tr = wr * re[oddIdx] - wi * im[oddIdx];
        const ti = wr * im[oddIdx] + wi * re[oddIdx];

        re[oddIdx] = re[evenIdx] - tr;
        im[oddIdx] = im[evenIdx] - ti;
        re[evenIdx] += tr;
        im[evenIdx] += ti;
      }
    }
  }
}

// Welch法により片側PSD（ms^2/Hz）を算出する
function computeWelchPsd(resampledSegments: number[][]): Float64Array | null {
  const halfFft = FFT_SIZE / 2;
  const psdAccum = new Float64Array(halfFft + 1);
  let totalWindows = 0;

  // セグメント長ごとにHann窓をキャッシュして再利用する
  const hannCache = new Map<number, { window: Float64Array; sumSq: number }>();

  const getHannWindow = (len: number) => {
    const cached = hannCache.get(len);
    if (cached) return cached;

    const window = new Float64Array(len);
    let sumSq = 0;
    for (let i = 0; i < len; i += 1) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / len));
      window[i] = w;
      sumSq += w * w;
    }
    const entry = { window, sumSq };
    hannCache.set(len, entry);
    return entry;
  };

  const re = new Float64Array(FFT_SIZE);
  const im = new Float64Array(FFT_SIZE);

  for (const resampled of resampledSegments) {
    const len = resampled.length;
    if (len < WELCH_MIN_SEG_LEN) continue;

    const segLen = len >= WELCH_SEG_LEN ? WELCH_SEG_LEN : len;
    const step = Math.floor(segLen / 2); // 50% オーバーラップ
    const { window, sumSq } = getHannWindow(segLen);
    if (sumSq <= 0) continue;

    for (let start = 0; start + segLen <= len; start += step) {
      const slice = resampled.slice(start, start + segLen);
      const detrended = detrendLinear(slice);

      re.fill(0);
      im.fill(0);
      for (let i = 0; i < segLen; i += 1) {
        re[i] = detrended[i] * window[i];
      }

      fftRadix2(re, im);

      const baseScale = 1 / (RESAMPLE_FS_HZ * sumSq);
      for (let k = 0; k <= halfFft; k += 1) {
        const magSq = re[k] * re[k] + im[k] * im[k];
        // DC成分とナイキスト周波数は係数1、それ以外は片側PSDのため2倍
        const factor = k === 0 || k === halfFft ? 1 : 2;
        psdAccum[k] += factor * baseScale * magSq;
      }

      totalWindows += 1;
      // 256未満（240〜255）の場合は1ウィンドウのみ計算して終了
      if (segLen < WELCH_SEG_LEN) break;
    }
  }

  if (totalWindows === 0) return null;

  for (let k = 0; k <= halfFft; k += 1) {
    psdAccum[k] /= totalWindows;
  }

  return psdAccum;
}

// 実タイムスタンプ基準で線形トレンドを最小二乗法で除去する（Lomb-Scargle用）
function detrendLinearTime(timesSec: number[], values: number[]): Float64Array {
  const n = timesSec.length;
  const out = new Float64Array(n);
  if (n === 0) return out;

  let tSum = 0;
  let ySum = 0;
  for (let i = 0; i < n; i += 1) {
    tSum += timesSec[i];
    ySum += values[i];
  }
  const tMean = tSum / n;
  const yMean = ySum / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const dt = timesSec[i] - tMean;
    num += dt * (values[i] - yMean);
    den += dt * dt;
  }

  const slope = den > 0 ? num / den : 0;
  const intercept = yMean - slope * tMean;
  for (let i = 0; i < n; i += 1) {
    out[i] = values[i] - (intercept + slope * timesSec[i]);
  }
  return out;
}

// 窓付き Lomb-Scargle ペリオドグラムにより不等間隔RRデータから直接片側PSD（ms^2/Hz）を算出する
function computeLombScarglePsd(cleaned: MetricPoint[]): Float64Array | null {
  if (cleaned.length < MIN_VALID_BEATS_FOR_FREQ) return null;

  const df = RESAMPLE_FS_HZ / FFT_SIZE;
  const maxBin = Math.round(PSD_MAX_FREQ_HZ / df);
  const psdAccum = new Float64Array(maxBin + 1);
  let totalWindows = 0;

  const accumulateWindow = (slice: MetricPoint[]) => {
    const n = slice.length;
    if (n < MIN_VALID_BEATS_FOR_FREQ) return;

    const t0 = slice[0].timestamp;
    const spanSec = (slice[n - 1].timestamp - t0) / 1000;
    if (spanSec < LS_MIN_WINDOW_SPAN_SEC) return;

    let activeMs = 0;
    for (let i = 0; i < n; i += 1) {
      activeMs += slice[i].value;
    }
    const activeSec = activeMs / 1000;
    if (activeSec < LS_MIN_ACTIVE_RR_SEC) return;

    const ts = new Array<number>(n);
    const ys = new Array<number>(n);
    for (let i = 0; i < n; i += 1) {
      ts[i] = (slice[i].timestamp - t0) / 1000;
      ys[i] = slice[i].value;
    }

    const detrended = detrendLinearTime(ts, ys);
    const windowed = new Float64Array(n);
    let winSqSum = 0;
    for (let i = 0; i < n; i += 1) {
      const wVal = 0.5 * (1 - Math.cos((2 * Math.PI * ts[i]) / spanSec));
      windowed[i] = detrended[i] * wVal;
      winSqSum += wVal * wVal;
    }
    if (winSqSum <= 0) return;

    const meanRrSec = activeSec / n;
    const scale = (2 * meanRrSec) / (winSqSum / n);

    for (let k = 1; k <= maxBin; k += 1) {
      const w = 2 * Math.PI * k * df;
      let s2 = 0;
      let c2 = 0;
      for (let i = 0; i < n; i += 1) {
        const a = 2 * w * ts[i];
        s2 += Math.sin(a);
        c2 += Math.cos(a);
      }
      const tau = Math.atan2(s2, c2) / (2 * w);

      let yc = 0;
      let ysSum = 0;
      let cc = 0;
      let ss = 0;
      for (let i = 0; i < n; i += 1) {
        const arg = w * (ts[i] - tau);
        const cosA = Math.cos(arg);
        const sinA = Math.sin(arg);
        yc += windowed[i] * cosA;
        ysSum += windowed[i] * sinA;
        cc += cosA * cosA;
        ss += sinA * sinA;
      }

      const p =
        0.5 * ((cc > 1e-12 ? (yc * yc) / cc : 0) + (ss > 1e-12 ? (ysSum * ysSum) / ss : 0));
      psdAccum[k] += scale * p;
    }

    totalWindows += 1;
  };

  const tStart = cleaned[0].timestamp;
  const tEnd = cleaned[cleaned.length - 1].timestamp;

  if (tEnd - tStart < LS_WINDOW_MS) {
    accumulateWindow(cleaned);
  } else {
    let startIdx = 0;
    for (let wStart = tStart; wStart + LS_WINDOW_MS <= tEnd + 1; wStart += LS_STEP_MS) {
      const wEnd = wStart + LS_WINDOW_MS;
      while (startIdx < cleaned.length && cleaned[startIdx].timestamp < wStart) {
        startIdx += 1;
      }
      const slice: MetricPoint[] = [];
      for (let i = startIdx; i < cleaned.length && cleaned[i].timestamp <= wEnd; i += 1) {
        slice.push(cleaned[i]);
      }
      accumulateWindow(slice);
    }
    if (totalWindows === 0) {
      accumulateWindow(cleaned);
    }
  }

  if (totalWindows === 0) return null;

  for (let k = 0; k <= maxBin; k += 1) {
    psdAccum[k] /= totalWindows;
  }

  return psdAccum;
}

// 台形公式により指定周波数帯域 [fMin, fMax] のパワーを積分する（境界は線形補間）
function integrateBandPower(psd: Float64Array, df: number, fMin: number, fMax: number): number {
  if (fMax <= fMin) return 0;

  const sampleAt = (freq: number): number => {
    const exactIdx = freq / df;
    const lowIdx = Math.floor(exactIdx);
    const highIdx = Math.min(psd.length - 1, lowIdx + 1);
    if (lowIdx < 0) return psd[0];
    if (lowIdx >= psd.length - 1) return psd[psd.length - 1];
    const alpha = exactIdx - lowIdx;
    return psd[lowIdx] + (psd[highIdx] - psd[lowIdx]) * alpha;
  };

  const freqs: number[] = [fMin];
  const powers: number[] = [sampleAt(fMin)];

  const firstBin = Math.ceil(fMin / df);
  const lastBin = Math.floor(fMax / df);

  for (let k = firstBin; k <= lastBin; k += 1) {
    const f = k * df;
    if (f > fMin && f < fMax && k >= 0 && k < psd.length) {
      freqs.push(f);
      powers.push(psd[k]);
    }
  }

  freqs.push(fMax);
  powers.push(sampleAt(fMax));

  let area = 0;
  for (let i = 1; i < freqs.length; i += 1) {
    area += 0.5 * (powers[i - 1] + powers[i]) * (freqs[i] - freqs[i - 1]);
  }
  return area;
}

// 信頼度ラベルを計測時間と有効拍数から判定する
function determineConfidence(durationSec: number, validBeats: number): HrvConfidence {
  if (durationSec < HRV_MIN_DURATION_SEC || validBeats < MIN_VALID_BEATS_FOR_FREQ) {
    return "insufficient";
  }
  if (durationSec < 120) return "low";
  if (durationSec < 300) return "medium";
  return "high";
}

// RR間隔の時系列点群からHRV周波数・時間領域解析を実行する
export function analyzeHrvFromRrPoints(
  points: MetricPoint[],
  method: HrvAnalysisMethod = DEFAULT_HRV_ANALYSIS_METHOD,
): HrvFrequencyAnalysis {
  const { cleaned, artifactRatio } = preprocessRrPoints(points);
  const validBeats = cleaned.length;
  const rawDurationSec =
    validBeats >= 2
      ? Math.max(0, (cleaned[validBeats - 1].timestamp - cleaned[0].timestamp) / 1000)
      : 0;
  const durationSec = floor1(rawDurationSec);

  const segments = splitContinuousSegments(cleaned);
  const rawLatestContinuousSec =
    segments.length > 0 ? segmentDurationSec(segments[segments.length - 1]) : 0;
  const rawLongestContinuousSec = segments.reduce(
    (max, seg) => Math.max(max, segmentDurationSec(seg)),
    0,
  );
  const continuousDurationSec = floor1(rawLatestContinuousSec);
  const longestContinuousDurationSec = floor1(rawLongestContinuousSec);

  const { rmssdMs, sdnnMs, pnn50 } = computeTimeDomainMetrics(cleaned.map((p) => p.value));
  const confidence = determineConfidence(rawDurationSec, validBeats);

  const insufficientResult = (reason: HrvInsufficientReason): HrvFrequencyAnalysis => ({
    method,
    durationSec,
    continuousDurationSec,
    longestContinuousDurationSec,
    validBeats,
    artifactRatio,
    confidence: "insufficient",
    insufficientReason: reason,
    vlfPower: null,
    lfPower: null,
    hfPower: null,
    totalPower: null,
    lfHfRatio: null,
    lfNu: null,
    hfNu: null,
    pnn50,
    rmssdMs,
    sdnnMs,
    psd: [],
  });

  if (confidence === "insufficient") {
    if (method === "lomb-scargle") {
      const reason: HrvInsufficientReason =
        rawDurationSec >= HRV_MIN_DURATION_SEC && validBeats < MIN_VALID_BEATS_FOR_FREQ
          ? "few_beats"
          : "short_duration";
      return insufficientResult(reason);
    }

    const reason: HrvInsufficientReason =
      rawLongestContinuousSec >= HRV_MIN_DURATION_SEC && validBeats < MIN_VALID_BEATS_FOR_FREQ
        ? "few_beats"
        : segments.length > 1
          ? "gap_interrupted"
          : "short_duration";
    return insufficientResult(reason);
  }

  let psdArray: Float64Array | null;
  if (method === "lomb-scargle") {
    psdArray = computeLombScarglePsd(cleaned);
    if (!psdArray) {
      return insufficientResult("gap_interrupted");
    }
  } else {
    const resampledSegments = resampleSegmentsAt4Hz(segments);
    if (resampledSegments.length === 0) {
      return insufficientResult(segments.length > 1 ? "gap_interrupted" : "short_duration");
    }
    psdArray = computeWelchPsd(resampledSegments);
    if (!psdArray) {
      return insufficientResult(segments.length > 1 ? "gap_interrupted" : "short_duration");
    }
  }

  const df = RESAMPLE_FS_HZ / FFT_SIZE;
  const rawVlf = integrateBandPower(psdArray, df, 0.0033, 0.04);
  const rawLf = integrateBandPower(psdArray, df, 0.04, 0.15);
  const rawHf = integrateBandPower(psdArray, df, 0.15, 0.4);

  const includeVlf = rawDurationSec >= VLF_MIN_DURATION_SEC;
  const vlfPower = includeVlf ? round2(rawVlf) : null;
  const lfPower = round2(rawLf);
  const hfPower = round2(rawHf);
  const totalPower = round2((includeVlf ? rawVlf : 0) + rawLf + rawHf);

  const lfHfRatio = rawHf > 0 ? round2(rawLf / rawHf) : null;
  const lfPlusHf = rawLf + rawHf;
  const lfNu = lfPlusHf > 0 ? round1((rawLf / lfPlusHf) * 100) : null;
  const hfNu = lfPlusHf > 0 ? round1((rawHf / lfPlusHf) * 100) : null;

  // 表示用に 0.0 .. 0.50 Hz の範囲を切り出す
  const maxBin = Math.min(psdArray.length - 1, Math.round(PSD_MAX_FREQ_HZ / df));
  const psd: PsdPoint[] = [];
  for (let k = 0; k <= maxBin; k += 1) {
    const freqHz = roundTo(k * df, 4) ?? 0;
    const power = round2(psdArray[k]) ?? 0;
    psd.push({ freqHz, power });
  }

  return {
    method,
    durationSec,
    continuousDurationSec,
    longestContinuousDurationSec,
    validBeats,
    artifactRatio,
    confidence,
    insufficientReason: null,
    vlfPower,
    lfPower,
    hfPower,
    totalPower,
    lfHfRatio,
    lfNu,
    hfNu,
    pnn50,
    rmssdMs,
    sdnnMs,
    psd,
  };
}

// リアルタイム解析用に直近5分間のRR間隔履歴を更新する（境界の1拍を残して300秒満了を保証）
export function appendHrvRrHistory(current: MetricPoint[], next: MetricPoint[]): MetricPoint[] {
  if (next.length === 0) return current;

  const sorted = [...current, ...next].sort((left, right) => left.timestamp - right.timestamp);
  const newestTimestamp = sorted[sorted.length - 1].timestamp;
  const cutoff = newestTimestamp - HRV_WINDOW_MS;

  let firstInWindow = sorted.findIndex((point) => point.timestamp >= cutoff);
  if (firstInWindow === -1) return [];

  if (
    firstInWindow > 0 &&
    sorted[firstInWindow].timestamp > cutoff &&
    cutoff - sorted[firstInWindow - 1].timestamp <= MAX_RR_MS
  ) {
    firstInWindow -= 1;
  }

  return sorted.slice(firstInWindow).slice(-HRV_HISTORY_LIMIT);
}

// 録音サンプル列から時系列順のRR間隔点群を抽出する
export function extractRrPointsFromSamples(samples: RecordedHeartRateSample[]): MetricPoint[] {
  const points: MetricPoint[] = [];
  for (const sample of samples) {
    if (sample.rrIntervalsMs.length === 0) continue;
    points.push(...rrIntervalsToPoints(sample.timestampMs, sample.rrIntervalsMs));
  }
  return points.sort((a, b) => a.timestamp - b.timestamp);
}

// 録音データ全体のHRV解析と、5分超録音時のスライディング窓タイムラインを算出する
export function analyzeRecordingHrv(
  samples: RecordedHeartRateSample[],
  method: HrvAnalysisMethod = DEFAULT_HRV_ANALYSIS_METHOD,
): {
  overall: HrvFrequencyAnalysis;
  timeline: HrvTimelinePoint[];
} {
  const points = extractRrPointsFromSamples(samples);
  const overall = analyzeHrvFromRrPoints(points, method);
  const timeline: HrvTimelinePoint[] = [];

  if (points.length >= 2) {
    const firstTs = points[0].timestamp;
    const lastTs = points[points.length - 1].timestamp;

    if (lastTs - firstTs > HRV_WINDOW_MS) {
      for (let windowEnd = firstTs + HRV_WINDOW_MS; windowEnd <= lastTs; windowEnd += TIMELINE_STEP_MS) {
        const windowStart = windowEnd - HRV_WINDOW_MS;
        const windowPoints = points.filter(
          (p) => p.timestamp >= windowStart && p.timestamp <= windowEnd,
        );
        const analysis = analyzeHrvFromRrPoints(windowPoints, method);
        if (
          analysis.confidence !== "insufficient" &&
          analysis.lfHfRatio !== null &&
          analysis.lfPower !== null &&
          analysis.hfPower !== null
        ) {
          timeline.push({
            timestampMs: windowEnd,
            lfHfRatio: analysis.lfHfRatio,
            lfPower: analysis.lfPower,
            hfPower: analysis.hfPower,
          });
        }
      }
    }
  }

  return { overall, timeline };
}
