import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import {
  analyzeHrvFromRrPoints,
  analyzeRecordingHrv,
  appendHrvRrHistory,
  extractRrPointsFromSamples,
  isHrvAnalysisMethod,
} from "./hrv-frequency.ts";
import { rrIntervalsToPoints } from "./heart-rate.ts";
import type { MetricPoint, RecordedHeartRateSample } from "./heart-rate-types.ts";

// 指定秒数分の合成RR間隔点群を生成する（デフォルト: 850 + 30*sin(0.10Hz) + 20*sin(0.25Hz)）
function generateSyntheticRrPoints(
  durationSec: number,
  rrFn: (tSec: number) => number = (tSec) =>
    850 + 30 * Math.sin(2 * Math.PI * 0.1 * tSec) + 20 * Math.sin(2 * Math.PI * 0.25 * tSec),
  startMs = 1_000_000,
): MetricPoint[] {
  const points: MetricPoint[] = [];
  let tMs = 0;
  while (tMs <= durationSec * 1000) {
    const rr = rrFn(tMs / 1000);
    points.push({ timestamp: startMs + tMs, value: rr });
    tMs += rr;
  }
  return points;
}

test("computes LF, HF, and LF/HF within ±15% for synthetic 0.10Hz + 0.25Hz signal", () => {
  const points = generateSyntheticRrPoints(320);
  const result = analyzeHrvFromRrPoints(points);

  assert.equal(result.confidence, "high");
  assert.ok(result.lfPower !== null);
  assert.ok(result.hfPower !== null);
  assert.ok(result.lfHfRatio !== null);
  assert.ok(result.vlfPower !== null);
  assert.ok(result.totalPower !== null);
  assert.ok(result.lfNu !== null);
  assert.ok(result.hfNu !== null);

  // 理論値: LF = 30^2 / 2 = 450, HF = 20^2 / 2 = 200。
  // ただし約850ms間隔の離散拍を4Hzへ線形補間するため、sinc^4(f * 0.85) の減衰を受け、
  // LF ≈ 429 (450 * 0.953), HF ≈ 148 (200 * 0.740), LF/HF ≈ 2.90 となる。
  const expectedLf = 450 * 0.953;
  const expectedHf = 200 * 0.74;
  const expectedRatio = expectedLf / expectedHf;
  assert.ok(
    result.lfPower >= expectedLf * 0.85 && result.lfPower <= expectedLf * 1.15,
    `Expected lfPower near ${expectedLf.toFixed(1)} (±15%), got ${result.lfPower}`,
  );
  assert.ok(
    result.hfPower >= expectedHf * 0.85 && result.hfPower <= expectedHf * 1.15,
    `Expected hfPower near ${expectedHf.toFixed(1)} (±15%), got ${result.hfPower}`,
  );
  assert.ok(
    result.lfHfRatio >= expectedRatio * 0.85 && result.lfHfRatio <= expectedRatio * 1.15,
    `Expected lfHfRatio near ${expectedRatio.toFixed(2)} (±15%), got ${result.lfHfRatio}`,
  );

  // 4Hz相当（250ms間隔）で密にサンプリングした場合は補間減衰がなく、理論値 450 / 200 / 2.25 (±15%) に一致する
  const densePoints: MetricPoint[] = [];
  for (let tMs = 0; tMs <= 320_000; tMs += 250) {
    const tSec = tMs / 1000;
    const rr = 850 + 30 * Math.sin(2 * Math.PI * 0.1 * tSec) + 20 * Math.sin(2 * Math.PI * 0.25 * tSec);
    densePoints.push({ timestamp: 1_000_000 + tMs, value: rr });
  }
  const denseResult = analyzeHrvFromRrPoints(densePoints);
  assert.ok(denseResult.lfPower !== null && denseResult.lfPower >= 450 * 0.85 && denseResult.lfPower <= 450 * 1.15);
  assert.ok(denseResult.hfPower !== null && denseResult.hfPower >= 200 * 0.85 && denseResult.hfPower <= 200 * 1.15);
  assert.ok(denseResult.lfHfRatio !== null && denseResult.lfHfRatio >= 2.25 * 0.85 && denseResult.lfHfRatio <= 2.25 * 1.15);

  // PSD範囲が 0.0 .. 0.50 Hz であり、NaN/Infinity を含まないこと
  assert.ok(result.psd.length > 0);
  assert.equal(result.psd[0].freqHz, 0);
  assert.ok(result.psd[result.psd.length - 1].freqHz <= 0.5);
  for (const pt of result.psd) {
    assert.ok(Number.isFinite(pt.freqHz) && Number.isFinite(pt.power));
  }
});

