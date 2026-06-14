import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 375, height: 812 };

test.describe("health-check", () => {
  test("page_loads_without_javascript_console_errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/");
    await page.waitForSelector('[role="status"]');
    expect(errors).toHaveLength(0);
  });

  test("health_request_is_made_to_backend", async ({ page }) => {
    const healthRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/health")) healthRequests.push(req.url());
    });
    await page.goto("/");
    await page.waitForSelector('[role="status"]');
    expect(healthRequests.length).toBeGreaterThan(0);
  });

  test("displays_live_implemented_phase", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() =>
      document.body.textContent?.includes("CCC-")
    );
    await expect(page.getByText(/CCC-/)).toBeVisible();
  });

  test("synthetic_notice_is_visible", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByText("SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.")
    ).toBeVisible();
  });

  test("shows_backend_unavailable_state_when_backend_is_unreachable", async ({ page }) => {
    await page.route("**/health", (route) => route.abort());
    await page.goto("/");
    await page.waitForSelector('[role="status"]');
    await expect(page.getByText(/not reachable/i)).toBeVisible();
  });

  test("retry_rechecks_backend_after_backend_recovers", async ({ page }) => {
    let shouldBlock = true;
    await page.route("**/health", (route) => {
      if (shouldBlock) {
        route.abort();
      } else {
        route.continue();
      }
    });
    await page.goto("/");
    await expect(page.getByText(/not reachable/i)).toBeVisible();

    shouldBlock = false;
    await page.getByRole("button", { name: /retry connection/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("CCC-")
    );
    await expect(page.getByText(/demonstration system connected/i)).toBeVisible();
  });

  test("renders_correctly_at_desktop_viewport", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await page.waitForSelector('[role="status"]');
    await expect(page.getByText("SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.")).toBeVisible();
  });

  test("renders_correctly_at_mobile_viewport", async ({ page }) => {
    // Existing 375px mobile check
    await page.setViewportSize(MOBILE);
    await page.goto("/");
    await page.waitForSelector('[role="status"]');
    await expect(page.getByText("SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.")).toBeVisible();

    // 320px reflow regression check (WCAG 1.4.10 — real backend, no mock)
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto("/");
    await page.waitForFunction(() =>
      document.body.textContent?.includes("CCC-")
    );

    // Essential content visible
    await expect(page.getByText("SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("status")).toBeVisible();
    await expect(page.getByText(/CCC-/)).toBeVisible();
    await expect(page.getByText("synthetic_only")).toBeVisible();

    // All five field labels (exact=true for labels that appear as substrings elsewhere)
    await expect(page.getByText("implemented_phase")).toBeVisible();
    await expect(page.getByText("data_mode")).toBeVisible();
    await expect(page.getByText("system", { exact: true })).toBeVisible();
    await expect(page.getByText("diagnostic", { exact: true })).toBeVisible();
    await expect(page.getByText("ai_required")).toBeVisible();

    // All five field values
    await expect(page.getByText(/CCC-/)).toBeVisible();
    await expect(page.getByText("synthetic_only")).toBeVisible();
    await expect(page.getByText("care-command-center")).toBeVisible();
    const falseValues = await page.getByText("false").all();
    expect(falseValues.length).toBeGreaterThanOrEqual(2);

    // No page-level horizontal overflow
    const widths = await page.evaluate(() => ({
      documentScrollWidth: document.documentElement.scrollWidth,
      documentClientWidth: document.documentElement.clientWidth,
      bodyScrollWidth: document.body.scrollWidth,
      bodyClientWidth: document.body.clientWidth,
    }));
    expect(widths.documentScrollWidth).toBeLessThanOrEqual(widths.documentClientWidth);
    expect(widths.bodyScrollWidth).toBeLessThanOrEqual(widths.bodyClientWidth);
  });

  test("keyboard_focus_and_activation_work_for_retry_control", async ({ page }) => {
    await page.route("**/health", (route) => route.abort());
    await page.goto("/");
    await expect(page.getByRole("button", { name: /retry connection/i })).toBeVisible();

    // Tab places focus on Retry
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: /retry connection/i })).toBeFocused();

    // Enter activates Retry; Retry reappears when controlled failure remains
    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: /retry connection/i })).toBeVisible({ timeout: 5000 });

    // Space activates Retry
    await page.getByRole("button", { name: /retry connection/i }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("button", { name: /retry connection/i })).toBeVisible({ timeout: 5000 });

    // Unroute and verify full recovery
    await page.unrouteAll();
    await page.getByRole("button", { name: /retry connection/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("CCC-")
    );
    await expect(page.getByText(/demonstration system connected/i)).toBeVisible();
  });

  test("axe_scan_reports_no_automatically_detectable_violations", async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() =>
      document.body.textContent?.includes("CCC-")
    );
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });
});
