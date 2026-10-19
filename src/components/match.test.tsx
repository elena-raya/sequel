// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Match } from "./Match";
import { PartnerView } from "./PartnerView";
import { GrowthMap } from "./GrowthMap";
import { rows } from "@/data/posting";
import { clients } from "@/data/partner";
import { recommend } from "@/lib/engine";
import { products } from "@/data/company";

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

describe("Posting match", () => {
  it("lists every row and counts each status", () => {
    render(<Match onOpen={() => {}} />);
    for (const r of rows) expect(screen.getByText(r.line)).toBeTruthy();
    const summary = screen.getByRole("list", { name: "Summary" });
    expect(within(summary).getByText(/shown/i)).toBeTruthy();
    expect(within(summary).getByText(/on my resume/i)).toBeTruthy();
  });

  it("opens the screen a row points to", async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<Match onOpen={onOpen} />);
    const row = rows.find((r) => r.tab === "sql")!;
    await user.click(screen.getByRole("button", { name: `Open: ${row.where}` }));
    expect(onOpen).toHaveBeenCalledWith("sql");
  });
});

describe("Partner-led view", () => {
  it("gives every client the next step the same rules produce", async () => {
    const user = userEvent.setup();
    render(<PartnerView />);
    for (const c of clients) {
      const rec = recommend({ signals: c.signals, adopted: c.adopted, dismissed: [] });
      const name = products.find((p) => p.id === rec.product)?.name ?? "nothing";
      const node = screen.getByRole("button", { name: `${c.name}, next step ${name}` });
      await user.click(node);
      expect(node.getAttribute("aria-pressed")).toBe("true");
      expect(screen.getByText(rec.reason)).toBeTruthy();
    }
  });

  it("says the firm sees only what the client shares", () => {
    render(<PartnerView />);
    expect(screen.getByText(/sees only what the client shares/i)).toBeTruthy();
    expect(screen.getByText(/invented firm/i)).toBeTruthy();
  });
});

describe("Growth map numbers", () => {
  it("shows live KPIs on the stages the data can measure, and says so for the rest", () => {
    render(<GrowthMap onOpenQuery={() => {}} />);
    expect(screen.getAllByText(/\d+%/).length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("n/a").length).toBe(2);
  });

  it("shows where teams hit friction and opens the query behind it", async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    render(<GrowthMap onOpenQuery={onOpen} />);
    const chart = screen.getByRole("list", { name: /reasons people said not now/i });
    expect(within(chart).getAllByRole("listitem")).toHaveLength(4);
    const buttons = screen.getAllByRole("button", { name: /See the query/ });
    await user.click(buttons[buttons.length - 1]);
    expect(onOpen).toHaveBeenCalledWith("q3");
  });
});
