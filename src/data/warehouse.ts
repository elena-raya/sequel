import type { Database } from "sql.js";
import { mulberry32 } from "@/lib/simulate";

// An invented warehouse. Seeded, so it is identical every load. Nothing here is real data.

export type Customer = { id: number; signup_date: string | null; segment: string | null; active_m2: 0 | 1; arm: "treated" | "holdout" | null };
export type ProductEvent = { customer_id: number; product: string; adopted_on: string };
export type Rec = { id: number; customer_id: number; product: string; shown_on: string; outcome: "accepted" | "dismissed" | "ignored"; reason: string | null };
export type Warehouse = { customers: Customer[]; events: ProductEvent[]; recs: Rec[] };

const START = Date.UTC(2026, 0, 1);
const DAY = 86400000;

export function addDays(iso: string, n: number): string {
  return new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY);
}

function pick<T>(rand: () => number, items: [T, number][]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  return items[items.length - 1][0];
}

const PRODUCTS: [string, number][] = [["billpay", 0.5], ["procurement", 0.2], ["accounting", 0.15], ["travel", 0.1], ["treasury", 0.05]];
const REASONS: [string, number][] = [["wrong time", 0.35], ["need approval first", 0.3], ["can't audit it yet", 0.2], ["already covered", 0.15]];
const SEGMENTS: [string, number][] = [["starter", 0.5], ["growth", 0.35], ["mid-market", 0.15]];

export function generateWarehouse(seed = 2026, count = 1600): Warehouse {
  const rand = mulberry32(seed);
  const customers: Customer[] = [];
  const events: ProductEvent[] = [];
  const recs: Rec[] = [];

  for (let id = 1; id <= count; id++) {
    const signup = new Date(START + Math.floor(rand() * 120) * DAY).toISOString().slice(0, 10);
    const activated = rand() < 0.82;
    const arm = activated ? (rand() < 0.2 ? "holdout" : "treated") : null;
    customers.push({
      id,
      signup_date: signup,
      segment: pick(rand, SEGMENTS),
      active_m2: rand() < (activated ? 0.78 : 0.35) ? 1 : 0,
      arm,
    });
    if (!activated) continue;

    const firstOn = addDays(signup, Math.floor(rand() * 10));
    events.push({ customer_id: id, product: "cards", adopted_on: firstOn });

    const recProduct = pick(rand, PRODUCTS);
    let adoptedProduct: string | null = null;
    let adoptedOn: string | null = null;

    if (arm === "treated") {
      const shown = addDays(firstOn, 7);
      const u = rand();
      if (u < 0.04) {
        adoptedProduct = recProduct;
        adoptedOn = addDays(shown, 1 + Math.floor(rand() * 14));
        recs.push({ id: recs.length + 1, customer_id: id, product: recProduct, shown_on: shown, outcome: "accepted", reason: null });
      } else if (u < 0.3) {
        recs.push({ id: recs.length + 1, customer_id: id, product: recProduct, shown_on: shown, outcome: "dismissed", reason: pick(rand, REASONS) });
      } else {
        recs.push({ id: recs.length + 1, customer_id: id, product: recProduct, shown_on: shown, outcome: "ignored", reason: null });
      }
    }

    // Anyone can adopt a second product on their own.
    if (!adoptedProduct && rand() < 0.1) {
      adoptedProduct = pick(rand, PRODUCTS);
      adoptedOn = addDays(firstOn, 1 + Math.floor(rand() * 28));
    }
    if (adoptedProduct && adoptedOn) events.push({ customer_id: id, product: adoptedProduct, adopted_on: adoptedOn });
  }

  // Planted defects, so the data-quality query has something real to find.
  const activatedIds = events.filter((e) => e.product === "cards").map((e) => e.customer_id);
  for (let i = 0; i < 3; i++) {
    const c = customers[activatedIds[i * 40] - 1];
    events.push({ customer_id: c.id, product: "travel", adopted_on: addDays(c.signup_date as string, -2) });
  }
  for (let i = 0; i < 2; i++) {
    const e = events.find((x) => x.customer_id === activatedIds[200 + i * 50] && x.product === "cards") as ProductEvent;
    events.push({ ...e });
  }
  for (let i = 0; i < 6; i++) customers[300 + i * 7].segment = null;

  return { customers, events, recs };
}

export const schemaSql = `
CREATE TABLE customers (id INTEGER PRIMARY KEY, signup_date TEXT, segment TEXT, active_m2 INTEGER, arm TEXT);
CREATE TABLE product_events (customer_id INTEGER, product TEXT, adopted_on TEXT);
CREATE TABLE recommendations (id INTEGER PRIMARY KEY, customer_id INTEGER, product TEXT, shown_on TEXT, outcome TEXT, reason TEXT);
`;