test("detects and interpolates spike artifacts and out-of-range beats", () => {
  const cleanPoints = generateSyntheticRrPoints(320);
  const cleanResult = analyzeHrvFromRrPoints(cleanPoints);

  // 生理学的範囲外（250ms, 2500ms）および局所中央値から20%超のスパイク（1500ms）を混入
  const noisyPoints = cleanPoints.map((p, idx) => {
    if (idx === 40) return { ...p, value: 250 };
    if (idx === 80) return { ...p, value: 2500 };
    if (idx === 120 || idx === 200) return { ...p, value: 1500 };
    return { ...p };
  });

  const noisyResult = analyzeHrvFromRrPoints(noisyPoints);
  assert.ok(noisyResult.artifactRatio > 0);
  assert.ok(noisyResult.lfPower !== null && cleanResult.lfPower !== null);
  assert.ok(noisyResult.hfPower !== null && cleanResult.hfPower !== null);

  // スパイク補間によりLF・HFパワーが大きく崩れないこと
  assert.ok(Math.abs(noisyResult.lfPower - cleanResult.lfPower) / cleanResult.lfPower < 0.15);
  assert.ok(Math.abs(noisyResult.hfPower - cleanResult.hfPower) / cleanResult.hfPower < 0.15);
});

test("returns insufficient confidence under 60s while preserving time-domain metrics", () => {
  const shortPoints = generateSyntheticRrPoints(45);
  const result = analyzeHrvFromRrPoints(shortPoints);

  assert.equal(result.confidence, "insufficient");
  assert.equal(result.vlfPower, null);
  assert.equal(result.lfPower, null);
  assert.equal(result.hfPower, null);
  assert.equal(result.totalPower, null);
  assert.equal(result.lfHfRatio, null);
  assert.equal(result.lfNu, null);
  assert.equal(result.hfNu, null);
  assert.deepEqual(result.psd, []);

  // 4拍以上あるため時間領域指標は算出される
  assert.ok(result.rmssdMs !== null);
  assert.ok(result.sdnnMs !== null);
  assert.ok(result.pnn50 !== null);
});

test("computes pNN50 accurately for known successive RR differences", () => {
  // 800msと860msを交互に並べる（すべての隣接差が60ms > 50ms => pNN50 = 100%）
  const points: MetricPoint[] = [];
  let ts = 10_000;
  for (let i = 0; i < 40; i += 1) {
    const val = i % 2 === 0 ? 800 : 860;
    points.push({ timestamp: ts, value: val });
    ts += val;
  }
  const result = analyzeHrvFromRrPoints(points);
  assert.equal(result.pnn50, 100);
  assert.equal(result.rmssdMs, 60);
});

test("splits segments on gaps > 5 seconds without interpolating across the gap", () => {
  // 150秒 + 8秒ギャップ + 150秒 の計308秒データ
  const seg1 = generateSyntheticRrPoints(150, undefined, 1_000_000);
  const seg2Start = seg1[seg1.length - 1].timestamp + 8_000;
  const seg2 = generateSyntheticRrPoints(150, undefined, seg2Start);
  const combined = [...seg1, ...seg2];

  const result = analyzeHrvFromRrPoints(combined);
  assert.equal(result.confidence, "high");
  assert.ok(result.lfPower !== null && result.lfPower >= 350 && result.lfPower <= 520);
  assert.ok(result.hfPower !== null && result.hfPower >= 120 && result.hfPower <= 230);

  // 35秒 + 8秒ギャップ + 35秒 の場合、合計時間は78秒だが各区間が60秒未満のため周波数解析は不可
  const short1 = generateSyntheticRrPoints(35, undefined, 2_000_000);
  const short2Start = short1[short1.length - 1].timestamp + 8_000;
  const short2 = generateSyntheticRrPoints(35, undefined, short2Start);
  const shortSplit = analyzeHrvFromRrPoints([...short1, ...short2]);
  assert.equal(shortSplit.confidence, "insufficient");
  assert.equal(shortSplit.insufficientReason, "gap_interrupted");
  assert.ok(shortSplit.durationSec >= 60);
  assert.ok(shortSplit.continuousDurationSec < 40);
  assert.ok(shortSplit.longestContinuousDurationSec < 40);
  assert.equal(shortSplit.lfPower, null);
});

