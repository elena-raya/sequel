import { describe, expect, it } from "vitest";
import { checkWording } from "./factcheck";

const facts = { product: "billpay" as const, allowedNumbers: [41] };

describe("fact check", () => {
  it("accepts a friendlier sentence that keeps the facts", () => {
    const r = checkWording("Dana, 41 vendor bills were paid by hand last month, so Bill pay could lift that load.", facts);
    expect(r.ok).toBe(true);
  });

  it("rejects an invented claim about savings", () => {
    const r = checkWording("41 bills were paid by hand. Companies like yours save 30% with Bill pay.", facts);
    expect(r.ok).toBe(false);
    expect(r.problems.join(" ")).toMatch(/invented number 30|claim/);
  });

  it("rejects an invented number even with no claim words", () => {
    const r = checkWording("You paid 52 vendor bills by hand last month.", facts);
    expect(r.ok).toBe(false);
  });

  it("rejects dropping the number the reason depends on", () => {
    const r = checkWording("Many vendor bills were paid by hand last month.", facts);
    expect(r.problems).toContain("dropped number 41");
  });

  it("rejects naming a different product", () => {
    const r = checkWording("41 bills were paid by hand, so Travel might help.", facts);
    expect(r.ok).toBe(false);
  });

  it("rejects empty and overlong output", () => {
    expect(checkWording("", facts).ok).toBe(false);
    expect(checkWording("41 " + "word ".repeat(80), facts).ok).toBe(false);
  });
});
