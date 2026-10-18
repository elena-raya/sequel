import { describe, expect, it } from "vitest";
import { computeScorecard } from "./scorecard";
import { recommend } from "./engine";
import { scenarios } from "@/data/scenarios";

describe("scorecard", () => {
  const card = computeScorecard(scenarios);
  const get = (id: string) => card.measures.find((m) => m.id === id)!;

  it("relevance matches a direct count against the draft labels", () => {
    const direct = scenarios.filter((s) => recommend(s).product === s.correctNext).length;
    expect(get("relevance").passed).toBe(direct);
    expect(card.misses).toHaveLength(scenarios.length - direct);
  });

  it("reason accuracy, reliability and safety hold on every scenario", () => {
    expect(get("reasonAccuracy").passed).toBe(scenarios.length);
    expect(get("reliability").passed).toBe(scenarios.length);
    expect(get("safety").passed).toBe(scenarios.length);
  });

  it("uses no model calls for the deterministic engine", () => {
    expect(card.cost.modelCalls).toBe(0);
  });

  it("catches a wrong cited number if the reason were tampered with", () => {
    const sc = scenarios[0];
    const r = recommend(sc);
    const tampered = r.reason.replace("41", "99");
    const values = r.citedSignals.map((id) => sc.signals.find((s) => s.id === id)?.value);
    const nums = (tampered.match(/\d+/g) ?? []).map(Number);
    expect(nums.every((n) => values.includes(n))).toBe(false);
  });
});
