"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type initSqlJsType from "sql.js";
import type { Database } from "sql.js";
import { populate, queries, warehouse } from "@/data/warehouse";
import { checkReadOnly } from "@/lib/sqlguard";
import { Glyph } from "./icons";
import { Depth } from "./motion";
import styles from "./SqlLab.module.css";

declare global {
  interface Window {
    initSqlJs?: typeof initSqlJsType;
  }
}

type Outcome = { columns: string[]; values: (string | number | null)[][] } | { error: string };

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window.initSqlJs === "function") return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the SQL engine."));
    document.head.appendChild(s);
  });
}

// Columns that read well as a bar next to the number.
const barColumns = new Set(["pct", "dismissals", "bad_rows"]);

type Cell = string | number | null;
type Bar = { label: string; value: number; note: string; flag: boolean; lift: boolean };

// Turn a result into bars: the words become the label, the best number becomes the bar.
function toBars(columns: string[], rows: Cell[][]): { bars: Bar[]; unit: string } {
  const numeric = columns.map((c, i) => ({ c, i })).filter(({ i }) => rows.some((r) => typeof r[i] === "number"));
  const valueCol = numeric.find(({ c }) => barColumns.has(c)) ?? numeric[numeric.length - 1];
  if (!valueCol) return { bars: [], unit: "" };
  const others = numeric.filter((n) => n.i !== valueCol.i);
  const bars = rows.map((r) => ({
    label: columns.map((_, i) => r[i]).filter((v, i) => typeof v === "string" && i !== valueCol.i).join(" · "),
    value: typeof r[valueCol.i] === "number" ? (r[valueCol.i] as number) : 0,
    note: others.filter((o) => typeof r[o.i] === "number").map((o) => `${r[o.i]} ${o.c.replace(/_/g, " ")}`).join(" · "),
    flag: valueCol.c === "bad_rows" && (r[valueCol.i] as number) > 0,
    lift: String(r[0]).startsWith("lift"),
  }));
  return { bars, unit: valueCol.c === "pct" ? "%" : "" };
}

type View = "chart" | "table" | "sql";

export function SqlLab({ active, initialQuery }: { active: boolean; initialQuery?: string }) {
  const [db, setDb] = useState<Database | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const started = useRef(false);
  const startAt = Math.max(0, queries.findIndex((x) => x.id === initialQuery));
  const [selected, setSelected] = useState(startAt);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [applied, setApplied] = useState(queries[startAt].sql);
  const [view, setView] = useState<View>("chart");

  // The engine is a 700 KB file, so it loads the first time the tab is opened.
  useEffect(() => {
    if (!active || started.current) return;
    started.current = true;
    (async () => {
      try {
        await loadScript("/sql/sql-wasm.js");
        const SQL = await window.initSqlJs!({ locateFile: (f) => `/sql/${f}` });
        const d = new SQL.Database();
        populate(d, warehouse);
        setDb(d);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : "Could not start the SQL engine.");
      }
    })();
  }, [active]);

  const q = queries[selected];
  const text = edits[q.id] ?? q.sql;

  const outcome: Outcome | null = useMemo(() => {
    if (!db) return null;
    const guard = checkReadOnly(applied);
    if (!guard.ok) return { error: guard.message };
    try {
      const res = db.exec(applied);
      if (!res.length) return { columns: [], values: [] };
      return { columns: res[0].columns, values: res[0].values as (string | number | null)[][] };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "The query failed." };
    }
  }, [db, applied]);

  function choose(i: number) {
    setSelected(i);
    setApplied(edits[queries[i].id] ?? queries[i].sql);
  }

  function reset() {
    setEdits((e) => {
      const next = { ...e };
      delete next[q.id];
      return next;
    });
    setApplied(q.sql);
  }

  const chart = outcome && "values" in outcome ? toBars(outcome.columns, outcome.values as Cell[][]) : null;
  const top = chart ? Math.max(1, ...chart.bars.map((b) => Math.abs(b.value))) : 1;

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>An in-browser database · invented data · nothing leaves this page</p>
        <h1 className={styles.title}>Ask the data</h1>
      </header>

      <nav className={styles.chips} aria-label="Queries">
        {queries.map((x, i) => (
          <button key={x.id} className={styles.chip} aria-pressed={i === selected} onClick={() => choose(i)}>
            <span className={styles.num}>{i + 1}</span>
            {x.title}
          </button>
        ))}
      </nav>

      <Depth as="section" className={styles.panel} aria-label={q.title} tilt={1}>
        <div className={styles.panelHead}>
          <h2 className={styles.h2} title={q.question}>{q.title}</h2>
          <div className={styles.seg} role="group" aria-label="View">
            <button aria-pressed={view === "chart"} onClick={() => setView("chart")}><Glyph name="chart" size={16} /> Chart</button>
            <button aria-pressed={view === "table"} onClick={() => setView("table")}><Glyph name="table" size={16} /> Table</button>
            <button aria-pressed={view === "sql"} onClick={() => setView("sql")}><Glyph name="code" size={16} /> SQL</button>
          </div>
        </div>

        <div className={styles.result} aria-live="polite">
          {loadError && <p className={styles.error}>{loadError}</p>}
          {!loadError && !outcome && <p className={styles.sub}>{active ? "Starting the database" : "Open this tab to start the database."}</p>}
          {outcome && "error" in outcome && <p className={styles.error}>{outcome.error}</p>}

          {chart && view === "chart" && (
            <ul className={styles.bars} aria-label={`${q.title} as bars`}>
              {chart.bars.map((b, ri) => (
                <li key={ri} className={`${b.flag ? styles.flagRow : ""} ${b.lift ? styles.liftRow : ""}`}>
                  <span className={styles.barLabel}>{b.label}</span>
                  <span className={styles.track}>
                    <i className={styles.grow} style={{ transform: `scaleX(${Math.abs(b.value) / top})`, animationDelay: `${ri * 60}ms` }} />
                  </span>
                  <span className={styles.barValue}>{b.value}{chart.unit}</span>
                  {b.note && <span className={styles.barNote}>{b.note}</span>}
                </li>
              ))}
            </ul>
          )}

          {outcome && "values" in outcome && view === "table" && (
            <div className={styles.scroll}>
              <table className={styles.table}>
                <thead>
                  <tr>{outcome.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
                </thead>
                <tbody>
                  {outcome.values.map((row, ri) => (
                    <tr key={ri}>
                      {row.map((cell, ci) => {
                        const col = outcome.columns[ci];
                        const isNum = typeof cell === "number";
                        const flag = col === "bad_rows" && isNum && cell > 0;
                        return (
                          <td key={ci} className={isNum ? styles.num2 : undefined}>
                            <span className={flag ? styles.flag : undefined}>{cell === null ? "" : String(cell)}</span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {view === "sql" && (
          <>
            <label htmlFor="sql-text" className={styles.h3}>The SQL, editable</label>
            <textarea
              id="sql-text"
              className={styles.code}
              spellCheck={false}
              value={text}
              onChange={(e) => setEdits((s) => ({ ...s, [q.id]: e.target.value }))}
              rows={Math.min(22, text.split("\n").length + 1)}
            />
            <div className={styles.row}>
              <button className={styles.run} onClick={() => setApplied(text)}><Glyph name="play" size={16} /> Run</button>
              <button className={styles.ghost} onClick={reset}><Glyph name="reset" size={16} /> Reset</button>
              <span className={styles.sub}><Glyph name="lock" size={14} /> Read-only</span>
            </div>
          </>
        )}
      </Depth>
    </main>
  );
}
