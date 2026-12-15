import { useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { useAtom, useAtomValue, useSetAtom } from "jotai";
import { computeReplayDelayMs, generateNextFakeReading } from "@/lib/fake-heart-rate";
import { isTauriRuntime } from "@/lib/heart-rate";
import type { RecordedHeartRateSample } from "@/lib/heart-rate-types";
import {
  fakeHrConfigAtom,
  fakeHrEnabledAtom,
  fakeHrModeAtom,
  replayErrorAtom,
  replayProgressAtom,
  replayTargetAtom,
} from "@/state/fake-hr";
import { applyReadingAtom, bleStatusAtom, clearReadingAtom, disconnectedStatus } from "@/state/heart-rate";

// デモモードの心拍データ生成・履歴リプレイを一手に引き受ける hook。
// App 直下で1度だけ呼び、ページ遷移してもデモ送信が途切れないようにする。
export function useFakeHeartRate() {
  const [enabled, setEnabled] = useAtom(fakeHrEnabledAtom);
  const mode = useAtomValue(fakeHrModeAtom);
  const config = useAtomValue(fakeHrConfigAtom);
  const replayTarget = useAtomValue(replayTargetAtom);
  const [bleStatus, setBleStatus] = useAtom(bleStatusAtom);
  const applyReading = useSetAtom(applyReadingAtom);
  const clearReading = useSetAtom(clearReadingAtom);
  const setReplayProgress = useSetAtom(replayProgressAtom);
  const setReplayError = useSetAtom(replayErrorAtom);

  // RNG パラメータ・リプレイ速度・ループ設定はタイマー再起動なしで即座に反映できるよう ref で持つ。
  const configRef = useRef(config);
  configRef.current = config;

  const bleStatusRef = useRef(bleStatus);
  bleStatusRef.current = bleStatus;

  const prevEnabledRef = useRef(false);

  useEffect(() => {
    const wasEnabled = prevEnabledRef.current;
    prevEnabledRef.current = enabled;

    if (!enabled) {
      if (wasEnabled) {
        setReplayProgress(null);
        clearReading();
      }
      return;
    }

    let cancelled = false;
    setReplayError("");

    // デモ開始直後は実機とデモの値が混ざらないよう、履歴をクリアする。
    // 実機 BLE が動いていれば停止して排他制御を保つ。
    if (!wasEnabled) {
      clearReading();
      const activeBle = bleStatusRef.current.state;
      if (
        isTauriRuntime() &&
        (activeBle === "connected" ||
          activeBle === "connecting" ||
          activeBle === "reconnecting" ||
          activeBle === "scanning")
      ) {
        void invoke("stop_heart_rate_monitor").catch(() => undefined);
        setBleStatus(disconnectedStatus);
      }
    }

    if (mode === "rng") {
      setReplayProgress(null);
      const startedAt = Date.now();
      let prevBpm: number | null = null;

      const emitOnce = () => {
        if (cancelled) return;
        const reading = generateNextFakeReading(configRef.current, {
          prevBpm,
          elapsedMs: Date.now() - startedAt,
        });
        prevBpm = reading.bpm;
        applyReading(reading);
      };

      emitOnce();
      const intervalMs = Math.max(200, config.intervalMs);
      const timer = window.setInterval(emitOnce, intervalMs);

      return () => {
        cancelled = true;
        window.clearInterval(timer);
      };
    }

    // 履歴リプレイモード
    if (!replayTarget) {
      setReplayError("リプレイする記録ファイルを選択してください。");
      setEnabled(false);
      return;
    }

    if (!isTauriRuntime()) {
      setReplayError("履歴リプレイは Tauri アプリ上で利用できます。");
      setEnabled(false);
      return;
    }

    let replayTimer: number | undefined;

    const startReplay = async () => {
      try {
        const samples = await invoke<RecordedHeartRateSample[]>("read_recording_data", {
          path: replayTarget.path,
        });
        if (cancelled) return;

        if (samples.length === 0) {
          setReplayError("選択した記録ファイルに有効な心拍データがありませんでした。");
          setEnabled(false);
          return;
        }

        const step = (index: number) => {
          if (cancelled) return;
          const sample = samples[index];
          setReplayProgress({ currentIndex: index + 1, total: samples.length });
          applyReading({
            deviceId: "demo-replay",
            bpm: sample.bpm,
            rrIntervalsMs: sample.rrIntervalsMs,
            energyExpended: sample.energyExpended,
            sensorContactDetected: sample.sensorContactDetected,
            batteryPercent: sample.batteryPercent,
          });

          const nextIndex = index + 1;
          if (nextIndex >= samples.length) {
            if (configRef.current.replayLoop) {
              const wrapDelay = Math.max(200, Math.round(1000 / Math.max(0.1, configRef.current.replaySpeed)));
              replayTimer = window.setTimeout(() => step(0), wrapDelay);
            } else {
              setEnabled(false);
            }
            return;
          }

          const delay = computeReplayDelayMs(
            sample.timestampMs,
            samples[nextIndex].timestampMs,
            configRef.current.replaySpeed,
          );
          replayTimer = window.setTimeout(() => step(nextIndex), delay);
        };

        step(0);
      } catch (error) {
        if (cancelled) return;
        setReplayError(String(error));
        setEnabled(false);
      }
    };

    void startReplay();

    return () => {
      cancelled = true;
      if (replayTimer !== undefined) {
        window.clearTimeout(replayTimer);
      }
    };
  }, [
    enabled,
    mode,
    config.intervalMs,
    replayTarget,
    applyReading,
    clearReading,
    setBleStatus,
    setEnabled,
    setReplayError,
    setReplayProgress,
  ]);
}
