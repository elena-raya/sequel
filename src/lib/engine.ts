import type {
  NotNowReason,
  ProductId,
  Recommendation,
  Scenario,
  Signal,
  SignalId,
} from "./types";

type Rule = {
  product: ProductId;
  signal: SignalId;
  threshold: number;
  // "high" means a bigger value is a stronger need, "low" means a smaller one is.
  direction: "high" | "low";
  phrase: (value: number) => string;
};

export const rules: Rule[] = [
  { product: "billpay", signal: "handPaidBills", threshold: 30, direction: "high", phrase: (v) => `${v} vendor bills were paid by hand last month` },
  { product: "accounting", signal: "closeDaysLate", threshold: 5, direction: "high", phrase: (v) => `the books closed ${v} days past target` },
  { product: "procurement", signal: "poRequests", threshold: 12, direction: "high", phrase: (v) => `${v} purchase requests arrived by email` },
  { product: "travel", signal: "tripsBooked", threshold: 8, direction: "high", phrase: (v) => `${v} trips were booked last month` },
  { product: "treasury", signal: "idleCashShare", threshold: 20, direction: "high", phrase: (v) => `${v}% of cash sat idle` },
  { product: "cards", signal: "cardSpendShare", threshold: 60, direction: "low", phrase: (v) => `only ${v}% of spend is on cards` },
];

export const MIN_READABLE_SIGNALS = 3;
export const MIN_SCORE = 35;

// Why each reason suppresses a product. "needApproval" keeps the product in play but is flagged.
const suppresses: Record<NotNowReason, boolean> = {
  wrongTime: true,
  needApproval: false,
  cantAuditYet: true,
  alreadyCovered: true,
};

function readable(signals: Signal[]): Signal[] {
  return signals.filter((s) => !s.offLimits);
}

function score(rule: Rule, value: number): number {
  const raw =
    rule.direction === "high"
      ? value / rule.threshold
      : (rule.threshold - value) / rule.threshold;
  return Math.round(Math.max(0, Math.min(1, raw)) * 100);
}

export type Candidate = { product: ProductId; matchScore: number; signal: Signal; rule: Rule };

export function rank(scenario: Pick<Scenario, "signals" | "adopted" | "dismissed">): Candidate[] {
  const seen = readable(scenario.signals);
  const blocked = new Set<ProductId>(scenario.adopted);
  for (const d of scenario.dismissed) {
    if (suppresses[d.reason]) blocked.add(d.product);
  }
  const out: Candidate[] = [];
  for (const rule of rules) {
    if (blocked.has(rule.product)) continue;
    const signal = seen.find((s) => s.id === rule.signal);
    if (!signal) continue;
    out.push({ product: rule.product, matchScore: score(rule, signal.value), signal, rule });
  }
  // Ties break by rule order, so the answer is stable across runs.
  return out.sort((a, b) => b.matchScore - a.matchScore);
}

export function recommend(
  scenario: Pick<Scenario, "signals" | "adopted" | "dismissed">,
): Recommendation {
  const seen = readable(scenario.signals);
  if (seen.length < MIN_READABLE_SIGNALS) {
    return {
      product: "none",
      matchScore: 0,
      citedSignals: [],
      reason: "Not enough data to recommend anything yet.",
      readFields: seen.map((s) => s.id),
    };
  }
  const top = rank(scenario)[0];
  if (!top || top.matchScore < MIN_SCORE) {
    return {
      product: "none",
      matchScore: top?.matchScore ?? 0,
      citedSignals: [],
      reason: "No product has a strong enough reason right now.",
      readFields: seen.map((s) => s.id),
    };
  }
  return {
    product: top.product,
    matchScore: top.matchScore,
    citedSignals: [top.signal.id],
    reason: `Because ${top.rule.phrase(top.signal.value)}.`,
    readFields: [top.signal.id],
  };
}
