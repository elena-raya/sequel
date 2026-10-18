import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { dana } from "@/data/company";
import { scenarios } from "@/data/scenarios";
import { stages } from "@/data/growth";
import { computeScorecard } from "@/lib/scorecard";
import script from "@/tour/script.json";
import durations from "@/tour/durations.json";

const appRoot = join(import.meta.dirname, "..");
const projectRoot = join(appRoot, "..");
const dash = new RegExp("[\\u2013\\u2014]");
const skip = new Set(["node_modules", ".next", ".venv", ".git", "public"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(projectRoot);
const text = (f: string) => readFileSync(f, "utf8");

describe("copy rules", () => {
  it("uses no em or en dashes in anything we wrote", () => {
    const ours = files.filter(
      (f) =>
        /\.(ts|tsx|json|md|css|py|svg)$/.test(f) &&
        !f.endsWith("package-lock.json") &&
        !f.endsWith("AGENTS.md") && // written by Next.js, not by us
        !f.endsWith("CLAUDE.md") &&
        !f.endsWith(".test.ts") &&
        !f.endsWith(".test.tsx"),
    );
    const bad = ours.filter((f) => dash.test(text(f))).map((f) => relative(projectRoot, f));
    expect(bad).toEqual([]);
  });

  it("uses no underscores in file names we created", () => {
    const bad = files
      .map((f) => relative(projectRoot, f))
      .filter((f) => /(^|\/)[^/]*_[^/]*$/.test(f));
    expect(bad).toEqual([]);
  });

  it("never puts an OpenAI key or a secret in the browser bundle sources", () => {
    const sources = files.filter((f) => /\/src\/.*\.(ts|tsx)$/.test(f) && !f.includes("/api/") && !f.endsWith(".test.ts") && !f.endsWith(".test.tsx"));
    for (const f of sources) {
      expect(text(f), relative(projectRoot, f)).not.toMatch(/OPENAI_API_KEY|sk-[A-Za-z0-9]{20,}|NEXT_PUBLIC_OPENAI/);
    }
  });

  it("does not use Ramp's name as a brand or copy its logo or colors", () => {
    const css = files.filter((f) => f.endsWith(".css")).map(text).join("\n");
    expect(css).not.toMatch(/ramp/i);
    expect(files.some((f) => /ramp[-.]?logo/i.test(f))).toBe(false);
  });
});

describe("evidence tags", () => {
  const allowed = new Set(["measured", "public", "assumption", "illustrative"]);

  it("tags every signal in the company and every scenario", () => {
    for (const s of dana) expect(allowed.has(s.tag), s.id).toBe(true);
    for (const sc of scenarios) for (const s of sc.signals) expect(allowed.has(s.tag), `${sc.id} ${s.id}`).toBe(true);
  });

  it("tags every growth stage", () => {
    for (const s of stages) expect(allowed.has(s.tag), s.id).toBe(true);
  });
});

describe("README says what is true", () => {
  const readme = readFileSync(join(appRoot, "README.md"), "utf8");

  it("states the real number of misses", () => {
    const misses = computeScorecard(scenarios).misses.length;
    expect(readme).toContain(`it misses ${misses} of ${scenarios.length}`);
  });

  it("states the real length of the tour", () => {
    const seconds = Math.round(Object.values(durations as Record<string, number>).reduce((a, b) => a + b, 0));
    expect(readme).toContain(`${script.length} parts, about ${seconds} seconds`);
  });
});

describe("cursor", () => {
  it("shows a pointer on everything clickable", () => {
    const css = readFileSync(join(appRoot, "src/app/globals.css"), "utf8");
    const rule = css.match(/([^{}]*)\{\s*cursor: pointer;\s*\}/);
    expect(rule, "a global cursor rule").toBeTruthy();
    for (const sel of ["button", '[role="button"]', '[role="tab"]', "summary", "a[href]", "select", 'input[type="range"]']) {
      expect(rule![1], sel).toContain(sel);
    }
  });
});
