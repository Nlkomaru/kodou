import { Activity, ChartColumn, Circle, FileText, FolderOpen, Play, Square } from "lucide-react";
import { css } from "@styled-system/css";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RecordingFile } from "@/lib/heart-rate-types";
import {
  formatBpm,
  formatFileSize,
  formatRecordingDate,
  formatRecordingRange,
  formatRecordingTime,
  groupRecordingsByDate,
} from "@/lib/recordings";

export interface RecordingListProps {
  recordings: RecordingFile[];
  // 記録中のファイルパス。一覧の中で該当行に「記録中」を出すために使う。
  activePath?: string | null;
  // リプレイ再生中のファイルパス。該当行のボタンを「停止」に切り替える。
  replayingPath?: string | null;
  // ファイルをOSのエクスプローラーで開く。
  onReveal: (path: string) => void;
  // 指定ファイルで履歴リプレイを開始する。
  onReplay?: (recording: RecordingFile) => void;
  // 履歴リプレイを停止する。
  onStopReplay?: () => void;
  // 指定ファイルのHRV周波数解析を実行する。
  onAnalyze?: (recording: RecordingFile) => void;
}

export function RecordingList({
  recordings,
  activePath,
  replayingPath,
  onReveal,
  onReplay,
  onStopReplay,
  onAnalyze,
}: RecordingListProps) {
  if (recordings.length === 0) {
    return (
      <div
        className={css({
          display: "flex",
          minH: "256px",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "3",
          rounded: "panel",
          borderWidth: "thin",
          borderStyle: "solid",
          borderColor: "border.subtle",
          bg: "bg.panel",
          p: "8",
          textAlign: "center",
        })}
      >
        <ChartColumn className={css({ w: "32px", h: "32px", color: "fg.muted" })} aria-hidden="true" />
        <p className={css({ fontSize: "sm", fontWeight: "medium", color: "fg.secondary" })}>
          まだ記録がありません。
        </p>
        <p className={css({ fontSize: "xs", color: "fg.muted" })}>
          心拍センサーへ接続すると、Parquetファイルとして自動で記録されます。
        </p>
      </div>
    );
  }

  return (
    <div className={css({ display: "flex", flexDirection: "column", gap: "5" })}>
      {groupRecordingsByDate(recordings).map((group) => (
        <section
          key={group.date}
          className={css({ display: "flex", flexDirection: "column", gap: "2" })}
        >
          <h2 className={css({ fontSize: "xs", fontWeight: "medium", color: "fg.muted" })}>
            {formatRecordingDate(group.date)}
          </h2>
          <ul className={css({ display: "flex", flexDirection: "column", gap: "2" })}>
            {group.recordings.map((recording) => (
              <RecordingRow
                key={recording.path}
                recording={recording}
                isRecording={recording.path === activePath}
                isReplaying={recording.path === replayingPath}
                onReveal={onReveal}
                onReplay={onReplay}
                onStopReplay={onStopReplay}
                onAnalyze={onAnalyze}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

interface RecordingRowProps {
  recording: RecordingFile;
  isRecording: boolean;
  isReplaying: boolean;
  onReveal: (path: string) => void;
  onReplay?: (recording: RecordingFile) => void;
  onStopReplay?: () => void;
  onAnalyze?: (recording: RecordingFile) => void;
}

function RecordingRow({
  recording,
  isRecording,
  isReplaying,
  onReveal,
  onReplay,
  onStopReplay,
  onAnalyze,
}: RecordingRowProps) {
  const { summary } = recording;

  return (
    <li
      className={css({
        display: "flex",
        alignItems: "center",
        gap: "3",
        rounded: "panel",
        borderWidth: "thin",
        borderStyle: "solid",
        borderColor: "border.subtle",
        bg: "bg.panel",
        px: "6",
        py: "4",
        transitionProperty: "border-color, background-color",
        transitionDuration: "fast",
        _hover: {
          borderColor: "border.interactive",
        },
      })}
    >
      <FileText
        className={css({ w: "16px", h: "16px", flexShrink: 0, color: "fg.muted" })}
        aria-hidden="true"
      />
      <div className={css({ display: "flex", minW: "0", flexDirection: "column", gap: "0.5" })}>
        <span
          className={css({
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontSize: "sm",
            fontWeight: "medium",
            color: "fg.DEFAULT",
          })}
        >
          {recording.name}
        </span>
        <span className={css({ fontFamily: "mono", fontSize: "xs", color: "fg.muted" })}>
          {/* 記録中のファイルは中身を読めないので、時間帯の代わりに最終更新時刻を出す。 */}
          {summary
            ? formatRecordingRange(summary.startedAtMs, summary.endedAtMs)
            : formatRecordingTime(recording.modifiedMs)}
          {" ・ "}
          {formatFileSize(recording.sizeBytes)}
        </span>
      </div>
      <div
        className={css({
          ml: "auto",
          display: "flex",
          flexShrink: 0,
          alignItems: "center",
          gap: "3",
        })}
      >
        {summary && (
          <dl className={css({ display: "flex", alignItems: "flex-end", gap: "3" })}>
            <BpmStat label="最小" value={summary.minBpm} />
            <BpmStat label="平均" value={summary.meanBpm} />
            <BpmStat label="最大" value={summary.maxBpm} />
          </dl>
        )}
        {isRecording && (
          <Badge variant="destructive" className={css({ gap: "1.5" })}>
            <Circle
              className={css({
                w: "8px",
                h: "8px",
                fill: "status.danger.dot",
                color: "status.danger.dot",
                animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
              })}
              aria-hidden="true"
            />
            記録中
          </Badge>
        )}
        {onAnalyze && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRecording}
            onClick={() => onAnalyze(recording)}
          >
            <Activity aria-hidden="true" />
            解析
          </Button>
        )}
        {onReplay && (
          <Button
            type="button"
            variant={isReplaying ? "default" : "outline"}
            size="sm"
            disabled={isRecording}
            onClick={() => (isReplaying ? onStopReplay?.() : onReplay(recording))}
          >
            {isReplaying ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {isReplaying ? "停止" : "リプレイ"}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onReveal(recording.path)}
          title={recording.path}
        >
          <FolderOpen aria-hidden="true" />
          フォルダで開く
        </Button>
      </div>
    </li>
  );
}

// BPMの最小・平均・最大を1つ分表示する。
function BpmStat({ label, value }: { label: string; value: number }) {
  return (
    <div className={css({ display: "flex", flexDirection: "column", alignItems: "center" })}>
      <dt className={css({ fontSize: "2xs", lineHeight: "tight", color: "fg.muted" })}>
        {label}
      </dt>
      <dd
        className={css({
          fontFamily: "mono",
          fontSize: "sm",
          fontWeight: "medium",
          fontVariantNumeric: "tabular-nums",
          color: "fg.DEFAULT",
        })}
      >
        {formatBpm(value)}
      </dd>
    </div>
  );
}
