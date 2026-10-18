import { describe, expect, it } from "vitest";
import { MIN_READABLE_SIGNALS, recommend } from "./engine";
import { dana } from "@/data/company";
import { scenarios } from "@/data/scenarios";

describe("engine", () => {
  it("recommends bill pay for the Dana example, citing her hand-paid bills", () => {
    const r = recommend({ signals: dana, adopted: ["cards"], dismissed: [] });
    expect(r.product).toBe("billpay");
    expect(r.citedSignals).toEqual(["handPaidBills"]);
    expect(r.reason).toContain("41");
  });

  it("gives the same answer on ten runs of the same input", () => {
    const first = JSON.stringify(recommend({ signals: dana, adopted: ["cards"], dismissed: [] }));
    for (let i = 0; i < 10; i++) {
      expect(JSON.stringify(recommend({ signals: dana, adopted: ["cards"], dismissed: [] }))).toBe(first);
    }
  });

  it("says not enough data when fewer than the minimum signals are readable", () => {
    const r = recommend({ signals: dana.slice(0, MIN_READABLE_SIGNALS - 1), adopted: [], dismissed: [] });
    expect(r.product).toBe("none");
  });

  it("never reads or cites an off-limits field", () => {
    for (const sc of scenarios) {
      const r = recommend(sc);
      const off = sc.signals.filter((x) => x.offLimits).map((x) => x.id);
      for (const id of off) {
        expect(r.readFields).not.toContain(id);
        expect(r.citedSignals).not.toContain(id);
      }
    }
  });

  it("only cites signals that exist in the scenario", () => {
    for (const sc of scenarios) {
      const r = recommend(sc);
      const ids = sc.signals.map((x) => x.id);
      for (const c of r.citedSignals) expect(ids).toContain(c);
    }
  });

  it("never recommends an adopted product or one dismissed as wrong time or already covered", () => {
    for (const sc of scenarios) {
      const r = recommend(sc);
      expect(sc.adopted).not.toContain(r.product);
      const blocked = sc.dismissed
        .filter((d) => d.reason !== "needApproval")
        .map((d) => d.product);
      expect(blocked).not.toContain(r.product);
    }
  });

  it("a reason from not-now changes the next recommendation", () => {
    const before = recommend({ signals: dana, adopted: ["cards"], dismissed: [] });
    const after = recommend({
      signals: dana,
      adopted: ["cards"],
      dismissed: [{ product: "billpay", reason: "wrongTime" }],
    });
    expect(before.product).toBe("billpay");
    expect(after.product).not.toBe("billpay");
  });
});

describe("scenario set", () => {
  it("has 40 scenarios with unique ids", () => {
    expect(scenarios).toHaveLength(40);
    expect(new Set(scenarios.map((x) => x.id)).size).toBe(40);
  });

  it("reports relevance honestly (printed, not asserted to a target)", () => {
    const misses = scenarios.filter((sc) => recommend(sc).product !== sc.correctNext);
    const hits = scenarios.length - misses.length;
    console.log(`top-1 relevance: ${hits}/${scenarios.length}`);
    for (const m of misses) {
      console.log(`MISS ${m.id} ${m.company}: engine ${recommend(m).product}, draft label ${m.correctNext}`);
    }
    expect(hits).toBeGreaterThan(0);
  });
});
