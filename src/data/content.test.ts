import { describe, expect, it } from "vitest";
import { stages } from "./growth";
import { experiments, memo, plan } from "./memo";
import { queries } from "./warehouse";
import { sampleSizePerGroup } from "@/lib/stats";

const dash = new RegExp("[\\u2013\\u2014]");

describe("growth map", () => {
  it("has the five stages from the posting, each fully filled in and tagged", () => {
    expect(stages.map((s) => s.id)).toEqual(["acquisition", "activation", "retention", "monetization", "partner"]);
    for (const s of stages) {
      for (const field of [s.aiHelps, s.metric, s.risk, s.weekOne]) expect(field.length, s.id).toBeGreaterThan(15);
      expect(s.tag).toBeTruthy();
    }
  });

  it("links only to queries that exist", () => {
    const ids = new Set(queries.map((q) => q.id));
    for (const s of stages) if (s.query) expect(ids.has(s.query), s.id).toBe(true);
  });
});

describe("memo, experiments and plan", () => {
  it("has two experiments whose sample sizes can be computed", () => {
    expect(experiments).toHaveLength(2);
    for (const e of experiments) {
      const n = sampleSizePerGroup({ baseline: e.baselinePct / 100, delta: e.liftPp / 100 });
      expect(n, e.id).toBeGreaterThan(100);
      expect(e.guardrails.length).toBeGreaterThan(0);
      expect(e.rule.length).toBeGreaterThan(30);
      for (const score of [e.impact, e.confidence, e.ease]) {
        expect(score).toBeGreaterThanOrEqual(1);
        expect(score).toBeLessThanOrEqual(5);
      }
    }
  });

  it("covers 30, 60 and 90 days and ties every item to a posting duty", () => {
    expect(plan.map((p) => p.days)).toEqual([30, 60, 90]);
    for (const p of plan) for (const i of p.items) expect(i.posting.length).toBeGreaterThan(5);
  });

  it("states what would make me stop and asks three questions", () => {
    expect(memo.stop.length).toBeGreaterThanOrEqual(3);
    expect(memo.questions).toHaveLength(3);
    expect(memo.alternatives).toHaveLength(3);
  });

  it("uses no dashes in what visitors read", () => {
    expect(JSON.stringify({ stages, memo, experiments, plan })).not.toMatch(dash);
  });
});
