import { useId } from "react";
import { useAtomValue, useSetAtom } from "jotai";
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor={autoConnectId}>起動時に自動接続する</Label>
          <p className="text-xs text-muted-foreground">
            前回接続したデバイスが保存されている場合のみ、起動時に自動で接続します。接続は「接続」ボタンからいつでも手動で行えます。
          </p>
        </div>
        <Switch
          id={autoConnectId}
          checked={settings.autoConnect}
          onCheckedChange={(checked) => updateSettings({ autoConnect: checked })}
        />
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <Label htmlFor={restoreStoppedId}>前回の停止状態を引き継ぐ</Label>
          <p className="text-xs text-muted-foreground">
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
