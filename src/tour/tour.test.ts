import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import script from "./script.json";
import durations from "./durations.json";
import { dana } from "@/data/company";
import { scenarios } from "@/data/scenarios";
import { experiments, memo, plan } from "@/data/memo";

const root = join(import.meta.dirname, "..", "..");
const read = (f: string) => readFileSync(join(root, f), "utf8");
const componentSource = readdirSync(join(root, "src/components"))
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => read(`src/components/${f}`))
  .join("\n");
const shell = read("src/components/Shell.tsx");
const tabIds = [...shell.matchAll(/\{ id: "([a-z]+)", label:/g)].map((m) => m[1]);
const dash = new RegExp("[\\u2013\\u2014]");

describe("tour script", () => {
  it("has unique ids and real text", () => {
    expect(new Set(script.map((s) => s.id)).size).toBe(script.length);
    for (const s of script) expect(s.text.trim().length).toBeGreaterThan(40);
  });

  it("points every part at a real tab and a real element", () => {
    expect(tabIds.length).toBeGreaterThanOrEqual(6);
    for (const s of script) {
      expect(tabIds, `${s.id} tab`).toContain(s.tab);
      expect(componentSource.includes(`data-tour="${s.target}"`), `${s.id} target ${s.target}`).toBe(true);
    }
  });

  it("starts with the introduction and ends by pointing at the memo", () => {
    expect(script[0].text).toMatch(/^Hi, I'm Kamakshi, and I go by Elena\./);
    expect(script[script.length - 1].tab).toBe("memo");
  });

  it("says numbers that the app actually shows", () => {
    const bills = dana.find((s) => s.id === "handPaidBills")!.value;
    expect(bills).toBe(41);
    expect(script.find((s) => s.target === "reason")!.text).toMatch(/Forty-one vendor bills/);
    expect(scenarios).toHaveLength(40);
    expect(script.find((s) => s.target === "gauges")!.text).toMatch(/Forty invented companies/);
  });

  it("walks through the memo and says counts that match it", () => {
    const text = (target: string) => script.find((s) => s.target === target)!.text;
    // Words for the numbers the memo really contains.
    expect(memo.why).toHaveLength(3);
    expect(text("memo-rec")).toMatch(/three reasons/);
    expect(memo.alternatives).toHaveLength(3);
    expect(text("memo-rec")).toMatch(/three options I rejected/);
    expect(memo.stop).toHaveLength(4);
    expect(text("memo-risks")).toMatch(/four things that would make me stop/);
    expect(experiments).toHaveLength(2);
    expect(text("memo-experiments")).toMatch(/two experiments/);
    expect(plan.map((p) => p.days)).toEqual([30, 60, 90]);
    expect(text("memo-plan")).toMatch(/ninety days/);
    expect(memo.questions).toHaveLength(3);
    expect(text("memo-questions")).toMatch(/three questions/);
    // Every memo part is on the memo tab, and they come in the order the page shows them.
    const memoParts = script.filter((s) => s.tab === "memo").map((s) => s.target);
    expect(memoParts).toEqual(["memo-rec", "memo-risks", "memo-experiments", "memo-plan", "memo-questions"]);
  });

  it("reads like a person talking, with none of the stock patterns", () => {
    const all = script.map((s) => s.text).join(" ");
    expect(all, "dashes").not.toMatch(dash);
    expect(all, "semicolons and colons").not.toMatch(/[;:]/);
    expect(all, "refuse then explain").not.toMatch(/\bI (won't|don't|didn't|never|haven't|can't|couldn't)\b/);
    expect(all, "contrast frames").not.toMatch(/\b(rather than|instead of|I'd rather)\b/i);
    expect(all, "not X but Y").not.toMatch(/\bnot (just |only )?[^.,]{1,50}, (but|it's)\b/i);
    expect(all, "sentences that open with No").not.toMatch(/(^|[.?!]\s)No [a-z]/);
    expect(all, "filler").not.toMatch(/\b(honestly|genuinely|truly|actually|really|simply|just)\b/i);
    expect(all, "stock words").not.toMatch(/\b(delve|leverage|robust|seamless|landscape|tapestry|testament|unlock|elevate|craft|journey|game-changer)\w*/i);
  });

  it("keeps sentences varied", () => {
    const sentences = script.flatMap((s) => s.text.split(/(?<=[.?!])\s+/));
    const starts = sentences.map((s) => s.split(" ")[0].toLowerCase());
    const share = (w: string) => starts.filter((x) => x === w).length / sentences.length;
    expect(share("i")).toBeLessThan(0.15);
    expect(share("the")).toBeLessThan(0.25);
    const lengths = sentences.map((s) => s.split(" ").length);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeGreaterThan(12);
  });
});

// Audio is rendered on the author's machine with Kokoro. Until it exists the check is skipped and says so.
// Set CHECK_AUDIO=1 (npm run check:audio) to require it, which is also what a release build should do.
const audioDir = join(root, "public/audio");
const renderedAny = existsSync(audioDir) && readdirSync(audioDir).some((f) => f.endsWith(".mp3"));
const mustHaveAudio = process.env.CHECK_AUDIO === "1" || renderedAny;

describe("tour audio", () => {
  it.skipIf(!mustHaveAudio)("has a clip and a duration for every part", () => {
    for (const s of script) {
      expect(existsSync(join(audioDir, `${s.id}.mp3`)), `${s.id}.mp3`).toBe(true);
      expect((durations as Record<string, number>)[s.id], `${s.id} duration`).toBeGreaterThan(3);
    }
  });
});