export function populate(db: Database, w: Warehouse) {
  db.run(schemaSql);
  db.run("BEGIN");
  const c = db.prepare("INSERT INTO customers VALUES (?,?,?,?,?)");
  for (const r of w.customers) c.run([r.id, r.signup_date, r.segment, r.active_m2, r.arm]);
  c.free();
  const e = db.prepare("INSERT INTO product_events VALUES (?,?,?)");
  for (const r of w.events) e.run([r.customer_id, r.product, r.adopted_on]);
  e.free();
  const x = db.prepare("INSERT INTO recommendations VALUES (?,?,?,?,?,?)");
  for (const r of w.recs) x.run([r.id, r.customer_id, r.product, r.shown_on, r.outcome, r.reason]);
  x.free();
  db.run("COMMIT");
}

export type QueryDef = { id: string; title: string; question: string; sql: string };

const firstCte = `WITH first AS (
  SELECT customer_id, MIN(adopted_on) AS first_on
  FROM product_events
  WHERE product = 'cards'
  GROUP BY customer_id
)`;

const secondFlag = `EXISTS (
      SELECT 1 FROM product_events e
      WHERE e.customer_id = f.customer_id
        AND e.product <> 'cards'
        AND julianday(e.adopted_on) - julianday(f.first_on) BETWEEN 1 AND 28
    )`;

export const queries: QueryDef[] = [
  {
    id: "q1",
    title: "First-product activation",
    question: "What share of each signup month adopted the first product (cards)?",
    sql: `SELECT cohort,
       COUNT(*) AS customers,
       SUM(activated) AS activated,
       ROUND(100.0 * SUM(activated) / COUNT(*), 1) AS pct
FROM (
  SELECT strftime('%Y-%m', c.signup_date) AS cohort,
         EXISTS (SELECT 1 FROM product_events e
                 WHERE e.customer_id = c.id AND e.product = 'cards') AS activated
  FROM customers c
)
GROUP BY cohort
ORDER BY cohort;`,
  },
  {
    id: "q2",
    title: "Second-product activation within 28 days",
    question: "Of customers who adopted cards, what share adopted another product within 28 days?",
    sql: `${firstCte}
SELECT cohort,
       COUNT(*) AS activated,
       SUM(second) AS second_28,
       ROUND(100.0 * SUM(second) / COUNT(*), 1) AS pct
FROM (
  SELECT strftime('%Y-%m', c.signup_date) AS cohort,
         ${secondFlag} AS second
  FROM first f
  JOIN customers c ON c.id = f.customer_id
)
GROUP BY cohort
ORDER BY cohort;`,
  },
  {
    id: "q3",
    title: "Dismissal reasons by stage",
    question: "When people said not now, why, and how long after signup?",
    sql: `SELECT CASE
         WHEN julianday(r.shown_on) - julianday(c.signup_date) < 14 THEN '1 first two weeks'
         WHEN julianday(r.shown_on) - julianday(c.signup_date) < 45 THEN '2 weeks three to six'
         ELSE '3 later'
       END AS stage,
       r.reason,
       COUNT(*) AS dismissals
FROM recommendations r
JOIN customers c ON c.id = r.customer_id
WHERE r.outcome = 'dismissed'
GROUP BY stage, r.reason
ORDER BY stage, dismissals DESC, r.reason;`,
  },
  {
    id: "q4",
    title: "Cohort retention",
    question: "What share of each signup month was still active in month two?",
    sql: `SELECT strftime('%Y-%m', signup_date) AS cohort,
       COUNT(*) AS customers,
       SUM(active_m2) AS active_month_two,
       ROUND(100.0 * SUM(active_m2) / COUNT(*), 1) AS pct
FROM customers
GROUP BY cohort
ORDER BY cohort;`,
  },
  {
    id: "q5",
    title: "Treated versus holdout",
    question: "Did customers shown the Next Step card adopt a second product more often than the holdout?",
    sql: `${firstCte},
flagged AS (
  SELECT c.arm,
         ${secondFlag} AS second
  FROM first f
  JOIN customers c ON c.id = f.customer_id
  WHERE c.arm IS NOT NULL
),
rates AS (
  SELECT arm,
         COUNT(*) AS customers,
         SUM(second) AS second_28,
         ROUND(100.0 * SUM(second) / COUNT(*), 2) AS pct
  FROM flagged
  GROUP BY arm
)
SELECT arm, customers, second_28, pct FROM rates
UNION ALL
SELECT 'lift (treated minus holdout)', NULL, NULL,
       ROUND((SELECT pct FROM rates WHERE arm = 'treated')
           - (SELECT pct FROM rates WHERE arm = 'holdout'), 2);`,
  },
  {
    id: "q6",
    title: "Data quality",
    question: "What is wrong with the data before anyone trusts a number from it?",
    sql: `SELECT 'customers with no signup date' AS check_name, COUNT(*) AS bad_rows
FROM customers WHERE signup_date IS NULL
UNION ALL
SELECT 'customers with no segment', COUNT(*) FROM customers WHERE segment IS NULL
UNION ALL
SELECT 'adopted before signup', COUNT(*)
FROM product_events e JOIN customers c ON c.id = e.customer_id
WHERE e.adopted_on < c.signup_date
UNION ALL
SELECT 'duplicate adoption rows', COUNT(*) FROM (
  SELECT customer_id, product FROM product_events
  GROUP BY customer_id, product HAVING COUNT(*) > 1
)
UNION ALL
SELECT 'recommended after already adopted', COUNT(*)
FROM recommendations r
WHERE EXISTS (SELECT 1 FROM product_events e
              WHERE e.customer_id = r.customer_id
                AND e.product = r.product
                AND e.adopted_on < r.shown_on);`,
  },
];

