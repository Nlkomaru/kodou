import { useAtom, useAtomValue } from "jotai";
import { Activity } from "lucide-react";
import { css } from "@styled-system/css";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { devicesAtom, isScanningAtom, selectedDeviceAtom, selectedDeviceIdAtom } from "@/state/heart-rate";

export function DevicePicker() {
  const devices = useAtomValue(devicesAtom);
  const isScanning = useAtomValue(isScanningAtom);
  const selectedDevice = useAtomValue(selectedDeviceAtom);
  const [selectedDeviceId, setSelectedDeviceId] = useAtom(selectedDeviceIdAtom);

  return (
    <>
      <div className={css({ display: "grid", gap: "2" })}>
        <Label
          className={css({
            fontSize: "sm",
            fontWeight: "bold",
            color: "fg.muted",
          })}
        >
          デバイス
        </Label>
        <Select value={selectedDeviceId || undefined} onValueChange={setSelectedDeviceId} disabled={devices.length === 0 || isScanning}>
          <SelectTrigger className={css({ h: "10", w: "full" })}>
            <SelectValue placeholder="デバイス未検出" />
          </SelectTrigger>
          <SelectContent>
            {devices.map((device) => (
              <SelectItem key={device.id} value={device.id}>
                {device.name} ({device.address})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedDevice && (
        <div
          className={css({
            display: "flex",
            flexDirection: "column",
            gap: "2",
            fontSize: "sm",
            fontWeight: "bold",
            color: "fg.muted",
            sm: { flexDirection: "row", alignItems: "center" },
          })}
        >
          <Activity className={css({ w: "4", h: "4", color: "brand.solid" })} aria-hidden="true" />
          <span>{selectedDevice.address}</span>
          <span>{selectedDevice.rssi == null ? "RSSI不明" : `${selectedDevice.rssi} dBm`}</span>
        </div>
      )}
    </>
  );
}
