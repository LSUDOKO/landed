import base from "./playwright.config";
import { defineConfig } from "@playwright/test";
// Records every e2e flow as video for the demo film (pnpm exec playwright test -c playwright.video.config.ts).
export default defineConfig({
  ...base,
  outputDir: "film/raw/e2e",
  use: { ...base.use, trace: "off", viewport: { width: 1280, height: 720 }, video: { mode: "on", size: { width: 1280, height: 720 } }, launchOptions: { slowMo: 350, executablePath: "/usr/bin/google-chrome-stable" } },
});
