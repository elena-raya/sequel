"use client";

import { useState } from "react";
import { stages, type Stage } from "@/data/growth";
import { queries } from "@/data/warehouse";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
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

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>My own design · illustrative · no Ramp figures</p>
        <h1 className={styles.title}>Where AI could help</h1>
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
                <span className={styles.tile} style={{ "--tint": stageTint[s.id] } as React.CSSProperties}><Glyph name={stageIcon[s.id]} size={26} strokeWidth={1.7} /></span>
                <strong className={styles.name}>{s.name}</strong>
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
    </main>
  );
}
