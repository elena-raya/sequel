// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Workspace } from "./Workspace";
import { Shell } from "./Shell";
import script from "@/tour/script.json";

class FakeAudio {
  src = "";
  currentTime = 0;
  paused = true;
  preload = "";
  addEventListener() {}
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}

beforeEach(() => {
  // No API key in tests, so the page sees wording as unavailable.
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ available: false }))));
  vi.stubGlobal("Audio", FakeAudio);
  window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  Element.prototype.scrollIntoView = () => {};
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Next Step flow", () => {
  it("starts on Bill pay and cites the 41 hand-paid bills", () => {
    render(<Workspace />);
    expect(screen.getByRole("heading", { name: "Bill pay" })).toBeTruthy();
    expect(screen.getByText(/Because 41 vendor bills were paid by hand last month\./)).toBeTruthy();
  });

  it("names what the product will do, never do, reads and who approves", () => {
    render(<Workspace />);
    const controls = screen.getByRole("region", { name: /Bill pay will and will not do/i });
    for (const label of ["Will", "Never", "Reads", "Approves", "Records"]) {
      expect(within(controls).getByText(label)).toBeTruthy();
    }
  });

  it("Not now asks for a reason, and the next suggestion changes and says why", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    await user.click(screen.getByRole("button", { name: "Not now" }));
    const group = screen.getByRole("group", { name: /Why not now/i });
    expect(within(group).getAllByRole("button")).toHaveLength(4);
    await user.click(within(group).getByRole("button", { name: /Wrong time/ }));
    expect(screen.queryByRole("heading", { name: "Bill pay" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Accounting" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toMatch(/wrong time.*moved on/i);
  });

  it("moves keyboard focus to the new heading after a reason", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    await user.click(screen.getByRole("button", { name: "Not now" }));
    await user.click(screen.getByRole("button", { name: /Wrong time/ }));
    expect(document.activeElement?.textContent).toBe("Accounting");
  });

  it("I need approval first keeps the product and flags the approver", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    await user.click(screen.getByRole("button", { name: "Not now" }));
    await user.click(screen.getByRole("button", { name: /Need approval/ }));
    expect(screen.getByRole("heading", { name: "Bill pay" })).toBeTruthy();
    expect(screen.getByText(/Needs approval: Finance admin/)).toBeTruthy();
  });

  it("Try it shows the first week, then the next product appears", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    await user.click(screen.getByRole("button", { name: "Try it" }));
    expect(screen.getByText("Day 1")).toBeTruthy();
    expect(screen.getByText("Approve")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: /Done, show the next one/ }));
    expect(screen.queryByRole("heading", { name: "Bill pay" })).toBeNull();
    expect(screen.getByRole("status").textContent).toMatch(/Bill pay is on/);
  });

  it("Why am I seeing this opens and closes", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    const why = screen.getByRole("button", { name: /Why am I seeing this/ });
    expect(why.getAttribute("aria-expanded")).toBe("false");
    await user.click(why);
    expect(why.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/fixed rule matched/i)).toBeTruthy();
  });
});

describe("Hands-on controls", () => {
  const bar = (label: string) =>
    screen.getAllByRole("slider").find((s) => s.getAttribute("aria-label")?.startsWith(label)) as HTMLInputElement;

  it("dragging the hand-paid bills bar changes the recommendation live", () => {
    render(<Workspace />);
    expect(screen.getByRole("heading", { name: "Bill pay" })).toBeTruthy();
    fireEvent.change(bar("Paid by hand"), { target: { value: "5" } });
    expect(screen.queryByRole("heading", { name: "Bill pay" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Accounting" })).toBeTruthy();
  });

  it("the off-limits signal has no bar and says it is never read", () => {
    render(<Workspace />);
    expect(screen.getByText(/off limits and never read/i)).toBeTruthy();
    expect(screen.getAllByRole("slider").some((s) => /clients/i.test(s.getAttribute("aria-label") ?? ""))).toBe(false);
  });

  it("tapping a product on the map switches it on and the suggestion moves on", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    const billpay = screen.getByRole("button", { name: /^Bill pay, recommended/ });
    expect(billpay.getAttribute("aria-pressed")).toBe("false");
    await user.click(billpay);
    expect(screen.getByRole("button", { name: /^Bill pay, on/ }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByRole("heading", { name: "Bill pay" })).toBeNull();
  });

  it("the map can be driven from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    screen.getByRole("button", { name: /^Bill pay, recommended/ }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: /^Bill pay, on/ })).toBeTruthy();
  });

  it("Reset puts the signals, the map and the suggestion back", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    fireEvent.change(bar("Paid by hand"), { target: { value: "5" } });
    await user.click(screen.getByRole("button", { name: "Reset the demo" }));
    expect(bar("Paid by hand").value).toBe("41");
    expect(screen.getByRole("heading", { name: "Bill pay" })).toBeTruthy();
  });

  it("flip tiles turn over on tap and keep their detail for screen readers", async () => {
    const user = userEvent.setup();
    render(<Workspace />);
    const tile = screen.getByRole("button", { name: /^Never Send a payment/i });
    expect(tile.getAttribute("aria-pressed")).toBe("false");
    await user.click(tile);
    expect(tile.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("Disclaimer", () => {
  const line = /built from public information, invented data, not affiliated with Ramp/i;

  it("is on the first screen and in the footer", () => {
    render(<Workspace />);
    const hits = screen.getAllByText(line);
    expect(hits.length).toBeGreaterThanOrEqual(2);
  });
});

describe("Tour and tabs", () => {
  it("opens on the welcome prompt and Skip lands in the app with Take the tour in the header", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    expect(screen.getByRole("dialog")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Skip to the app" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Take the tour" })).toBeTruthy();
  });

  it("Play starts the tour with captions, Pause and Next work, and Leave exits", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Play the tour" }));
    const bar = screen.getByRole("region", { name: /Voiceover tour controls/ });
    expect(within(bar).getByText(`1 of ${script.length}`)).toBeTruthy();
    await user.click(within(bar).getByRole("button", { name: "Pause" }));
    expect(within(bar).getByRole("button", { name: "Play" })).toBeTruthy();
    await user.click(within(bar).getByRole("button", { name: "Next part" }));
    expect(within(bar).getByText(`2 of ${script.length}`)).toBeTruthy();
    await user.click(within(bar).getByRole("button", { name: /Captions on/ }));
    expect(within(bar).getByRole("button", { name: /Captions off/ })).toBeTruthy();
    await user.click(within(bar).getByRole("button", { name: "Leave" }));
    expect(screen.queryByRole("region", { name: /Voiceover tour controls/ })).toBeNull();
  });

  it("Escape leaves the tour", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Play the tour" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region", { name: /Voiceover tour controls/ })).toBeNull();
  });

  it("switches tabs with the arrow keys and mounts tabs on first visit", async () => {
    const user = userEvent.setup();
    render(<Shell />);
    await user.click(screen.getByRole("button", { name: "Skip to the app" }));
    expect(screen.queryByRole("heading", { name: "Prove it worked" })).toBeNull();
    const workspaceTab = screen.getByRole("tab", { name: "Workspace" });
    workspaceTab.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Posting match" }).getAttribute("aria-selected")).toBe("true");
    await user.click(screen.getByRole("tab", { name: "Prove it" }));
    expect(screen.getByRole("heading", { name: "Prove it worked" })).toBeTruthy();
  });
});
