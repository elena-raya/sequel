// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Built } from "./Built";
import { scenarios } from "@/data/scenarios";
import { computeScorecard } from "@/lib/scorecard";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("How it was built", () => {
  it("states the problem and how AI built it", () => {
    render(<Built />);
    expect(screen.getByRole("heading", { name: "The problem" })).toBeTruthy();
    expect(screen.getByText(/trust each new product with company money/i)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "How AI built it" })).toBeTruthy();
    for (const step of ["Plan", "Build", "Check", "Steer"]) expect(screen.getByText(step)).toBeTruthy();
    expect(screen.getByText(/Claude Code wrote the app and tests/)).toBeTruthy();
  });

  it("says what the AI inside the app does, and that wording is off here", () => {
    render(<Built />);
    expect(screen.getByRole("button", { name: /Rules, no model/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Optional wording.*Off on this site/i })).toBeTruthy();
  });

  it("shows live numbers that match the scorecard, not typed ones", () => {
    render(<Built />);
    const misses = computeScorecard(scenarios).misses.length;
    expect(screen.getByText("misses, all shown").previousSibling?.textContent).toBe(String(misses));
    expect(screen.getByText("invented test cases").previousSibling?.textContent).toBe(String(scenarios.length));
  });

  it("is honest about what is not done", () => {
    render(<Built />);
    expect(screen.getByText(/Labels are drafts/)).toBeTruthy();
    expect(screen.getByText(/No real pilot or customer conversations yet/)).toBeTruthy();
    expect(screen.getByText(/Nothing here has run at Ramp's scale/)).toBeTruthy();
  });

  it("copies the link and the short answer, with the real miss count", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    render(<Built />);
    await user.click(screen.getByRole("button", { name: /Copy/ }));
    await waitFor(() => expect(write).toHaveBeenCalledTimes(1));
    const text = String(write.mock.calls[0][0]);
    expect(text).toContain(window.location.origin);
    expect(text).toContain(`${computeScorecard(scenarios).misses.length} of my ${scenarios.length} test cases miss`);
    expect(text).toMatch(/Claude Code/);
    expect(screen.getByRole("button", { name: /Copied/ })).toBeTruthy();
  });
});
