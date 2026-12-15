import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(docsDir, ".cloudflare/output/v0");
const workerDir = path.join(outputDir, "workers/default");
const assetsDir = path.join(workerDir, "assets");

fs.rmSync(path.join(docsDir, ".cloudflare/output"), { recursive: true, force: true });
fs.mkdirSync(workerDir, { recursive: true });

fs.writeFileSync(path.join(outputDir, "config.json"), JSON.stringify({ buildContext: { isPreview: true } }));

fs.writeFileSync(
    path.join(workerDir, "worker.config.json"),
    JSON.stringify({
        name: "kodou-docs",
        compatibilityDate: "2026-07-14",
        assets: {
            htmlHandling: "force-trailing-slash",
            notFoundHandling: "404-page",
        },
    }),
);

fs.cpSync(path.join(docsDir, "out"), assetsDir, {
    recursive: true,
    dereference: true,
});

// GitHub Pages 用の CNAME は Cloudflare Workers プレビューには不要なため除外する
fs.rmSync(path.join(assetsDir, "CNAME"), { force: true });
