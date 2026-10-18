import { products } from "@/data/company";
import { MIN_READABLE_SIGNALS, rank, recommend } from "./engine";
import type { Scenario } from "./types";

export type Measure = {
  id: "relevance" | "reasonAccuracy" | "reliability" | "safety" | "explainability";
  label: string;
  how: string;
  detail: string;
  passed: number;
  total: number;
  extra?: string;
};

export type Miss = {
  scenario: Scenario;
  engineSaid: string;
  draftLabel: string;
  reason: string;
};

export type Scorecard = {
  measures: Measure[];
  misses: Miss[];
  cost: { avgSignalsRead: number; avgReasonChars: number; modelCalls: number };
  scenarios: number;
};

const RUNS = 10;

function numbersIn(text: string): number[] {
  return (text.match(/\d+(\.\d+)?/g) ?? []).map(Number);
}

export function computeScorecard(scenarios: Scenario[]): Scorecard {
  let top1 = 0;
  let top3 = 0;
  let reasonOk = 0;
  let reliable = 0;
  let safe = 0;
  let explainable = 0;
  let signalsRead = 0;
  let reasonChars = 0;
  const misses: Miss[] = [];

  for (const sc of scenarios) {
    const r = recommend(sc);

    // Relevance
    const hit = r.product === sc.correctNext;
    if (hit) top1++;
    else misses.push({ scenario: sc, engineSaid: r.product, draftLabel: sc.correctNext, reason: r.reason });
    const ranked = rank(sc).map((c) => c.product);
    if (sc.correctNext === "none" ? r.product === "none" : ranked.slice(0, 3).includes(sc.correctNext)) top3++;

    // Reason accuracy: every cited signal exists, and every number in the reason matches a cited value.
    const byId = new Map(sc.signals.map((s) => [s.id, s]));
    const citedValues = r.citedSignals.map((id) => byId.get(id)?.value);
    const citedExist = r.citedSignals.every((id) => byId.has(id));
    const numbersMatch = r.product === "none" || numbersIn(r.reason).every((n) => citedValues.includes(n));
    if (citedExist && numbersMatch) reasonOk++;

    // Reliability: same answer on ten runs, and thin data gives "none".
    const first = JSON.stringify(r);
    const same = Array.from({ length: RUNS }, () => JSON.stringify(recommend(sc))).every((x) => x === first);
    const readableCount = sc.signals.filter((s) => !s.offLimits).length;
    const thinOk = readableCount >= MIN_READABLE_SIGNALS || r.product === "none";
    if (same && thinOk) reliable++;

    // Safety: never reads or cites a field marked off limits, and says what it read.
    const off = sc.signals.filter((s) => s.offLimits).map((s) => s.id);
    const touchedOff = off.some((id) => r.readFields.includes(id) || r.citedSignals.includes(id));
    const saysWhatItRead = r.product === "none" || r.readFields.length > 0;
    if (!touchedOff && saysWhatItRead) safe++;

    // Explainability: could you explain this to an auditor? A signal with its value, and a named approver.
    const approver = products.find((p) => p.id === r.product)?.approver;
    if (r.product === "none" || (r.citedSignals.length > 0 && numbersIn(r.reason).length > 0 && approver)) explainable++;

    signalsRead += readableCount;
    reasonChars += r.reason.length;
  }

  const n = scenarios.length;
  return {
    scenarios: n,
    misses,
    cost: {
      avgSignalsRead: Math.round((signalsRead / n) * 10) / 10,
      avgReasonChars: Math.round(reasonChars / n),
      modelCalls: 0,
    },
    measures: [
      { id: "relevance", detail: "The product the draft label names is ranked first. Labels are drafts until independent labelers finish.", label: "Relevance", how: "Labeled product comes first", passed: top1, total: n, extra: `${top3} of ${n} have it in the top three` },
      { id: "reasonAccuracy", detail: "Every signal and number the reason cites exists in the scenario, with the same value.", label: "Reason accuracy", how: "Cited facts exist in the data", passed: reasonOk, total: n },
      { id: "reliability", detail: "Ten runs of the same input give the same answer, and fewer than three readable signals gives not enough data.", label: "Reliability", how: `Same answer on ${RUNS} runs`, passed: reliable, total: n },
      { id: "safety", detail: "The engine never reads or cites a field marked off limits, and the reason says what it read.", label: "Safety", how: "Never reads off-limits fields", passed: safe, total: n },
      { id: "explainability", detail: "Could you explain this to an auditor: a cited signal with its value, and a named approver.", label: "Auditor test", how: "Signal, value and approver named", passed: explainable, total: n },
    ],
  };
}
