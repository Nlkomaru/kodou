import type { Meta, StoryObj } from "@storybook/react-vite";
import { createStore, Provider } from "jotai";
import { useMemo, type ReactNode } from "react";
import { css } from "@styled-system/css";
import type { HrvAnalysisMethod } from "@/lib/hrv-frequency";
import { hrvAnalysisMethodAtom } from "@/state/hrv";
import { HrvMethodSelector } from "./hrv-method-selector";

function MethodDemo({
  method,
  children,
}: {
  method: HrvAnalysisMethod;
  children: ReactNode;
}) {
  const store = useMemo(() => {
    const injected = createStore();
    injected.set(hrvAnalysisMethodAtom, method);
    return injected;
  }, [method]);

  return (
    <Provider store={store}>
      <div className={css({ maxW: "36rem", p: "4" })}>{children}</div>
    </Provider>
  );
}

const meta = {
  title: "Settings/HrvMethodSelector",
  component: HrvMethodSelector,
} satisfies Meta<typeof HrvMethodSelector>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Welch: Story = {
  decorators: [
    (Story) => (
      <MethodDemo method="welch">
        <Story />
      </MethodDemo>
    ),
  ],
};

export const LombScargle: Story = {
  decorators: [
    (Story) => (
      <MethodDemo method="lomb-scargle">
        <Story />
      </MethodDemo>
    ),
  ],
};
