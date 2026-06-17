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
    { data: { observation_text: "Playwright caregiver actions test observation." } }
  );
  expect(r.status()).toBe(201);
}

test.describe("routine-caregiver-actions", () => {
  test("landing_page_loads_without_console_errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto("/routine");
    await expect(
      page.getByRole("heading", { name: /new demonstration session/i, level: 1 })
    ).toBeVisible();
    expect(errors).toHaveLength(0);
  });

  test("landing_page_shows_new_demonstration_session_heading", async ({
    page,
  }) => {
    await page.goto("/routine");
    await expect(
      page.getByRole("heading", { name: "New Demonstration Session", level: 1 })
    ).toBeVisible();
  });

  test("landing_page_shows_start_new_session_button", async ({ page }) => {
    await page.goto("/routine");
    await expect(
      page.getByRole("button", { name: /start new session/i })
    ).toBeVisible();
  });

  test("landing_page_shows_safety_framing_text", async ({ page }) => {
    await page.goto("/routine");
    await expect(
      page.getByText(/synthetic demonstration.*does not replace/i)
    ).toBeVisible();
  });

  test("start_new_session_button_shows_starting_copy_while_pending", async ({
    page,
  }) => {
    await page.route(`${API_BASE}/api/v1/routine-sessions`, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.continue();
    });
    await page.goto("/routine");
    await page.getByRole("button", { name: /start new session/i }).click();
    await expect(
      page.getByRole("button", { name: /starting/i })
    ).toBeVisible();
  });

  test("start_new_session_redirects_to_session_page", async ({ page }) => {
    await page.goto("/routine");
    await page.getByRole("button", { name: /start new session/i }).click();
    await page.waitForURL(/\/routine\/[0-9a-f-]+$/);
    expect(page.url()).toMatch(/\/routine\/[0-9a-f-]+$/);
  });

  test("after_redirect_session_page_shows_check_initiated_state", async ({
    page,
  }) => {
    await page.goto("/routine");
    await page.getByRole("button", { name: /start new session/i }).click();
    await page.waitForURL(/\/routine\/[0-9a-f-]+$/);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(page.getByText("Ready for consistency check")).toBeVisible();
  });

  test("check_initiated_shows_run_consistency_check_button", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await expect(
      page.getByRole("button", { name: /run consistency check/i })
    ).toBeVisible();
  });

  test("run_consistency_check_button_shows_running_while_pending", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.route(
      `${API_BASE}/api/v1/routine-sessions/${sessionId}/consistency-assessment`,
      async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        await route.continue();
      }
    );
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await page.getByRole("button", { name: /run consistency check/i }).click();
    await expect(
      page.getByRole("button", { name: /running/i })
    ).toBeVisible();
  });

  test("run_consistency_check_advances_to_consistency_assessed", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    await page.getByRole("button", { name: /run consistency check/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    await expect(
      page.getByText("Ready for caregiver observation")
    ).toBeVisible();
  });

  test("consistency_assessed_shows_observation_form", async ({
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
      page.getByRole("heading", { name: /record caregiver observation/i })
    ).toBeVisible();
  });

  test("observation_form_has_labeled_textarea", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    const textarea = page.getByRole("textbox");
    await expect(textarea).toBeVisible();
    const textareaId = await textarea.getAttribute("id");
    expect(textareaId).toBeTruthy();
    const label = page.locator(`label[for="${textareaId}"]`);
    await expect(label).toBeVisible();
  });

  test("observation_form_shows_character_count", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    await expect(page.getByText(/0 \/ 1000 characters/i)).toBeVisible();
  });

  test("observation_form_empty_submit_shows_validation_error", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    await page.getByRole("button", { name: /record observation/i }).click();
    await expect(
      page.getByText(/observation text is required/i)
    ).toBeVisible();
  });

  test("submit_observation_advances_to_observation_recorded", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    await page.getByRole("textbox").fill("Caregiver notes a stable demonstration pattern.");
    await page.getByRole("button", { name: /record observation/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("observation_recorded")
    );
    await expect(
      page
        .locator('[aria-labelledby="session-identity-heading"]')
        .getByText("Ready for review and closure")
    ).toBeVisible();
  });

  test("observation_recorded_shows_close_session_button", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("observation_recorded")
    );
    await expect(
      page.getByRole("button", { name: /close session record/i })
    ).toBeVisible();
  });

  test("close_session_button_shows_closing_while_pending", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    await page.route(
      `${API_BASE}/api/v1/routine-sessions/${sessionId}/resolve`,
      async (route) => {
        await new Promise((resolve) => setTimeout(resolve, 800));
        await route.continue();
      }
    );
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("observation_recorded")
    );
    await page.getByRole("button", { name: /close session record/i }).click();
    await expect(
      page.getByRole("button", { name: /closing/i })
    ).toBeVisible();
  });

  test("close_session_record_advances_to_resolved", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("observation_recorded")
    );
    await page.getByRole("button", { name: /close session record/i }).click();
    await page.waitForFunction(() =>
      document.body.textContent?.includes("resolved")
    );
    await expect(
      page
        .locator('[aria-labelledby="session-identity-heading"]')
        .getByText("Session record closed", { exact: true })
    ).toBeVisible();
  });

  test("resolved_state_does_not_show_close_session_button", async ({
    page,
    request,
  }) => {
    const sessionId = await createSession(request);
    await advanceToObservationRecorded(request, sessionId);
    const r = await request.post(
      `${API_BASE}/api/v1/routine-sessions/${sessionId}/resolve`
    );
    expect(r.status()).toBe(200);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("resolved")
    );
    expect(
      await page.getByRole("button", { name: /close session record/i }).count()
    ).toBe(0);
  });

  test("landing_page_axe_scan_no_violations", async ({ page }) => {
    await page.goto("/routine");
    await expect(
      page.getByRole("heading", { name: /new demonstration session/i, level: 1 })
    ).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });

  test("check_initiated_axe_scan_no_violations", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("check_initiated")
    );
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });

  test("observation_form_axe_scan_no_violations", async ({ page, request }) => {
    const sessionId = await createSession(request);
    await advanceToConsistencyAssessed(request, sessionId);
    await page.goto(`/routine/${sessionId}`);
    await page.waitForFunction(() =>
      document.body.textContent?.includes("consistency_assessed")
    );
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });

  test("home_shows_bottom_product_nav", async ({ page }) => {
    await page.goto("/routine");
    const nav = page.locator('nav[aria-label="Product"]');
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("link", { name: "Home" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Story" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Prototype" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Case Study" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  test("home_prototype_anchor_exists_and_is_linked", async ({ page }) => {
    await page.goto("/routine");
    await expect(page.locator("#prototype-start")).toHaveCount(1);
    await expect(
      page.locator('nav[aria-label="Product"]').getByRole("link", { name: "Prototype" })
    ).toHaveAttribute("href", /#prototype-start$/);
  });

  test("story_route_renders_with_story_active", async ({ page }) => {
    await page.goto("/routine/story");
    await expect(
      page.getByRole("heading", { name: "The Story of IO", level: 1 })
    ).toBeVisible();
    await expect(
      page.locator('nav[aria-label="Product"]').getByRole("link", { name: "Story" })
    ).toHaveAttribute("aria-current", "page");
  });

  test("case_study_route_renders", async ({ page }) => {
    await page.goto("/routine/case-study");
    await expect(
      page.getByRole("heading", { name: "Technical and Human Truth", level: 1 })
    ).toBeVisible();
    await expect(page.getByText("Human Authority")).toBeVisible();
  });

  test("bottom_nav_navigates_between_real_surfaces", async ({ page }) => {
    await page.goto("/routine");
    await page
      .locator('nav[aria-label="Product"]')
      .getByRole("link", { name: "Story" })
      .click();
    await page.waitForURL(/\/routine\/story$/);
    await expect(
      page.getByRole("heading", { name: "The Story of IO" })
    ).toBeVisible();
    await page
      .locator('nav[aria-label="Product"]')
      .getByRole("link", { name: "Home" })
      .click();
    await page.waitForURL(/\/routine$/);
    await expect(
      page.getByRole("heading", { name: "New Demonstration Session", level: 1 })
    ).toBeVisible();
  });

  test("story_route_axe_no_violations", async ({ page }) => {
    await page.goto("/routine/story");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });

  test("case_study_route_axe_no_violations", async ({ page }) => {
    await page.goto("/routine/case-study");
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toHaveLength(0);
  });
});
