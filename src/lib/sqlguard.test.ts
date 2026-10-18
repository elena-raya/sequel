import { describe, expect, it } from "vitest";
import { checkReadOnly } from "./sqlguard";
import { queries } from "@/data/warehouse";

describe("sql guard", () => {
  it("allows every shipped query", () => {
    for (const q of queries) expect(checkReadOnly(q.sql).ok, q.id).toBe(true);
  });

  it("allows a trailing semicolon, comments and a word inside a string", () => {
    expect(checkReadOnly("-- note\nSELECT 'update me' AS s;").ok).toBe(true);
  });

  it("blocks writes, stacked statements and anything not starting with SELECT or WITH", () => {
    expect(checkReadOnly("DROP TABLE customers").ok).toBe(false);
    expect(checkReadOnly("SELECT 1; DROP TABLE customers").ok).toBe(false);
    expect(checkReadOnly("UPDATE customers SET segment = 'x'").ok).toBe(false);
    expect(checkReadOnly("WITH x AS (SELECT 1) DELETE FROM customers").ok).toBe(false);
    expect(checkReadOnly("PRAGMA table_info(customers)").ok).toBe(false);
    expect(checkReadOnly("ATTACH DATABASE 'x' AS y").ok).toBe(false);
  });

  it("blocks an empty query", () => {
    expect(checkReadOnly("   ").ok).toBe(false);
  });
});