test("never rounds sub-60s duration up to 60 in continuousDurationSec and enters low confidence at 60.0s", () => {
  const startMs = 3_000_000;
  const near60: MetricPoint[] = [];
  for (let i = 0; i < 75; i += 1) {
    near60.push({ timestamp: startMs + (i / 74) * 59_950, value: 800 });
  }
  const resBefore = analyzeHrvFromRrPoints(near60);
  assert.equal(resBefore.confidence, "insufficient");
  assert.equal(resBefore.insufficientReason, "short_duration");
  assert.ok(resBefore.continuousDurationSec < 60);

  const exact60: MetricPoint[] = [];
  for (let i = 0; i < 76; i += 1) {
    exact60.push({ timestamp: startMs + (i / 75) * 60_000, value: 800 });
  }
  const resAt60 = analyzeHrvFromRrPoints(exact60);
  assert.equal(resAt60.confidence, "low");
  assert.equal(resAt60.insufficientReason, null);
  assert.ok(resAt60.lfPower !== null);
  assert.ok(resAt60.hfPower !== null);
});

test("reports few_beats when continuous span >= 60s has fewer than 30 valid beats", () => {
  const startMs = 4_000_000;
  const sparse: MetricPoint[] = [];
  for (let i = 0; i < 20; i += 1) {
    sparse.push({ timestamp: startMs + i * 3_500, value: 900 });
  }
  const result = analyzeHrvFromRrPoints(sparse);
  assert.equal(result.confidence, "insufficient");
  assert.equal(result.insufficientReason, "few_beats");
  assert.ok(result.continuousDurationSec >= 60);
  assert.equal(result.validBeats, 20);
});

test("extractRrPointsFromSamples and analyzeRecordingHrv generate sliding timeline for >300s recordings", () => {
  // 480秒（8分）の録音サンプル列を構築
  const rawPoints = generateSyntheticRrPoints(480, undefined, 5_000_000);
  const samples: RecordedHeartRateSample[] = [];

  // 2拍ずつパケットにまとめてサンプル化（逆順入力でも時系列に整列されるか検証）
  for (let i = 0; i + 1 < rawPoints.length; i += 2) {
    samples.push({
      deviceId: "test-device",
      bpm: 71,
      rrIntervalsMs: [rawPoints[i].value, rawPoints[i + 1].value],
      energyExpended: null,
      sensorContactDetected: true,
      batteryPercent: 100,
      timestampMs: rawPoints[i + 1].timestamp,
    });
  }
  const reversedSamples = [...samples].reverse();

  const extracted = extractRrPointsFromSamples(reversedSamples);
  assert.ok(extracted.length === samples.length * 2);
  for (let i = 1; i < extracted.length; i += 1) {
    assert.ok(extracted[i].timestamp >= extracted[i - 1].timestamp);
  }

  const { overall, timeline } = analyzeRecordingHrv(reversedSamples);
  assert.equal(overall.confidence, "high");
  assert.ok(timeline.length >= 3, `Expected >= 3 timeline points for 480s recording, got ${timeline.length}`);
  for (const pt of timeline) {
    assert.ok(Number.isFinite(pt.lfHfRatio) && pt.lfHfRatio > 0);
    assert.ok(Number.isFinite(pt.lfPower) && pt.lfPower > 0);
    assert.ok(Number.isFinite(pt.hfPower) && pt.hfPower > 0);
  }
});

test("analyzes real recorded session fixture end-to-end", () => {
  const gz = readFileSync(new URL("./__fixtures__/2026-12-14_1.json.gz", import.meta.url));
  const samples = JSON.parse(gunzipSync(gz).toString("utf8")) as RecordedHeartRateSample[];
  assert.equal(samples.length, 5882);

  const rrPoints = extractRrPointsFromSamples(samples);
  assert.equal(rrPoints.length, 5163);
  for (let i = 1; i < rrPoints.length; i += 1) {
    assert.ok(rrPoints[i].timestamp >= rrPoints[i - 1].timestamp);
  }

  const { overall, timeline } = analyzeRecordingHrv(samples);
  assert.equal(overall.confidence, "high");
  assert.equal(overall.validBeats, 5163);
  assert.ok(overall.artifactRatio > 0 && overall.artifactRatio < 0.05);

  const numericMetrics = [
    overall.vlfPower,
    overall.lfPower,
    overall.hfPower,
    overall.totalPower,
    overall.lfHfRatio,
    overall.lfNu,
    overall.hfNu,
    overall.pnn50,
    overall.rmssdMs,
    overall.sdnnMs,
  ];
  for (const value of numericMetrics) {
    assert.ok(value !== null && Number.isFinite(value));
  }

  assert.ok(overall.lfPower! >= 400 && overall.lfPower! <= 560);
  assert.ok(overall.hfPower! >= 130 && overall.hfPower! <= 200);
  assert.ok(overall.lfHfRatio! >= 2.4 && overall.lfHfRatio! <= 3.4);
  assert.ok(overall.rmssdMs! >= 38 && overall.rmssdMs! <= 47);
  assert.ok(overall.sdnnMs! >= 46 && overall.sdnnMs! <= 56);
  assert.ok(overall.pnn50! >= 12 && overall.pnn50! <= 18);

  assert.equal(overall.psd.length, 129);
  assert.ok(timeline.length >= 60);
  for (const pt of timeline) {
    assert.ok(Number.isFinite(pt.lfHfRatio) && pt.lfHfRatio > 0);
    assert.ok(Number.isFinite(pt.lfPower) && pt.lfPower > 0);
    assert.ok(Number.isFinite(pt.hfPower) && pt.hfPower > 0);
  }
});

