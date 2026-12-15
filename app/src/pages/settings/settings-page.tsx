import { css } from "@styled-system/css";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Controls } from "./controls";
import { DataLocationSettings } from "./data-location-settings";
import { DevicePicker } from "./device-picker";
import { HrvMethodSelector } from "./hrv-method-selector";
import { StartupSettings } from "./startup-settings";
import { ThemeSelector } from "./theme-selector";

export function SettingsPage() {
  return (
    <div className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
      <Card variant="elevated">
        <CardHeader>
          <CardTitle>デバイス接続</CardTitle>
          <CardDescription>
            接続したデバイスは記憶され、次回起動時の自動接続に使われます。自動接続の設定は「起動時」で変更できます。
          </CardDescription>
        </CardHeader>
        <CardContent className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
          <DevicePicker />
          <Controls />
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>起動時</CardTitle>
          <CardDescription>
            アプリ起動時に心拍センサーへ自動で接続するかどうかを設定します。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <StartupSettings />
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>HRV 解析</CardTitle>
          <CardDescription>
            ダッシュボードと履歴解析の周波数解析（LF / HF）に使うスペクトル推定手法を選択します。選択内容は次回起動時にも引き継がれます。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HrvMethodSelector />
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>テーマ</CardTitle>
          <CardDescription>
            アプリ全体の配色を選択します。システムを選ぶとOSの設定に追従し、選択内容は次回起動時にも引き継がれます。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ThemeSelector />
        </CardContent>
      </Card>

      <Card variant="elevated">
        <CardHeader>
          <CardTitle>データと設定ファイル</CardTitle>
          <CardDescription>
            設定ファイル（HOCON）や保存された心拍記録データの保存先フォルダを開きます。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataLocationSettings />
        </CardContent>
      </Card>
    </div>
  );
}