// The same metrics, computed in plain TypeScript. A test fails if SQL and TypeScript disagree.
export type Row = (string | number | null)[];

const round = (x: number, d: number) => Math.round(x * 10 ** d) / 10 ** d;
const cohortOf = (d: string) => d.slice(0, 7);

function firstCards(w: Warehouse): Map<number, string> {
  const m = new Map<number, string>();
  for (const e of w.events) {
    if (e.product !== "cards") continue;
    const cur = m.get(e.customer_id);
    if (!cur || e.adopted_on < cur) m.set(e.customer_id, e.adopted_on);
  }
  return m;
}

function hasSecond(w: Warehouse, id: number, firstOn: string): boolean {
  return w.events.some((e) => {
    if (e.customer_id !== id || e.product === "cards") return false;
    const d = daysBetween(firstOn, e.adopted_on);
    return d >= 1 && d <= 28;
  });
}

function groupRows<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) m.set(key(it), [...(m.get(key(it)) ?? []), it]);
  return m;
}

export function expectedRows(w: Warehouse): Record<string, Row[]> {
  const first = firstCards(w);
  const byId = new Map(w.customers.map((c) => [c.id, c]));

  const q1 = [...groupRows(w.customers, (c) => cohortOf(c.signup_date as string)).entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([cohort, cs]) => {
      const activated = cs.filter((c) => first.has(c.id)).length;
      return [cohort, cs.length, activated, round((100 * activated) / cs.length, 1)] as Row;
    });

  const secondRows = [...first.entries()].map(([id, on]) => ({ id, cohort: cohortOf(byId.get(id)!.signup_date as string), arm: byId.get(id)!.arm, second: hasSecond(w, id, on) }));

  const q2 = [...groupRows(secondRows, (r) => r.cohort).entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([cohort, rs]) => {
      const s = rs.filter((r) => r.second).length;
      return [cohort, rs.length, s, round((100 * s) / rs.length, 1)] as Row;
    });

  const stageOf = (days: number) => (days < 14 ? "1 first two weeks" : days < 45 ? "2 weeks three to six" : "3 later");
  const dismissed = w.recs
    .filter((r) => r.outcome === "dismissed")
    .map((r) => ({ stage: stageOf(daysBetween(byId.get(r.customer_id)!.signup_date as string, r.shown_on)), reason: r.reason as string }));
  const q3 = [...groupRows(dismissed, (d) => `${d.stage}|${d.reason}`).entries()]
    .map(([k, v]) => ({ stage: k.split("|")[0], reason: k.split("|")[1], n: v.length }))
    .sort((a, b) => (a.stage < b.stage ? -1 : a.stage > b.stage ? 1 : b.n - a.n || (a.reason < b.reason ? -1 : 1)))
    .map((d) => [d.stage, d.reason, d.n] as Row);

  const q4 = [...groupRows(w.customers, (c) => cohortOf(c.signup_date as string)).entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([cohort, cs]) => {
      const a = cs.reduce((s, c) => s + c.active_m2, 0);
      return [cohort, cs.length, a, round((100 * a) / cs.length, 1)] as Row;
    });

  const arms = (["treated", "holdout"] as const).map((arm) => {
    const rs = secondRows.filter((r) => r.arm === arm);
    const s = rs.filter((r) => r.second).length;
    return { arm, n: rs.length, s, pct: round((100 * s) / rs.length, 2) };
  });
  // SQL orders arms by GROUP BY, which sorts text ascending: holdout before treated.
  const q5: Row[] = [...arms].sort((a, b) => (a.arm < b.arm ? -1 : 1)).map((a) => [a.arm, a.n, a.s, a.pct] as Row);
  q5.push(["lift (treated minus holdout)", null, null, round(arms[0].pct - arms[1].pct, 2)]);

  const dupKeys = [...groupRows(w.events, (e) => `${e.customer_id}|${e.product}`).values()].filter((v) => v.length > 1).length;
  const q6: Row[] = [
    ["customers with no signup date", w.customers.filter((c) => c.signup_date === null).length],
    ["customers with no segment", w.customers.filter((c) => c.segment === null).length],
    ["adopted before signup", w.events.filter((e) => e.adopted_on < (byId.get(e.customer_id)!.signup_date as string)).length],
    ["duplicate adoption rows", dupKeys],
    [
      "recommended after already adopted",
      w.recs.filter((r) => w.events.some((e) => e.customer_id === r.customer_id && e.product === r.product && e.adopted_on < r.shown_on)).length,
    ],
  ];

  return { q1, q2, q3, q4, q5, q6 };
}

export const warehouse = generateWarehouse();
