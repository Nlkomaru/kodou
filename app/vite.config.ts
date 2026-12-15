import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import pandacss from "@pandacss/dev/postcss";
import { varlockVitePlugin } from "@varlock/vite-integration";
import { fileURLToPath, URL } from "node:url";
import process from "node:process";

// https://vite.dev/config/
export default defineConfig(() => {
  const host = process.env.TAURI_DEV_HOST;
  return {
    plugins: [varlockVitePlugin(), react()],
    css: {
      postcss: {
        plugins: [pandacss()],
      },
    },
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
        "@styled-system": fileURLToPath(new URL("./styled-system", import.meta.url)),
      },
    },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
  };
});
