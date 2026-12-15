import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { useAtomValue, useSetAtom } from "jotai";
import { HrvAnalysisPanel } from "@/components/hrv-analysis-panel/hrv-analysis-panel";
import { RecordingList } from "@/components/recording-list/recording-list";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isTauriRuntime } from "@/lib/heart-rate";
import type { RecordedHeartRateSample, RecordingFile } from "@/lib/heart-rate-types";
import {
  analyzeRecordingHrv,
  type HrvFrequencyAnalysis,
  type HrvTimelinePoint,
} from "@/lib/hrv-frequency";
import { fakeHrEnabledAtom, fakeHrModeAtom, replayTargetAtom } from "@/state/fake-hr";
import { recordingPathAtom } from "@/state/heart-rate";

type RecordingAnalysisState = {
  overall: HrvFrequencyAnalysis;
  timeline: HrvTimelinePoint[];
};

export function HistoryPage() {
  const recordingPath = useAtomValue(recordingPathAtom);
  const demoEnabled = useAtomValue(fakeHrEnabledAtom);
  const demoMode = useAtomValue(fakeHrModeAtom);
  const replayTarget = useAtomValue(replayTargetAtom);
  const setDemoEnabled = useSetAtom(fakeHrEnabledAtom);
  const setDemoMode = useSetAtom(fakeHrModeAtom);
  const setReplayTarget = useSetAtom(replayTargetAtom);

  const [recordings, setRecordings] = useState<RecordingFile[]>([]);
  const [error, setError] = useState("");
  const [analysisTarget, setAnalysisTarget] = useState<RecordingFile | null>(null);
  const [analysisResult, setAnalysisResult] = useState<RecordingAnalysisState | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  // 記録の開始・停止でファイルが増えるため、recordingPathの変化も再取得のきっかけにする。
  useEffect(() => {
    if (!isTauriRuntime()) return;

    invoke<RecordingFile[]>("list_recordings")
      .then(setRecordings)
      .catch((listError) => setError(String(listError)));
  }, [recordingPath]);

  // OSのファイルエクスプローラーで、該当ファイルを選択した状態でフォルダを開く。
  const handleReveal = useCallback((path: string) => {
    revealItemInDir(path).catch((revealError) => setError(String(revealError)));
  }, []);

  const handleReplay = useCallback(
    (recording: RecordingFile) => {
      setReplayTarget({ path: recording.path, name: recording.name });
      setDemoMode("replay");
      setDemoEnabled(true);
    },
    [setDemoEnabled, setDemoMode, setReplayTarget],
  );

  const handleStopReplay = useCallback(() => {
    setDemoEnabled(false);
  }, [setDemoEnabled]);

  // 記録ファイルを読み込んでHRV周波数解析を実行し、ダイアログに表示する。
  const handleAnalyze = useCallback(async (recording: RecordingFile) => {
    setAnalysisTarget(recording);
    setAnalysisResult(null);
    setAnalysisError("");
    setAnalysisLoading(true);
    try {
      const samples = await invoke<RecordedHeartRateSample[]>("read_recording_data", {
        path: recording.path,
      });
      setAnalysisResult(analyzeRecordingHrv(samples));
    } catch (analyzeError) {
      setAnalysisError(String(analyzeError));
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  const handleCloseAnalysis = useCallback((open: boolean) => {
    if (!open) {
      setAnalysisTarget(null);
      setAnalysisResult(null);
      setAnalysisError("");
      setAnalysisLoading(false);
    }
  }, []);

  const replayingPath = demoEnabled && demoMode === "replay" ? (replayTarget?.path ?? null) : null;

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-xs text-destructive">{error}</p>}
      <RecordingList
        recordings={recordings}
        activePath={recordingPath}
        replayingPath={replayingPath}
        onReveal={handleReveal}
        onReplay={handleReplay}
        onStopReplay={handleStopReplay}
        onAnalyze={handleAnalyze}
      />

      <Dialog open={analysisTarget !== null} onOpenChange={handleCloseAnalysis}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{analysisTarget?.name ?? "HRV 解析"}</DialogTitle>
            <DialogDescription>
              記録されたRR間隔データに基づく周波数領域解析結果
            </DialogDescription>
          </DialogHeader>
          {analysisLoading && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              記録データを読み込んで解析しています...
            </p>
          )}
          {analysisError && (
            <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              {analysisError}
            </p>
          )}
          {analysisResult && (
            <HrvAnalysisPanel
              analysis={analysisResult.overall}
              timeline={analysisResult.timeline}
              collapsible={false}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
