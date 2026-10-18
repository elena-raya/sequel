"use client";

import { useMemo } from "react";
import { products } from "@/data/company";
import { scenarios } from "@/data/scenarios";
import { computeScorecard, type Measure } from "@/lib/scorecard";
import { Flip } from "./Flip";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import { signalMeta } from "./SignalBars";
import styles from "./Scorecard.module.css";

const measureIcon: Record<Measure["id"], IconName> = {
  relevance: "target",
  reasonAccuracy: "shield",
  reliability: "repeat",
  safety: "lock",
  explainability: "eye",
};

// Color bands are my own choice for reading the gauge, not a target and not Ramp's.
function band(pct: number): "pass" | "caution" | "stop" {
  if (pct >= 85) return "pass";
  if (pct >= 60) return "caution";
  return "stop";
}

const iconFor = (id: string): IconName => (id === "none" ? "stop" : (id as IconName));
const nameFor = (id: string) => (id === "none" ? "Nothing" : (products.find((p) => p.id === id)?.name ?? id));

function Gauge({ m, i }: { m: Measure; i: number }) {
  const pct = Math.round((m.passed / m.total) * 100);
  const tone = band(pct);
  return (
    <Depth as="li" className={styles.gauge} delay={i * 90} tilt={9}>
      <Flip
        tone={tone}
        label={`${m.label}: ${m.passed} of ${m.total}. ${m.detail}`}
        front={
          <>
            <div className={styles.dial} role="img" aria-label={`${pct} percent`}>
              <svg viewBox="0 0 44 44" width="84" height="84">
                <circle cx="22" cy="22" r="18" className={styles.bg} />
                <circle cx="22" cy="22" r="18" pathLength={100} strokeDasharray={`${pct} 100`} className={`${styles.fg} ${styles[tone]}`} />
              </svg>
              <span className={styles.pct}>
                <Glyph name={measureIcon[m.id]} size={18} />
                <b>{pct}<small>%</small></b>
              </span>
            </div>
            <strong className={styles.mname}>{m.label}</strong>
            <span className={styles.count}>{m.passed} of {m.total}</span>
          </>
        }
        back={
          <>
            <Glyph name={measureIcon[m.id]} size={26} />
            <span>{m.detail}</span>
            {m.extra && <b>{m.extra}</b>}
          </>
        }
      />
    </Depth>
  );
}

export function Scorecard() {
  const card = useMemo(() => computeScorecard(scenarios), []);
  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <p className={styles.badge}>Invented scenarios · draft labels, not yet independent</p>
        <h1 className={styles.title}>How the recommender grades</h1>
        <p className={styles.hint}><Glyph name="hand" size={18} /> Tap a card to flip it.</p>
      </header>

      <ul className={styles.gauges} data-tour="gauges" aria-label="Scorecard measures">
        {card.measures.map((m, i) => <Gauge key={m.id} m={m} i={i} />)}
      </ul>

      <section aria-label="Cost">
        <dl className={styles.tiles}>
          <Depth tilt={6}><div className={styles.tile}><Glyph name="spark" size={26} /><dd>{card.cost.modelCalls}</dd><dt>Model calls</dt></div></Depth>
          <Depth tilt={6} delay={80}><div className={styles.tile}><Glyph name="eye" size={26} /><dd>{card.cost.avgSignalsRead}</dd><dt>Signals read</dt></div></Depth>
          <Depth tilt={6} delay={160}><div className={styles.tile}><Glyph name="log" size={26} /><dd>{card.cost.avgReasonChars}</dd><dt>Characters</dt></div></Depth>
        </dl>
      </section>

      <section aria-label="Failure gallery">
        <h2 className={styles.h2}><Glyph name="alert" size={26} /> {card.misses.length} misses</h2>
        <ul className={styles.gallery}>
          {card.misses.map((m, i) => (
            <Depth as="li" key={m.scenario.id} className={styles.missItem} delay={(i % 3) * 90} tilt={6}>
              <Flip
                tone="stop"
                label={`${m.scenario.company}. Engine said ${nameFor(m.engineSaid)}, draft label ${nameFor(m.draftLabel)}.`}
                front={
                  <>
                    <strong className={styles.missName}>{m.scenario.company}</strong>
                    <span className={styles.versus}>
                      <span className={styles.side}>
                        <span className={styles.chip}><Glyph name={iconFor(m.engineSaid)} size={22} /></span>
                        <small>Engine</small>
                        <b>{nameFor(m.engineSaid)}</b>
                      </span>
                      <Glyph name="arrow" size={22} className={styles.vs} />
                      <span className={`${styles.side} ${styles.expected}`}>
                        <span className={styles.chip}><Glyph name={iconFor(m.draftLabel)} size={22} /></span>
                        <small>Label</small>
                        <b>{nameFor(m.draftLabel)}</b>
                      </span>
                    </span>
                  </>
                }
                back={
                  <ul className={styles.sigs}>
                    {m.scenario.signals
                      .filter((s) => !s.offLimits)
                      .slice(0, 5)
                      .map((s) => (
                        <li key={s.id}>
                          <Glyph name={signalMeta[s.id].icon} size={16} />
                          <b>{s.value}{signalMeta[s.id].suffix}</b>
                          <span>{signalMeta[s.id].label}</span>
                        </li>
                      ))}
                  </ul>
                }
              />
            </Depth>
          ))}
        </ul>
      </section>
    </main>
  );
}
