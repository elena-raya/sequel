import { describe, expect, it } from "vitest";
import { diffInterval, normalQuantile, runDays, sampleSizePerGroup } from "./stats";

// A second, independent route to the normal quantile: integrate the density with Simpson's rule
// and bisect. It shares no code with normalQuantile.
function cdfByIntegration(x: number): number {
  const lo = -9;
  const steps = 20000;
  const h = (x - lo) / steps;
  const f = (t: number) => Math.exp(-0.5 * t * t) / Math.sqrt(2 * Math.PI);
  let sum = f(lo) + f(x);
  for (let i = 1; i < steps; i++) sum += f(lo + i * h) * (i % 2 === 0 ? 2 : 4);
  return (sum * h) / 3;
}

function quantileByBisection(p: number): number {
  let lo = -8;
  let hi = 8;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cdfByIntegration(mid) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

describe("normal quantile", () => {
  it("matches the textbook values", () => {
    expect(normalQuantile(0.5)).toBeCloseTo(0, 9);
    expect(normalQuantile(0.975)).toBeCloseTo(1.959964, 5);
    expect(normalQuantile(0.95)).toBeCloseTo(1.644854, 5);
    expect(normalQuantile(0.8)).toBeCloseTo(0.841621, 5);
    expect(normalQuantile(0.9)).toBeCloseTo(1.281552, 5);
    expect(normalQuantile(0.025)).toBeCloseTo(-1.959964, 5);
  });

  it("agrees with an independent integration and bisection", () => {
    for (const p of [0.01, 0.1, 0.25, 0.6, 0.8, 0.975, 0.995]) {
      expect(normalQuantile(p)).toBeCloseTo(quantileByBisection(p), 5);
    }
  });

  it("rejects values outside 0 to 1", () => {
    expect(() => normalQuantile(0)).toThrow();
    expect(() => normalQuantile(1)).toThrow();
  });
});

describe("sample size per group", () => {
  // Hand calculation: 2 * (1.959964 + 0.841621)^2 * pbar * (1 - pbar) / delta^2
  it("10% to 15% needs 687 per group at 5% two-sided and 80% power", () => {
    expect(sampleSizePerGroup({ baseline: 0.1, delta: 0.05 })).toBe(687);
  });

  it("50% to 55% needs 1566 per group", () => {
    expect(sampleSizePerGroup({ baseline: 0.5, delta: 0.05 })).toBe(1566);
  });

  it("matches an independent hand formula over a grid", () => {
    const z = 1.959964 + 0.841621;
    for (const baseline of [0.05, 0.1, 0.2, 0.35]) {
      for (const delta of [0.01, 0.02, 0.05]) {
        const pbar = baseline + delta / 2;
        const hand = Math.ceil((2 * z * z * pbar * (1 - pbar)) / (delta * delta));
        expect(Math.abs(sampleSizePerGroup({ baseline, delta }) - hand)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("grows about fourfold when the lift to detect is halved", () => {
    const a = sampleSizePerGroup({ baseline: 0.1, delta: 0.04 });
    const b = sampleSizePerGroup({ baseline: 0.1, delta: 0.02 });
    expect(b / a).toBeGreaterThan(3.7);
    expect(b / a).toBeLessThan(4.4);
  });

  it("needs more people for higher power and a stricter alpha", () => {
    const base = sampleSizePerGroup({ baseline: 0.1, delta: 0.03 });
    expect(sampleSizePerGroup({ baseline: 0.1, delta: 0.03, power: 0.9 })).toBeGreaterThan(base);
    expect(sampleSizePerGroup({ baseline: 0.1, delta: 0.03, alpha: 0.01 })).toBeGreaterThan(base);
  });

  it("rejects impossible inputs", () => {
    expect(() => sampleSizePerGroup({ baseline: 0, delta: 0.01 })).toThrow();
    expect(() => sampleSizePerGroup({ baseline: 0.1, delta: 0 })).toThrow();
    expect(() => sampleSizePerGroup({ baseline: 0.95, delta: 0.06 })).toThrow();
  });
});

describe("run length and interval", () => {
  it("counts days for two groups", () => {
    expect(runDays(687, 100)).toBe(14);
    expect(runDays(687, 0)).toBe(Infinity);
  });

  it("builds a Wald interval that contains the observed difference", () => {
    const r = diffInterval(150, 1000, 100, 1000);
    expect(r.diff).toBeCloseTo(0.05, 10);
    expect(r.low).toBeLessThan(0.05);
    expect(r.high).toBeGreaterThan(0.05);
    expect(r.low).toBeGreaterThan(0);
  });
});
