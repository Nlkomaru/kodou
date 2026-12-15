import { defineConfig, defineGlobalStyles } from "@pandacss/dev";
import { kodouPreset } from "./src/theme/preset";

const globalCss = defineGlobalStyles({
  "html, body": {
    bg: "bg.canvas",
    color: "fg.DEFAULT",
    fontFamily: "sans",
    fontSynthesis: "none",
    textRendering: "optimizeLegibility",
    WebkitFontSmoothing: "antialiased",
    MozOsxFontSmoothing: "grayscale",
  },
  body: {
    m: "0",
    minW: "320px",
    minH: "100vh",
  },
  "button, select": {
    font: "inherit",
  },
  "button:not(:disabled), [role=button]:not(:disabled)": {
    cursor: "pointer",
  },
});

export default defineConfig({
  preflight: true,
  prefix: "kdu",
  jsxFramework: "react",
  include: ["./src/**/*.{ts,tsx}"],
  exclude: ["./src/theme/**"],
  presets: ["@pandacss/preset-base", kodouPreset],
  conditions: {
    extend: {
      dark: "[data-color-scheme=dark] &, .dark &",
      light: "[data-color-scheme=light] &, .light &",
    },
  },
  globalCss,
  outdir: "styled-system",
});
