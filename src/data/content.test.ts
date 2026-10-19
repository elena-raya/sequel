import { describe, expect, it } from "vitest";
import { stages } from "./growth";
import { experiments, memo, plan } from "./memo";
import { queries } from "./warehouse";
import { rows as postingRows } from "./posting";
import { readFileSync } from "node:fs";
import { join } from "node:path";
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

describe("posting match", () => {
  const shell = readFileSync(join(import.meta.dirname, "../components/Shell.tsx"), "utf8");
  const tabIds = [...shell.matchAll(/\{ id: "([a-z]+)", label:/g)].map((m) => m[1]);

  it("covers every bullet the posting lists", () => {
    // The posting has eight "What you'll do" bullets and seven "What you need" bullets. Some split into two rows here.
    expect(postingRows.filter((r) => r.group === "do").length).toBeGreaterThanOrEqual(8);
    expect(postingRows.filter((r) => r.group === "need").length).toBeGreaterThanOrEqual(7);
  });

  it("sends every shown or partly-shown row to a real tab, and never overclaims", () => {
    for (const r of postingRows) {
      if (r.status !== "resume") expect(r.tab, r.line).toBeTruthy();
      if (r.tab) expect(tabIds, r.line).toContain(r.tab);
      expect(r.where.length, r.line).toBeGreaterThan(5);
    }
    // Degree and years of experience cannot be shown by an app, so they point to the resume.
    const resumeLines = postingRows.filter((r) => r.status === "resume").map((r) => r.line).join(" ");
    expect(resumeLines).toMatch(/BA\/BS/);
    expect(resumeLines).toMatch(/4\+ years/);
  });

  it("is honest that Figma and real customer conversations are not in this build", () => {
    const figma = postingRows.find((r) => /Figma/.test(r.line))!;
    expect(figma.status).toBe("partly");
    expect(figma.where).toMatch(/Figma is not in this build/);
    const research = postingRows.find((r) => /Customer research/.test(r.line))!;
    expect(research.status).toBe("partly");
  });

  it("names design and marketing in the memo ask, as the posting asks", () => {
    expect(memo.ask).toMatch(/data scientist/);
    expect(memo.ask).toMatch(/engineer/);
    expect(memo.ask).toMatch(/designer/);
    expect(memo.ask).toMatch(/Marketing/);
  });
});
