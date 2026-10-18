import { products } from "@/data/company";
import type { ProductId } from "./types";

export type Facts = {
  product: ProductId;
  // Values the reason is allowed to state, for example 41.
  allowedNumbers: number[];
};

export type CheckResult = { ok: boolean; problems: string[] };

const MAX_CHARS = 280;

// Words that would add a claim the data does not hold.
const unsupportedClaim =
  /guarantee|\bsav(e|es|ed|ing|ings)\b|\bmost (companies|teams|businesses)\b|\bindustry\b|\bbenchmark|\bfaster\b|\bcheaper\b|\broi\b|\bproven\b/i;

function numbersIn(text: string): number[] {
  return (text.match(/\d+(\.\d+)?/g) ?? []).map(Number);
}

// Rejects a reworded reason that adds a fact the data does not hold.
export function checkWording(candidate: string, facts: Facts): CheckResult {
  const problems: string[] = [];
  const text = candidate.trim();

  if (!text) problems.push("empty");
  if (text.length > MAX_CHARS) problems.push("too long");
  if (/\n/.test(text)) problems.push("more than one paragraph");

  const found = numbersIn(text);
  for (const n of found) {
    if (!facts.allowedNumbers.includes(n)) problems.push(`invented number ${n}`);
  }
  for (const n of facts.allowedNumbers) {
    if (!found.includes(n)) problems.push(`dropped number ${n}`);
  }

  const lower = text.toLowerCase();
  for (const p of products) {
    if (p.id === facts.product) continue;
    // Match the product name as a word, so "card" inside another word does not trip it.
    const word = p.name.toLowerCase();
    if (new RegExp(`\\b${word}\\b`).test(lower)) problems.push(`names another product: ${p.name}`);
  }

  if (unsupportedClaim.test(text)) problems.push("makes a claim the data does not hold");

  return { ok: problems.length === 0, problems };
}
