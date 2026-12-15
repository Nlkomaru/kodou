import type { Meta, StoryObj } from "@storybook/react-vite";
import { css } from "@styled-system/css";
import { DataLocationSettings } from "./data-location-settings";

const meta = {
  title: "Settings/DataLocationSettings",
  component: DataLocationSettings,
  decorators: [
    (Story) => (
      <div className={css({ maxW: "42rem", p: "4" })}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DataLocationSettings>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
