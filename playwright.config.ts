import { defineConfig } from "@playwright/test";

const dev = process.env.TEST_DEV === "1";
const live = process.env.EASY_LIFE_LIVE_URL;
if (live && !/^https:\/\/easy-life-mini2(?:-[a-z0-9-]+)?\.vercel\.app\/?$/.test(live)) {
  throw new Error("Expected the verified easy-life-mini2 Vercel HTTPS URL");
}
const port = dev ? 3101 : 4173;
const baseURL = live || "http://127.0.0.1:" + port;
export default defineConfig({
  testDir: "e2e",
  ...(live ? { testMatch: ["demo.spec.ts", "notice.spec.ts", "safety.spec.ts", "reading.spec.ts"] } : {}),
  timeout: 45000,
  retries: 0,
  workers: 3,
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    viewport: { width: 390, height: 844 },
    locale: "ko-KR",
    screenshot: "only-on-failure",
  },
  webServer: live ? undefined : {
    command: dev ? "npm run dev -- --port 3101" : "http-server out -a 127.0.0.1 -p 4173 -c-1 --silent",
    url: baseURL,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: false,
  },
});
