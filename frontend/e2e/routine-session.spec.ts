import { test, expect } from "@playwright/test";
import type { APIRequestContext } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const API_BASE = "http://127.0.0.1:8000";

async function createSession(request: APIRequestContext): Promise<string> {
  const r = await request.post(`${API_BASE}/api/v1/routine-sessions`);
  expect(r.status()).toBe(201);
  const data = (await r.json()) as { session_id: string };
  return data.session_id;
}

async function advanceToConsistencyAssessed(
  request: APIRequestContext,
  sessionId: string
): Promise<void> {
  const r = await request.post(
    `${API_BASE}/api/v1/routine-sessions/${sessionId}/consistency-assessment`
  );
  expect(r.status()).toBe(200);
}

async function advanceToObservationRecorded(
  request: APIRequestContext,
  sessionId: string
): Promise<void> {
  await advanceToConsistencyAssessed(request, sessionId);
  const r = await request.post(
    `${API_BASE}/api/v1/routine-sessions/${sessionId}/observations`,
    {
      data: {
        observation_text:
          "Playwright e2e test observation. Sensor appeared stable.",
      },
    }
  );
  expect(r.status()).toBe(201);
}

async function advanceToResolved(
  request: APIRequestContext,
  sessionId: string
): Promise<void> {
  await advanceToObservationRecorded(request, sessionId);
  const r = await request.post(
    `${API_BASE}/api/v1/routine-sessions/${sessionId}/resolve`
  );
  expect(r.status()).toBe(200);
}

test.describe("routine-session", () => {
  test("page_loads_without_javascript_console_errors", async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForSelector('[role="status"]');
    expect(errors).toHaveLength(0);
  });

  test("synthetic_notice_is_visible", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await expect(
      page.getByText(
        "SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA."
      )
    ).toBeVisible();
  });

  test("page_heading_is_session_review", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await expect(
      page.getByRole("heading", { name: "Session Review", level: 1 })
    ).toBeVisible();
  });

  test("safety_line_is_visible", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await expect(
      page.getByText(
        /does not replace caregiver or clinical judgment/i
      )
    ).toBeVisible();
  });

  test("session_found_displays_session_section", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(
      page.getByRole("heading", { name: /^session$/i })
    ).toBeVisible();
    // Friendly state label is the primary visible copy; the raw state value now
    // lives in the Technical details disclosure.
    await expect(page.getByText("Ready for consistency check")).toBeVisible();
  });

  test("session_found_displays_signal_event_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("Signal Event")
    );
    await expect(
      page.getByRole("heading", { name: /signal event/i })
    ).toBeVisible();
    // Human-facing event title is primary; raw event label lives in the disclosure.
    await expect(page.getByText("Stable demonstration pattern")).toBeVisible();
  });

  test("session_found_displays_audit_history_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("Audit History")
    );
    await expect(
      page.getByRole("heading", { name: /audit history/i })
    ).toBeVisible();
    await expect(page.getByText("IO System")).toBeVisible();
  });

  test("check_initiated_does_not_show_consistency_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    expect(
      await page
        .getByRole("heading", { name: "Consistency Check", exact: true })
        .count()
    ).toBe(0);
  });

  test("consistency_assessed_shows_consistency_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    await expect(
      page.getByRole("heading", { name: /consistency check/i })
    ).toBeVisible();
  });

  test("consistency_assessed_shows_care_plan_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("DEMO-CP-ROUTINE-001")
    );
    await expect(
      page.getByRole("heading", { name: /care plan reference/i })
    ).toBeVisible();
    await expect(page.getByText("DEMO-CP-ROUTINE-001")).toBeVisible();
  });

  test("observation_recorded_shows_observation_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("Caregiver Note")
    );
    await expect(
      page.getByRole("heading", { name: /caregiver note/i })
    ).toBeVisible();
    await expect(page.getByText("Recorded by Caregiver")).toBeVisible();
  });

  test("observation_recorded_shows_summary_section", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("Session Summary")
    );
    await expect(
      page.getByRole("heading", { name: /session summary/i })
    ).toBeVisible();
  });

  test("resolved_shows_four_audit_entries", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await advanceToResolved(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("routine_session_resolved")
    );
    const auditSection = page.locator('[aria-labelledby="audit-heading"]');
    const auditItemCount = await auditSection.locator("li").count();
    expect(auditItemCount).toBe(4);
  });

  test("session_id_truncated_to_first_eight_chars", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    const shortId = sessionId.slice(0, 8);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(page.getByText(shortId, { exact: true })).toBeVisible();
    // Full session ID is reachable via the Technical details disclosure (not always-visible).
    await page.getByText("Technical details").click();
    await expect(page.getByText(sessionId, { exact: true })).toBeVisible();
  });

  test("session_not_found_shows_appropriate_message", async ({ page }) => {
    await page.goto("/routine/00000000-0000-0000-0000-deadbeef0000");
    await page.waitForSelector('[role="status"]');
    await expect(
      page.getByText(/no longer available/i)
    ).toBeVisible();
  });

  test("renders_correctly_at_mobile_viewport", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(
      page.getByText(
        "SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA."
      )
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Session Review", level: 1 })
    ).toBeVisible();
  });

  test("renders_correctly_at_320px_reflow_viewport", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(
      page.getByRole("heading", { name: "Session Review", level: 1 })
    ).toBeVisible();
    await expect(page.getByText("Ready for consistency check")).toBeVisible();
    const widths = await page.evaluate(() => ({
      docScroll: document.documentElement.scrollWidth,
      docClient: document.documentElement.clientWidth,
    }));
    expect(widths.docScroll).toBeLessThanOrEqual(widths.docClient);
  });

  test("retry_button_shown_for_backend_unavailable", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.route(
      `**/api/v1/routine-sessions/${sessionId}`,
      (route) => route.abort()
    );
    await page.goto(`/routine/${sessionId}`);
    await page.waitForSelector('[role="status"]');
    await expect(
      page.getByRole("button", { name: /retry connection/i })
    ).toBeVisible();
  });

  test("retry_rechecks_backend_after_recovery", async ({ page, request }) => {
    const sessionId = await createSession(request);
    let shouldBlock = true;
    await page.route(`**/api/v1/routine-sessions/${sessionId}`, (route) => {
      if (shouldBlock) {
        route.abort();
      } else {
        route.continue();
      }
    });
    await page.goto(`/routine/${sessionId}`);
    await expect(
      page.getByRole("button", { name: /retry connection/i })
    ).toBeVisible();
    shouldBlock = false;
    await page.getByRole("button", { name: /retry connection/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(page.getByText("Ready for consistency check")).toBeVisible();
  });

  test("axe_scan_reports_no_automatically_detectable_violations", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });

  test("focused_session_has_no_bottom_product_nav", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    expect(await page.locator('nav[aria-label="Product"]').count()).toBe(0);
  });

  test("session_app_bar_menu_is_keyboard_accessible", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    const menuButton = page.getByRole("button", { name: /navigation menu/i });
    await expect(menuButton).toBeVisible();
    await menuButton.click();
    const menu = page.getByRole("menu", { name: /io surfaces/i });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Story" })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "Case Study" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  test("signal_event_technical_details_disclosure_reveals_raw_values", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    const summary = page.getByText("Technical details");
    await expect(summary).toBeVisible();
    await summary.click();
    await expect(page.getByText("consistent_pattern")).toBeVisible();
  });
});
