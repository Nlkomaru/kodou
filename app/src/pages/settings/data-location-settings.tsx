import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FolderOpen } from "lucide-react";
import { css } from "@styled-system/css";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { isTauriRuntime } from "@/lib/heart-rate";

export function DataLocationSettings() {
  const isTauri = isTauriRuntime();
  const [openingTarget, setOpeningTarget] = useState<"config" | "recordings" | null>(null);
  const [error, setError] = useState("");

  const handleOpen = async (
    target: "config" | "recordings",
    command: "open_config_location" | "open_recordings_dir",
  ) => {
    setError("");
    setOpeningTarget(target);
    try {
      await invoke(command);
    } catch (openError) {
      setError(String(openError));
    } finally {
      setOpeningTarget(null);
    }
  };

  const rowClass = css({
    display: "flex",
    flexDirection: "column",
    gap: "2",
    sm: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "4",
    },
  });
  const textStackClass = css({ display: "flex", flexDirection: "column", gap: "1" });
  const descClass = css({ fontSize: "xs", color: "fg.muted" });

  return (
    <div className={css({ display: "flex", flexDirection: "column", gap: "4" })}>
      <div className={rowClass}>
        <div className={textStackClass}>
          <Label>設定ファイル（config.conf）</Label>
          <p className={descClass}>
            HOCON 形式の設定ファイル（config.conf）が保存されている場所をファイルマネージャーで開きます。
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={css({ flexShrink: 0, alignSelf: "flex-start", sm: { alignSelf: "center" } })}
          disabled={!isTauri || openingTarget !== null}
          onClick={() => void handleOpen("config", "open_config_location")}
        >
          <FolderOpen className={css({ w: "14px", h: "14px" })} aria-hidden="true" />
          設定ファイルの場所を開く
        </Button>
      </div>

      <div className={rowClass}>
        <div className={textStackClass}>
          <Label>記録データ（recordings）</Label>
          <p className={descClass}>
            心拍データの記録ファイル（Parquet / Arrow）が保存されているフォルダを開きます。
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={css({ flexShrink: 0, alignSelf: "flex-start", sm: { alignSelf: "center" } })}
          disabled={!isTauri || openingTarget !== null}
          onClick={() => void handleOpen("recordings", "open_recordings_dir")}
        >
          <FolderOpen className={css({ w: "14px", h: "14px" })} aria-hidden="true" />
          履歴フォルダを開く
        </Button>
      </div>

      {!isTauri && (
        <p className={css({ fontSize: "xs", color: "fg.muted" })}>
          フォルダを開く操作は Tauri アプリ上で利用できます。
        </p>
      )}
      {error && (
        <p className={css({ fontSize: "xs", color: "status.danger.fg" })}>{error}</p>
      )}
    </div>
  );
}
