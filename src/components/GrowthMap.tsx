"use client";

import { useMemo, useState } from "react";
import { stages, type Stage } from "@/data/growth";
import { expectedRows, queries, warehouse, type Row } from "@/data/warehouse";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import { PartnerView } from "./PartnerView";
import styles from "./GrowthMap.module.css";

type Props = { onOpenQuery: (id: string) => void };

const stageTint: Record<Stage["id"], string> = {
  acquisition: "var(--sky)",
  activation: "var(--butter)",
  retention: "var(--mint)",
  monetization: "var(--peach)",
  partner: "var(--lilac)",
};

const stageIcon: Record<Stage["id"], IconName> = {
  acquisition: "target",
  activation: "bolt",
  retention: "repeat",
  monetization: "coin",
  partner: "users",
};

export function GrowthMap({ onOpenQuery }: Props) {
  const [open, setOpen] = useState<Stage["id"] | null>("monetization");

  // Live numbers for the stages this invented data can measure. They come from the same rows as the SQL tab.
  const kpis = useMemo(() => {
    const r = expectedRows(warehouse);
    const sum = (rows: Row[], i: number) => rows.reduce((s, x) => s + (x[i] as number), 0);
    const pct = (a: number, b: number) => `${Math.round((100 * a) / b)}%`;
    const treated = r.q5.find((x) => x[0] === "treated");
    const holdout = r.q5.find((x) => x[0] === "holdout");
    return {
      activation: { value: pct(sum(r.q1, 2), sum(r.q1, 1)), label: "adopt the first product" },
      retention: { value: pct(sum(r.q4, 2), sum(r.q4, 1)), label: "active in month two" },
      monetization: { value: `${Number(treated?.[3]).toFixed(1)}%`, label: `second product, vs ${Number(holdout?.[3]).toFixed(1)}% holdout` },
    } as Partial<Record<Stage["id"], { value: string; label: string }>>;
  }, []);

  // Where people said not now, which is where finance teams hit friction.
  const friction = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of warehouse.recs) if (r.outcome === "dismissed" && r.reason) counts.set(r.reason, (counts.get(r.reason) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, []);
  const frictionTop = Math.max(1, ...friction.map(([, n]) => n));

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>My own design · illustrative · no Ramp figures</p>
        <h1 className="sr">Where AI could help</h1>
        <p className={styles.hint}><Glyph name="hand" size={18} /> Tap a stage to open it.</p>
      </header>

      <ol className={styles.flow} data-tour="growth" aria-label="Five growth stages">
        {stages.map((s, i) => {
          const q = s.query ? queries.find((x) => x.id === s.query) : undefined;
          const isOpen = open === s.id;
          return (
            <Depth as="li" key={s.id} className={`${styles.stage} ${isOpen ? styles.open : ""} ${s.id === "partner" ? styles.partner : ""}`} delay={i * 110} tilt={6}>
              <span className={styles.num} aria-hidden="true">{i + 1}</span>
              <button
                className={styles.head}
                aria-expanded={isOpen}
                aria-controls={`stage-${s.id}`}
                onClick={() => setOpen(isOpen ? null : s.id)}
              >
                <span className={styles.tile} style={{ "--tint": stageTint[s.id] } as React.CSSProperties}><Glyph name={stageIcon[s.id]} size={20} strokeWidth={1.8} /></span>
                <strong className={styles.name}>{s.name}</strong>
                <span className={styles.kpi}>
                  <b>{kpis[s.id]?.value ?? "n/a"}</b>
                  <small>{kpis[s.id]?.label ?? "not in this invented data"}</small>
                </span>
                <span className={styles.metric}><Glyph name="chart" size={14} /> {s.metric}</span>
              </button>
              <div id={`stage-${s.id}`} className={styles.more} hidden={!isOpen}>
                <p className={styles.row}><Glyph name="spark" size={18} className={styles.good} /><span>{s.aiHelps}</span></p>
                <p className={styles.row}><Glyph name="alert" size={18} className={styles.warn} /><span>{s.risk}</span></p>
                <p className={styles.row}><Glyph name="flag" size={18} /><span>{s.weekOne}</span></p>
                <div className={styles.foot}>
                  <span className={styles.tag}>{s.tag}</span>
                  {q && (
                    <button className={styles.link} onClick={() => onOpenQuery(q.id)}>
                      <Glyph name="db" size={16} /> See the query
                    </button>
                  )}
                </div>
                {s.id === "partner" && <p className={styles.joins}><Glyph name="arrow" size={14} /> Joins at acquisition and activation</p>}
              </div>
            </Depth>
          );
        })}
      </ol>

      <Depth as="section" className={styles.friction} aria-labelledby="friction-h" tilt={0}>
        <div className={styles.frictionHead}>
          <h2 id="friction-h" className={styles.h2}><Glyph name="alert" size={20} /> Where teams hit friction</h2>
          <button className={styles.link} onClick={() => onOpenQuery("q3")}>
            <Glyph name="db" size={16} /> See the query
          </button>
        </div>
        <ul className={styles.fbars} aria-label="Reasons people said not now">
          {friction.map(([reason, n], i) => (
            <li key={reason}>
              <span className={styles.fLabel}>{reason.charAt(0).toUpperCase() + reason.slice(1)}</span>
              <span className={styles.fTrack}>
                <i style={{ transform: `scaleX(${n / frictionTop})`, animationDelay: `${i * 70}ms` }} />
              </span>
              <span className={styles.fValue}>{n}</span>
            </li>
          ))}
        </ul>
        <span className={styles.tag}>invented data</span>
      </Depth>

      <PartnerView />
    </main>
  );
}
