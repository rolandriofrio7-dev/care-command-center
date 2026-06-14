import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SyntheticIdentityBanner from "../components/SyntheticIdentityBanner";

const EXACT_NOTICE = "SYNTHETIC DEMONSTRATION DATA ONLY — NOT REAL PATIENT DATA.";

const PROHIBITED = [
  "diagnosis",
  "diagnose",
  "normal",
  "abnormal",
  "emergency",
  "urgent",
  "critical",
  "danger",
  "safe",
  "unsafe",
  "warning",
  "alert",
  "treatment",
  "medication",
  "recommend",
];

describe("SyntheticIdentityBanner", () => {
  it("always_renders", () => {
    render(<SyntheticIdentityBanner />);
    expect(document.body.textContent).toContain(EXACT_NOTICE);
  });

  it("contains_exact_synthetic_notice", () => {
    render(<SyntheticIdentityBanner />);
    expect(screen.getByText(EXACT_NOTICE)).toBeInTheDocument();
  });

  it("is_not_hidden_from_assistive_technology", () => {
    render(<SyntheticIdentityBanner />);
    const el = screen.getByText(EXACT_NOTICE);
    expect(el.getAttribute("aria-hidden")).not.toBe("true");
    expect(el.closest("[aria-hidden='true']")).toBeNull();
  });

  it("does_not_require_interaction_to_reveal", () => {
    render(<SyntheticIdentityBanner />);
    const el = screen.getByText(EXACT_NOTICE);
    const style = window.getComputedStyle(el);
    expect(style.display).not.toBe("none");
    expect(style.visibility).not.toBe("hidden");
  });

  it("contains_no_prohibited_frontend_authored_language", () => {
    render(<SyntheticIdentityBanner />);
    const content = document.body.textContent?.toLowerCase() ?? "";
    for (const term of PROHIBITED) {
      expect(content, `Prohibited term found: "${term}"`).not.toContain(term);
    }
  });
});
