import { diffInterval } from "./stats";

// Invented data only. A seeded generator, so the same sliders always give the same picture.
export type SimInput = {
  seed: number;
  days: number;
  launchDay: number;
  perDay: number; // eligible customers per day
  baseline: number; // starting conversion rate
  trendPerDay: number; // underlying drift in the rate, with no feature at all
  trueLift: number; // the lasting effect of the feature, in rate points
  novelty: number; // extra lift on launch day that fades with a one-week half-life
  holdoutShare: number; // share of customers kept without the feature after launch
};

export const defaultSim: SimInput = {
  seed: 7,
  days: 60,
  launchDay: 30,
  perDay: 1000,
  baseline: 0.1,
  trendPerDay: 0.0008,
  trueLift: 0.015,
  novelty: 0.04,
  holdoutShare: 0.2,
};

export type SimDay = {
  day: number;
  pooled: number; // everyone, the number a before-and-after view uses
  treated: number | null;
  holdout: number | null;
};

export type SimResult = {
  series: SimDay[];
  preRate: number;
  postRate: number;
  naiveLift: number; // after minus before
  randomized: { diff: number; low: number; high: number };
  weekly: { week: number; diff: number }[]; // treated minus holdout, by week since launch
  trueLift: number;
  gap: number; // naive minus randomized
};

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function binomial(n: number, p: number, rand: () => number): number {
  let x = 0;
  for (let i = 0; i < n; i++) if (rand() < p) x++;
  return x;
}

export function simulate(input: SimInput): SimResult {
  const rand = mulberry32(input.seed);
  const series: SimDay[] = [];
  let preX = 0;
  let preN = 0;
  let postX = 0;
  let postN = 0;
  let tX = 0;
  let tN = 0;
  let hX = 0;
  let hN = 0;
  const week = new Map<number, { tx: number; tn: number; hx: number; hn: number }>();

  for (let day = 0; day < input.days; day++) {
    // Underlying rate: drift plus a small weekly wobble, none of it caused by the feature.
    const base = input.baseline + input.trendPerDay * day + 0.004 * Math.sin((2 * Math.PI * day) / 7);
    if (day < input.launchDay) {
      const x = binomial(input.perDay, base, rand);
      preX += x;
      preN += input.perDay;
      series.push({ day, pooled: x / input.perDay, treated: null, holdout: null });
      continue;
    }
    const since = day - input.launchDay;
    const lift = input.trueLift + input.novelty * Math.pow(0.5, since / 7);
    const nHold = Math.round(input.perDay * input.holdoutShare);
    const nTreat = input.perDay - nHold;
    const xt = binomial(nTreat, Math.min(0.99, base + lift), rand);
    const xh = binomial(nHold, base, rand);
    tX += xt;
    tN += nTreat;
    hX += xh;
    hN += nHold;
    postX += xt + xh;
    postN += input.perDay;
    const w = Math.floor(since / 7);
    const cur = week.get(w) ?? { tx: 0, tn: 0, hx: 0, hn: 0 };
    cur.tx += xt;
    cur.tn += nTreat;
    cur.hx += xh;
    cur.hn += nHold;
    week.set(w, cur);
    series.push({ day, pooled: (xt + xh) / input.perDay, treated: xt / nTreat, holdout: nHold ? xh / nHold : null });
  }

  const preRate = preN ? preX / preN : 0;
  const postRate = postN ? postX / postN : 0;
  const naiveLift = postRate - preRate;
  const randomized = tN && hN ? diffInterval(tX, tN, hX, hN) : { diff: 0, low: 0, high: 0 };
  const weekly = [...week.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([w, v]) => ({ week: w + 1, diff: v.hn && v.tn ? v.tx / v.tn - v.hx / v.hn : 0 }));

  return {
    series,
    preRate,
    postRate,
    naiveLift,
    randomized,
    weekly,
    trueLift: input.trueLift,
    gap: naiveLift - randomized.diff,
  };
}
