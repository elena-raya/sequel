"use client";

import { useMemo, useState } from "react";
import { expectedRows, warehouse } from "@/data/warehouse";
import { defaultSim, simulate } from "@/lib/simulate";
import { runDays, sampleSizePerGroup } from "@/lib/stats";
import { BellChart, SampleCurve, SimChart } from "./charts";
import { Flip } from "./Flip";
import { Glyph } from "./icons";
import { Depth } from "./motion";
import styles from "./Designer.module.css";

type Props = { onNavigate: (tab: "sql") => void };

// The baseline starts from the holdout's second-product rate in SQL query 5, so the number has a source.
// Computed when the tab first opens, not when the page loads.
function dataBaseline(): number {
  const holdoutRow = expectedRows(warehouse).q5.find((r) => r[0] === "holdout");
  return holdoutRow ? Number(holdoutRow[3]) : 10;
}

function Slider(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className={styles.slider}>
      <label htmlFor={props.id}>{props.label}</label>
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(e) => props.onChange(Number(e.target.value))}
      />
      <output htmlFor={props.id}>{props.value}{props.unit}</output>
    </div>
  );
}

function light(days: number): { tone: "pass" | "caution" | "stop"; text: string } {
  if (days <= 28) return { tone: "pass", text: "Decision ready" };
  if (days <= 56) return { tone: "caution", text: "Slow, but possible" };
  return { tone: "stop", text: "Too slow to be useful" };
}

