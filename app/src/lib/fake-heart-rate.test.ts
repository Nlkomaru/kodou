import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { computeReplayDelayMs, DEFAULT_FAKE_HR_CONFIG, generateNextFakeReading } from "./fake-heart-rate.ts";
import type { RecordedHeartRateSample } from "./heart-rate-types.ts";

test("clamps generated BPM within physiological bounds", () => {
  const low = generateNextFakeReading(
    { ...DEFAULT_FAKE_HR_CONFIG, meanBpm: 5, stdDevBpm: 0, rsaEnabled: false },
    { prevBpm: null, elapsedMs: 0 },
    () => 0.5,
  );
  assert.equal(low.bpm, 30);

  const high = generateNextFakeReading(
    { ...DEFAULT_FAKE_HR_CONFIG, meanBpm: 300, stdDevBpm: 0, rsaEnabled: false },
    { prevBpm: null, elapsedMs: 0 },
    () => 0.5,
  );
  assert.equal(high.bpm, 220);
});

test("derives RR intervals inversely from BPM and notification interval", () => {
  // 60 BPM => 1000ms/beat, 2000ms interval => 2 beats around 1000ms
  const reading = generateNextFakeReading(
    { ...DEFAULT_FAKE_HR_CONFIG, meanBpm: 60, stdDevBpm: 0, intervalMs: 2000, rsaEnabled: false },
    { prevBpm: 60, elapsedMs: 0 },
    () => 0.5,
  );
  assert.equal(reading.bpm, 60);
  assert.equal(reading.rrIntervalsMs.length, 2);
  assert.deepEqual(reading.rrIntervalsMs, [1000, 1000]);
  assert.equal(reading.deviceId, "demo-rng");
});

test("applies respiratory sinus arrhythmia modulation when enabled", () => {
  const noRsa = generateNextFakeReading(
    { ...DEFAULT_FAKE_HR_CONFIG, meanBpm: 70, stdDevBpm: 0, rsaEnabled: false },
    { prevBpm: null, elapsedMs: 1136 },
    () => 0.5,
  );
  const withRsa = generateNextFakeReading(
    { ...DEFAULT_FAKE_HR_CONFIG, meanBpm: 70, stdDevBpm: 0, rsaEnabled: true },
    { prevBpm: null, elapsedMs: 1136 },
    () => 0.5,
  );
  assert.equal(noRsa.bpm, 70);
  assert.ok(withRsa.bpm > noRsa.bpm);
});

test("computes replay delay with speed scaling and clamping", () => {
  assert.equal(computeReplayDelayMs(1000, 2000, 1), 1000);
  assert.equal(computeReplayDelayMs(1000, 2000, 2), 500);
  assert.equal(computeReplayDelayMs(1000, 1010, 4), 50);
  assert.equal(computeReplayDelayMs(1000, 60_000, 1), 5000);
});

test("computes bounded replay delays across real recording fixture", () => {
  const gz = readFileSync(new URL("./__fixtures__/2026-12-14_1.json.gz", import.meta.url));
  const samples = JSON.parse(gunzipSync(gz).toString("utf8")) as RecordedHeartRateSample[];
  assert.equal(samples.length, 5882);

  for (const speed of [1, 2]) {
    for (let i = 1; i < samples.length; i += 1) {
      const delay = computeReplayDelayMs(samples[i - 1].timestampMs, samples[i].timestampMs, speed);
      assert.ok(Number.isInteger(delay));
      assert.ok(delay >= 50 && delay <= 5000, `Unexpected replay delay ${delay} at index ${i}`);
    }
  }
});
