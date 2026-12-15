import { useId } from "react";
import { FlaskConical } from "lucide-react";
import { css } from "@styled-system/css";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import type { FakeHrConfig, FakeHrMode } from "@/lib/fake-heart-rate";
import type { RecordingFile } from "@/lib/heart-rate-types";
import { SectionHeading } from "./section-heading";

export type DemoModePanelProps = {
  enabled: boolean;
  mode: FakeHrMode;
  config: FakeHrConfig;
  recordings: RecordingFile[];
  selectedReplayPath: string | null;
  progress: { currentIndex: number; total: number } | null;
  error?: string;
  onModeChange: (mode: FakeHrMode) => void;
  onConfigChange: (patch: Partial<FakeHrConfig>) => void;
  onSelectReplay: (recording: RecordingFile) => void;
};

const REPLAY_SPEEDS = [0.5, 1, 2, 4] as const;

// BLE 心拍センサーなしで OSC 送信やチャートを検証するためのデモ設定 UI。
export function DemoModePanel({
  enabled,
  mode,
  config,
  recordings,
  selectedReplayPath,
  progress,
  error,
  onModeChange,
  onConfigChange,
  onSelectReplay,
}: DemoModePanelProps) {
  const rsaSwitchId = useId();
  const loopSwitchId = useId();

  const updateNumber = (key: "meanBpm" | "stdDevBpm" | "intervalMs", raw: string) => {
    const value = Number(raw);
    if (Number.isNaN(value)) return;
    onConfigChange({ [key]: value });
  };

  const fieldStackClass = css({ display: "flex", flexDirection: "column", gap: "1" });
  const fieldLabelClass = css({ fontSize: "xs", color: "fg.muted" });
  const modeBoxClass = css({
    display: "grid",
    gap: "3",
    rounded: "item",
    bg: "bg.subtle",
    borderWidth: "thin",
    borderStyle: "solid",
    borderColor: "border.subtle",
    p: "3",
  });

  return (
    <section className={css({ display: "grid", gap: "3" })}>
      <SectionHeading icon={FlaskConical} label="デモモード" />
      <p className={css({ fontSize: "xs", color: "fg.muted" })}>
        BLE 心拍センサーを使わずに、乱数生成または過去の記録ファイルから心拍データを流し込みます。有効時は実際の BLE 接続を停止します。
      </p>

      {/* データソース切り替え */}
      <div
        role="radiogroup"
        aria-label="デモデータソース"
        className={css({ display: "flex", flexWrap: "wrap", gap: "2" })}
      >
        <Button
          type="button"
          role="radio"
          aria-checked={mode === "rng"}
          variant={mode === "rng" ? "default" : "outline"}
          size="sm"
          onClick={() => onModeChange("rng")}
        >
          乱数生成 (RNG)
        </Button>
        <Button
          type="button"
          role="radio"
          aria-checked={mode === "replay"}
          variant={mode === "replay" ? "default" : "outline"}
          size="sm"
          onClick={() => onModeChange("replay")}
        >
          履歴リプレイ
        </Button>
      </div>

      {mode === "rng" ? (
        <div className={modeBoxClass}>
          <div
            className={css({
              display: "grid",
              gap: "2",
              sm: { gridTemplateColumns: "repeat(3, minmax(0, 1fr))" },
            })}
          >
            <div className={fieldStackClass}>
              <Label className={fieldLabelClass}>平均 BPM</Label>
              <Input
                size="sm"
                type="number"
                min={30}
                max={220}
                value={config.meanBpm}
                onChange={(e) => updateNumber("meanBpm", e.target.value)}
              />
            </div>
            <div className={fieldStackClass}>
              <Label className={fieldLabelClass}>変動幅 (標準偏差)</Label>
              <Input
                size="sm"
                type="number"
                min={0}
                max={40}
                value={config.stdDevBpm}
                onChange={(e) => updateNumber("stdDevBpm", e.target.value)}
              />
            </div>
            <div className={fieldStackClass}>
              <Label className={fieldLabelClass}>通知間隔 (ms)</Label>
              <Input
                size="sm"
                type="number"
                min={200}
                max={5000}
                step={100}
                value={config.intervalMs}
                onChange={(e) => updateNumber("intervalMs", e.target.value)}
              />
            </div>
          </div>

          <div
            className={css({
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "2",
            })}
          >
            <Label htmlFor={rsaSwitchId} className={fieldLabelClass}>
              呼吸性のゆらぎ（RSA）を加える
            </Label>
            <Switch
              id={rsaSwitchId}
              checked={config.rsaEnabled}
              onCheckedChange={(checked) => onConfigChange({ rsaEnabled: checked })}
            />
          </div>
        </div>
      ) : (
        <div className={modeBoxClass}>
          <div
            className={css({
              display: "grid",
              gap: "2",
              sm: { gridTemplateColumns: "repeat(2, minmax(0, 1fr))" },
            })}
          >
            <div className={fieldStackClass}>
              <Label className={fieldLabelClass}>記録ファイル</Label>
              <Select
                value={selectedReplayPath ?? ""}
                onValueChange={(path) => {
                  const found = recordings.find((item) => item.path === path);
                  if (found) onSelectReplay(found);
                }}
                disabled={recordings.length === 0}
              >
                <SelectTrigger size="sm" className={css({ w: "full" })}>
                  <SelectValue
                    placeholder={recordings.length === 0 ? "記録ファイルがありません" : "記録ファイルを選択"}
                  />
                </SelectTrigger>
                <SelectContent>
                  {recordings.map((recording) => (
                    <SelectItem key={recording.path} value={recording.path}>
                      {recording.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className={fieldStackClass}>
              <Label className={fieldLabelClass}>再生速度</Label>
              <Select
                value={String(config.replaySpeed)}
                onValueChange={(value) => {
                  const speed = Number(value);
                  if (!Number.isNaN(speed)) onConfigChange({ replaySpeed: speed });
                }}
              >
                <SelectTrigger size="sm" className={css({ w: "full" })}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REPLAY_SPEEDS.map((speed) => (
                    <SelectItem key={speed} value={String(speed)}>
                      {speed}x
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div
            className={css({
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "2",
            })}
          >
            <Label htmlFor={loopSwitchId} className={fieldLabelClass}>
              末尾まで再生したらループする
            </Label>
            <Switch
              id={loopSwitchId}
              checked={config.replayLoop}
              onCheckedChange={(checked) => onConfigChange({ replayLoop: checked })}
            />
          </div>

          {enabled && progress && (
            <p
              className={css({
                fontSize: "xs",
                color: "fg.muted",
                fontVariantNumeric: "tabular-nums",
              })}
            >
              再生進捗: {progress.currentIndex} / {progress.total} サンプル
            </p>
          )}
        </div>
      )}

      {error && <p className={css({ fontSize: "xs", color: "status.danger.fg" })}>{error}</p>}
    </section>
  );
}