export function Designer({ onNavigate }: Props) {
  const [baselinePct, setBaselinePct] = useState(() => Math.min(30, Math.max(2, Math.round(dataBaseline()))));
  const [liftPp, setLiftPp] = useState(3);
  const [perDay, setPerDay] = useState(200);

  const baseline = baselinePct / 100;
  const delta = liftPp / 100;
  const n = sampleSizePerGroup({ baseline, delta });
  const days = runDays(n, perDay);
  const tl = light(days);
  const barPct = Math.min(100, Math.round((days / 84) * 100));

  const [lift, setLift] = useState(defaultSim.trueLift * 100);
  const [trendWeek, setTrendWeek] = useState(defaultSim.trendPerDay * 7 * 100);
  const [novelty, setNovelty] = useState(defaultSim.novelty * 100);
  const [holdout, setHoldout] = useState(defaultSim.holdoutShare * 100);
  const [seed, setSeed] = useState(defaultSim.seed);

  const sim = useMemo(
    () =>
      simulate({
        ...defaultSim,
        seed,
        trueLift: lift / 100,
        trendPerDay: trendWeek / 100 / 7,
        novelty: novelty / 100,
        holdoutShare: holdout / 100,
      }),
    [seed, lift, trendWeek, novelty, holdout],
  );
  const pp = (v: number) => `${v >= 0 ? "+" : ""}${(v * 100).toFixed(1)} pp`;
  const interval = `${pp(sim.randomized.low)} to ${pp(sim.randomized.high)}`;
  const maxWeek = Math.max(0.0001, ...sim.weekly.map((w) => Math.abs(w.diff)));

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>Every number on this tab is invented</p>
        <h1 className={styles.title}>Prove it worked</h1>
      </header>

      <Depth as="section" className={styles.panel} aria-labelledby="designer-h" tilt={1.5}>
        <h2 id="designer-h" className={styles.h2}><Glyph name="flask" size={26} /> Design the test</h2>
        <div className={styles.cols} data-tour="designer">
          <div className={styles.inputs}>
            <Slider id="baseline" label="Baseline rate" value={baselinePct} min={2} max={30} step={1} unit="%" onChange={setBaselinePct} />
            <button className={styles.link} onClick={() => onNavigate("sql")}>
              <Glyph name="db" size={16} /> From SQL query 5
            </button>
            <Slider id="lift" label="Smallest lift worth detecting" value={liftPp} min={1} max={10} step={0.5} unit=" pp" onChange={setLiftPp} />
            <Slider id="perday" label="Eligible customers a day" value={perDay} min={20} max={1000} step={10} unit=" a day" onChange={setPerDay} />
            <p className={styles.chips}>
              <span>5% significance</span>
              <span>80% power</span>
            </p>
          </div>

          <div className={styles.results} aria-live="polite">
            <dl className={styles.tiles}>
              <div><Glyph name="users" size={22} /><dd>{n.toLocaleString()}</dd><dt>Per group</dt></div>
              <div><Glyph name="users" size={22} /><dd>{(2 * n).toLocaleString()}</dd><dt>Total</dt></div>
              <div><Glyph name="clock" size={22} /><dd>{Number.isFinite(days) ? days : "never"}<small> days</small></dd><dt>Run length</dt></div>
            </dl>
            <div className={styles.meter} role="img" aria-label={`${tl.text}: ${days} days of the 84 shown`} title="Green is 28 days or less. My choice.">
              <div className={`${styles.fill} ${styles[tl.tone]}`} style={{ width: `${barPct}%` }} />
            </div>
            <p className={`${styles.light} ${styles[`t-${tl.tone}`]}`}>
              <i aria-hidden="true" /> {tl.text}
            </p>
          </div>
        </div>

        <div className={styles.charts}>
          <BellChart baseline={baseline} delta={delta} n={n} />
          <SampleCurve baseline={baseline} delta={delta} />
        </div>

        <div className={styles.plan}>
          <Flip label="Primary metric: second-product activation within 28 days of the first." front={<><Glyph name="target" size={32} /><strong>Metric</strong></>} back={<span>Second product within 28 days of the first</span>} />
          <Flip tone="caution" label="Guardrails: dismissal rate, support contacts, time to first value." front={<><Glyph name="shield" size={32} /><strong>Guardrails</strong></>} back={<span>Dismissals · support contacts · time to first value</span>} />
          <Flip tone="stop" label={`Decision rule, written before the test: ship if the interval sits above zero and no guardrail worsens. Stop if its upper end is below ${liftPp / 2} pp.`} front={<><Glyph name="scale" size={32} /><strong>Rule</strong></>} back={<span>Ship if above zero. Stop if the top end is below {liftPp / 2} pp.</span>} />
        </div>
      </Depth>

      <Depth as="section" className={styles.panel} aria-labelledby="sim-h" tilt={1.5}>
        <h2 id="sim-h" className={styles.h2}><Glyph name="chart" size={26} /> Trend versus impact</h2>
        <div className={styles.cols} data-tour="simulator">
          <div className={styles.inputs}>
            <Slider id="s-lift" label="Real lasting lift" value={lift} min={0} max={4} step={0.5} unit=" pp" onChange={setLift} />
            <Slider id="s-trend" label="Underlying drift per week" value={Number(trendWeek.toFixed(1))} min={0} max={1.5} step={0.1} unit=" pp" onChange={setTrendWeek} />
            <Slider id="s-nov" label="Launch bump that fades" value={novelty} min={0} max={8} step={0.5} unit=" pp" onChange={setNovelty} />
            <Slider id="s-hold" label="Holdout share" value={holdout} min={10} max={50} step={5} unit="%" onChange={setHoldout} />
            <button className={styles.roll} onClick={() => setSeed((s) => s + 1)}>
              <Glyph name="reset" size={18} /> Roll new invented data
            </button>
          </div>
          <div className={styles.results}>
            <SimChart result={sim} launchDay={defaultSim.launchDay} />
          </div>
        </div>

        <dl className={styles.compare} aria-live="polite">
          <div className={styles.cmpBad}>
            <Glyph name="alert" size={26} />
            <dt>Before and after</dt>
            <dd>{pp(sim.naiveLift)}</dd>
          </div>
          <div className={styles.cmpGood}>
            <Glyph name="shield" size={26} />
            <dt>Holdout</dt>
            <dd>{pp(sim.randomized.diff)}</dd>
            <dd className={styles.ci}>{interval}</dd>
          </div>
          <div>
            <Glyph name="flag" size={26} />
            <dt>Truth</dt>
            <dd>{pp(sim.trueLift)}</dd>
          </div>
        </dl>

        <h3 className={styles.h3}><Glyph name="bolt" size={16} /> Launch bump, week by week</h3>
        <ul className={styles.weeks}>
          {sim.weekly.map((w) => (
            <li key={w.week}>
              <span>Week {w.week}</span>
              <div className={styles.bar}><i style={{ width: `${(Math.abs(w.diff) / maxWeek) * 100}%` }} /></div>
              <span>{pp(w.diff)}</span>
            </li>
          ))}
        </ul>
      </Depth>
    </main>
  );
}
