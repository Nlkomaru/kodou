import { useId } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { css } from "@styled-system/css";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { startupSettingsAtom, updateStartupSettingsAtom } from "@/state/startup";

// 起動時の接続設定。2つのスイッチは独立した設定だが、
// 「前回の停止状態を引き継ぐ」は自動接続が無効なとき意味を持たないため無効化する
// （無効化しても選択値は保持し、自動接続を戻したときにそのまま使えるようにする）。
export function StartupSettings() {
  const settings = useAtomValue(startupSettingsAtom);
  const updateSettings = useSetAtom(updateStartupSettingsAtom);
  const autoConnectId = useId();
  const restoreStoppedId = useId();

  const rowClass = css({
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: "4",
  });
  const textStackClass = css({ display: "flex", flexDirection: "column", gap: "1" });
  const descClass = css({ fontSize: "xs", color: "fg.muted" });

  return (
    <div className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
      <div className={rowClass}>
        <div className={textStackClass}>
          <Label htmlFor={autoConnectId}>起動時に自動接続する</Label>
          <p className={descClass}>
            前回接続したデバイスが保存されている場合のみ、起動時に自動で接続します。接続は「接続」ボタンからいつでも手動で行えます。
          </p>
        </div>
        <Switch
          id={autoConnectId}
          checked={settings.autoConnect}
          onCheckedChange={(checked) => updateSettings({ autoConnect: checked })}
        />
      </div>

      <div className={rowClass}>
        <div className={textStackClass}>
          <Label htmlFor={restoreStoppedId}>前回の停止状態を引き継ぐ</Label>
          <p className={descClass}>
            終了時に計測を停止していた場合は自動接続しません。Bluetoothの一時的な切断は停止として扱わず、次回起動時に再接続します。
          </p>
        </div>
        <Switch
          id={restoreStoppedId}
          disabled={!settings.autoConnect}
          checked={settings.restoreStoppedState}
          onCheckedChange={(checked) => updateSettings({ restoreStoppedState: checked })}
        />
      </div>
    </div>
  );
}
