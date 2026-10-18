// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { Depth } from "./motion";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Depth", () => {
  it("shows its content at once when the browser has no scroll observer", () => {
    render(<Depth label="card">hello</Depth>);
    expect(screen.getByLabelText("card").getAttribute("data-in")).toBe("true");
  });

  it("starts hidden below the fold and appears when it scrolls into view", async () => {
    let fire: (entries: { isIntersecting: boolean; target: Element }[]) => void = () => {};
    class FakeObserver {
      constructor(cb: typeof fire) {
        fire = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    render(<Depth label="late">below</Depth>);
    const el = screen.getByLabelText("late");
    expect(el.getAttribute("data-in")).toBe("false");
    await act(async () => fire([{ isIntersecting: true, target: el }]));
    expect(el.getAttribute("data-in")).toBe("true");
  });

  it("never starts hidden when it is above the fold", () => {
    vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} });
    render(<Depth label="top" eager>top</Depth>);
    expect(screen.getByLabelText("top").getAttribute("data-in")).toBe("true");
  });

  it("passes aria and tour attributes through", () => {
    render(<Depth aria-labelledby="h" data-tour="x">content</Depth>);
    const el = screen.getByText("content");
    expect(el.getAttribute("aria-labelledby")).toBe("h");
    expect(el.getAttribute("data-tour")).toBe("x");
  });
});
