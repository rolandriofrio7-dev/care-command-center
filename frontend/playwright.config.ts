import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env["CI"],
  retries: 0,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command:
        "..\\backend\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --host 0.0.0.0 --port 8000",
      cwd: "../backend",
      url: "http://127.0.0.1:8000/health",
      reuseExistingServer: !process.env["CI"],
      env: {
        CORS_ALLOW_ORIGINS: "http://localhost:3000",
      },
      timeout: 30000,
    },
    {
      command: "npm.cmd run dev -- --hostname localhost --port 3000",
      cwd: ".",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env["CI"],
      env: {
        NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:8000",
      },
      timeout: 60000,
    },
  ],
});
