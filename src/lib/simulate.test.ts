import { describe, expect, it } from "vitest";
import { defaultSim, simulate, type SimInput } from "./simulate";

const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe("simulator", () => {
  it("gives the same answer for the same seed", () => {
    expect(JSON.stringify(simulate(defaultSim))).toBe(JSON.stringify(simulate(defaultSim)));
  });

  it("with no effect and a rising trend, before-and-after still reports a win", () => {
    const input: SimInput = { ...defaultSim, trueLift: 0, novelty: 0, trendPerDay: 0.001 };
    for (const seed of seeds) {
      const r = simulate({ ...input, seed });
      expect(r.naiveLift).toBeGreaterThan(0.02);
    }
  });

  it("with no effect, the randomized interval excludes zero no more often than chance allows", () => {
    const input: SimInput = { ...defaultSim, trueLift: 0, novelty: 0, trendPerDay: 0.001 };
    const false_positives = seeds.filter((seed) => {
      const r = simulate({ ...input, seed });
      return r.randomized.low > 0 || r.randomized.high < 0;
    }).length;
    // 5% of 40 is 2 expected. Allow up to 7 so the test is not flaky across seeds.
    expect(false_positives).toBeLessThanOrEqual(7);
  });

  it("recovers a real lasting effect with the holdout, on average", () => {
    const input: SimInput = { ...defaultSim, trueLift: 0.03, novelty: 0, perDay: 2000 };
    const mean = seeds.reduce((s, seed) => s + simulate({ ...input, seed }).randomized.diff, 0) / seeds.length;
    expect(mean).toBeGreaterThan(0.025);
    expect(mean).toBeLessThan(0.035);
  });

  it("shows the novelty effect: week one is larger than week four", () => {
    const input: SimInput = { ...defaultSim, trueLift: 0.01, novelty: 0.06, perDay: 2000, days: 70, launchDay: 30 };
    let first = 0;
    let fourth = 0;
    for (const seed of seeds) {
      const w = simulate({ ...input, seed }).weekly;
      first += w[0].diff;
      fourth += w[3].diff;
    }
    expect(first / seeds.length).toBeGreaterThan(fourth / seeds.length + 0.015);
  });

  it("keeps the gap between naive and randomized estimates positive when trend and novelty exist", () => {
    const r = simulate(defaultSim);
    expect(r.gap).toBeGreaterThan(0);
  });

  it("handles a zero holdout without crashing", () => {
    const r = simulate({ ...defaultSim, holdoutShare: 0 });
    expect(r.randomized.diff).toBe(0);
  });
});