test("appendHrvRrHistory preserves >=300s span across beat boundaries and elevated HR", () => {
  // ~800ms RR intervals over 320s (non-300s-aligned)
  let history: MetricPoint[] = [];
  const startMs = 6_000_000;
  for (let t = 0; t <= 320_000; t += 800) {
    history = appendHrvRrHistory(history, [{ timestamp: startMs + t, value: 800 }]);
  }
  const normalRes = analyzeHrvFromRrPoints(history);
  assert.equal(normalRes.confidence, "high");
  assert.ok(normalRes.durationSec >= 300);
  assert.ok(normalRes.vlfPower !== null);

  // Elevated HR: 150 bpm (400ms RR => 750+ beats in 300s, exceeding old 600 limit)
  let fastHistory: MetricPoint[] = [];
  for (let t = 0; t <= 320_000; t += 400) {
    fastHistory = appendHrvRrHistory(fastHistory, [{ timestamp: startMs + t, value: 400 }]);
  }
  const fastRes = analyzeHrvFromRrPoints(fastHistory);
  assert.equal(fastRes.confidence, "high");
  assert.ok(fastRes.durationSec >= 300);
  assert.ok(fastRes.validBeats >= 750);
});

test("floors durationSec across 180s VLF and 300s high-confidence thresholds", () => {
  const startMs = 7_000_000;
  const at179_95: MetricPoint[] = [];
  for (let i = 0; i < 225; i += 1) {
    at179_95.push({ timestamp: startMs + (i / 224) * 179_950, value: 800 });
  }
  const res179 = analyzeHrvFromRrPoints(at179_95);
  assert.ok(res179.durationSec < 180);
  assert.equal(res179.vlfPower, null);

  const at299_95: MetricPoint[] = [];
  for (let i = 0; i < 375; i += 1) {
    at299_95.push({ timestamp: startMs + (i / 374) * 299_950, value: 800 });
  }
  const res299 = analyzeHrvFromRrPoints(at299_95);
  assert.ok(res299.durationSec < 300);
  assert.equal(res299.confidence, "medium");

  const at300: MetricPoint[] = [];
  for (let i = 0; i < 376; i += 1) {
    at300.push({ timestamp: startMs + (i / 375) * 300_000, value: 800 });
  }
  const res300 = analyzeHrvFromRrPoints(at300);
  assert.ok(res300.durationSec >= 300);
  assert.equal(res300.confidence, "high");
});

test("live streaming of real recording fixture reaches high confidence without 300s medium mismatch", () => {
  const gz = readFileSync(new URL("./__fixtures__/2026-12-14_1.json.gz", import.meta.url));
  const samples = JSON.parse(gunzipSync(gz).toString("utf8")) as RecordedHeartRateSample[];

  let history: MetricPoint[] = [];
  let highCount = 0;
  let mismatchCount = 0;

  for (const sample of samples) {
    if (sample.rrIntervalsMs.length > 0) {
      history = appendHrvRrHistory(
        history,
        rrIntervalsToPoints(sample.timestampMs, sample.rrIntervalsMs),
      );
    }
    const res = analyzeHrvFromRrPoints(history);
    if (res.confidence === "high") highCount += 1;
    if (Math.floor(res.durationSec) >= 300 && res.confidence === "medium") {
      mismatchCount += 1;
    }
  }

  assert.ok(highCount > 0, "Expected live fixture stream to reach high confidence");
  assert.equal(mismatchCount, 0);
});

test("isHrvAnalysisMethod validates supported methods", () => {
  assert.equal(isHrvAnalysisMethod("welch"), true);
  assert.equal(isHrvAnalysisMethod("lomb-scargle"), true);
  assert.equal(isHrvAnalysisMethod("unknown"), false);
  assert.equal(isHrvAnalysisMethod(null), false);
});

