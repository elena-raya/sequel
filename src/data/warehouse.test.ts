import { describe, expect, it } from "vitest";
import initSqlJs from "sql.js";
import { expectedRows, generateWarehouse, populate, queries } from "./warehouse";

describe("SQL tab", async () => {
  const SQL = await initSqlJs();
  const w = generateWarehouse();
  const db = new SQL.Database();
  populate(db, w);
  const expected = expectedRows(w);

  for (const q of queries) {
    it(`${q.id} (${q.title}) matches the TypeScript calculation`, () => {
      const res = db.exec(q.sql);
      expect(res).toHaveLength(1);
      expect(res[0].values).toEqual(expected[q.id]);
    });
  }

  it("is identical on every load", () => {
    expect(JSON.stringify(generateWarehouse())).toBe(JSON.stringify(w));
  });

  it("finds the planted data defects", () => {
    const rows = Object.fromEntries(expected.q6.map((r) => [r[0] as string, r[1] as number]));
    expect(rows["customers with no segment"]).toBe(6);
    expect(rows["adopted before signup"]).toBe(3);
    expect(rows["duplicate adoption rows"]).toBe(2);
  });
});
