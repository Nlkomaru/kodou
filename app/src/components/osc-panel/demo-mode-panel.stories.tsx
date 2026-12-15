import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { css } from "@styled-system/css";
import { DEFAULT_FAKE_HR_CONFIG, type FakeHrConfig, type FakeHrMode } from "@/lib/fake-heart-rate";
import type { RecordingFile } from "@/lib/heart-rate-types";
import { DemoModePanel } from "./demo-mode-panel";

const SAMPLE_RECORDINGS: RecordingFile[] = [
  {
    path: "/tmp/2026-06-01_1.parquet",
    name: "2026-06-01_1.parquet",
    date: "2026-06-01",
    sequence: 1,
    sizeBytes: 12_400,
    modifiedMs: 1_780_290_000_000,
    summary: { startedAtMs: 1_780_289_000_000, endedAtMs: 1_780_290_000_000, minBpm: 62, maxBpm: 118, meanBpm: 78 },
  },
];

function InteractiveDemoModePanel({ initialMode }: { initialMode: FakeHrMode }) {
  const [mode, setMode] = useState<FakeHrMode>(initialMode);
  const [config, setConfig] = useState<FakeHrConfig>(DEFAULT_FAKE_HR_CONFIG);
  const [selectedPath, setSelectedPath] = useState<string | null>(SAMPLE_RECORDINGS[0].path);

  return (
    <div className={css({ w: "36rem", p: "4" })}>
      <DemoModePanel
        enabled={true}
        mode={mode}
        config={config}
        recordings={SAMPLE_RECORDINGS}
        selectedReplayPath={selectedPath}
        progress={mode === "replay" ? { currentIndex: 42, total: 180 } : null}
        onModeChange={setMode}
        onConfigChange={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
        onSelectReplay={(recording) => setSelectedPath(recording.path)}
      />
    </div>
  );
}

const meta = {
  title: "OSC/DemoModePanel",
  component: DemoModePanel,
} satisfies Meta<typeof DemoModePanel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RngMode: Story = {
  args: {
    enabled: true,
    mode: "rng",
    config: DEFAULT_FAKE_HR_CONFIG,
    recordings: SAMPLE_RECORDINGS,
    selectedReplayPath: null,
    progress: null,
    onModeChange: () => {},
    onConfigChange: () => {},
    onSelectReplay: () => {},
  },
  render: () => <InteractiveDemoModePanel initialMode="rng" />,
};

export const ReplayMode: Story = {
  args: {
    enabled: true,
    mode: "replay",
    config: DEFAULT_FAKE_HR_CONFIG,
    recordings: SAMPLE_RECORDINGS,
    selectedReplayPath: SAMPLE_RECORDINGS[0].path,
    progress: { currentIndex: 42, total: 180 },
    onModeChange: () => {},
    onConfigChange: () => {},
    onSelectReplay: () => {},
  },
  render: () => <InteractiveDemoModePanel initialMode="replay" />,
};