test("computes Lomb-Scargle PSD accurately on synthetic 320s and gapped 35s+8s+35s data", () => {
  const cleanPoints = generateSyntheticRrPoints(320);
  const cleanRes = analyzeHrvFromRrPoints(cleanPoints, "lomb-scargle");
  assert.equal(cleanRes.method, "lomb-scargle");
  assert.equal(cleanRes.confidence, "high");
  assert.equal(cleanRes.psd.length, 129);
  assert.ok(cleanRes.lfPower !== null && cleanRes.lfPower >= 450 * 0.9 && cleanRes.lfPower <= 450 * 1.1);
  assert.ok(cleanRes.hfPower !== null && cleanRes.hfPower >= 200 * 0.9 && cleanRes.hfPower <= 200 * 1.1);
  assert.ok(cleanRes.lfHfRatio !== null && cleanRes.lfHfRatio >= 2.25 * 0.9 && cleanRes.lfHfRatio <= 2.25 * 1.1);
  for (const pt of cleanRes.psd) {
    assert.ok(Number.isFinite(pt.freqHz) && Number.isFinite(pt.power));
  }

  // 35s + 8s gap + 35s: Welch stays insufficient, Lomb-Scargle succeeds in low confidence
  const seg1 = generateSyntheticRrPoints(35, undefined, 8_000_000);
  const seg2 = generateSyntheticRrPoints(35, undefined, seg1[seg1.length - 1].timestamp + 8_000);
  const gapped = [...seg1, ...seg2];

  const welchGapped = analyzeHrvFromRrPoints(gapped, "welch");
  assert.equal(welchGapped.confidence, "insufficient");

  const lsGapped = analyzeHrvFromRrPoints(gapped, "lomb-scargle");
  assert.equal(lsGapped.method, "lomb-scargle");
  assert.equal(lsGapped.confidence, "low");
  assert.ok(lsGapped.lfPower !== null && lsGapped.lfPower >= 350 && lsGapped.lfPower <= 550);
  assert.ok(lsGapped.hfPower !== null && lsGapped.hfPower >= 140 && lsGapped.hfPower <= 280);
});

test("Lomb-Scargle rejects extreme dropout windows with insufficient active RR data", () => {
  // 12s data (500ms RR => ~25 beats) + 55s gap + 12s data (500ms RR => ~25 beats):
  // >= 30 valid beats and >= 60s span, but active RR (~25s) < 30s so PSD returns null
  const seg1 = generateSyntheticRrPoints(12, () => 500, 9_000_000);
  const seg2 = generateSyntheticRrPoints(12, () => 500, seg1[seg1.length - 1].timestamp + 55_000);
  const res = analyzeHrvFromRrPoints([...seg1, ...seg2], "lomb-scargle");
  assert.equal(res.confidence, "insufficient");
  assert.equal(res.insufficientReason, "gap_interrupted");
});

test("Lomb-Scargle analyzes real recording fixture and reduces live insufficient ticks vs Welch", () => {
  const gz = readFileSync(new URL("./__fixtures__/2026-12-14_1.json.gz", import.meta.url));
  const samples = JSON.parse(gunzipSync(gz).toString("utf8")) as RecordedHeartRateSample[];

  const { overall, timeline } = analyzeRecordingHrv(samples, "lomb-scargle");
  assert.equal(overall.method, "lomb-scargle");
  assert.equal(overall.confidence, "high");
  assert.ok(overall.lfPower !== null && Number.isFinite(overall.lfPower));
  assert.ok(overall.hfPower !== null && Number.isFinite(overall.hfPower));
  assert.ok(overall.lfHfRatio !== null && Number.isFinite(overall.lfHfRatio));
  assert.ok(timeline.length >= 60);

  let history: MetricPoint[] = [];
  let welchInsufficientAfter60 = 0;
  let lsInsufficientAfter60 = 0;
  const t0 = samples[0].timestampMs;

  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    if (sample.rrIntervalsMs.length > 0) {
      history = appendHrvRrHistory(
        history,
        rrIntervalsToPoints(sample.timestampMs, sample.rrIntervalsMs),
      );
    }
    if (index % 10 === 0 && (sample.timestampMs - t0) / 1000 >= 60) {
      if (analyzeHrvFromRrPoints(history, "welch").confidence === "insufficient") {
        welchInsufficientAfter60 += 1;
      }
      if (analyzeHrvFromRrPoints(history, "lomb-scargle").confidence === "insufficient") {
        lsInsufficientAfter60 += 1;
      }
    }
  }

  assert.ok(
    lsInsufficientAfter60 < welchInsufficientAfter60 / 2,
    `Expected Lomb-Scargle insufficient ticks (${lsInsufficientAfter60}) to be much lower than Welch (${welchInsufficientAfter60})`,
  );
});
