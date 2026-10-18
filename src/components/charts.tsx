import { normalPdf, sampleSizePerGroup } from "@/lib/stats";
import type { SimResult } from "@/lib/simulate";
import styles from "./charts.module.css";

const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const pp = (x: number) => `${(x * 100).toFixed(1)} pp`;

// Every chart has a plain-text twin, so the picture is never the only way to get the point.
function TextVersion({ children }: { children: React.ReactNode }) {
  return (
    <details className={styles.text}>
      <summary>Read this chart as text</summary>
      <div className={styles.textBody}>{children}</div>
    </details>
  );
}

// Two sampling distributions, one per group. Their overlap is what the sample size has to shrink.
export function BellChart({ baseline, delta, n }: { baseline: number; delta: number; n: number }) {
  const W = 560;
  const H = 190;
  const m1 = baseline;
  const m2 = baseline + delta;
  const sd1 = Math.sqrt((m1 * (1 - m1)) / n);
  const sd2 = Math.sqrt((m2 * (1 - m2)) / n);
  const lo = Math.min(m1, m2) - 4 * Math.max(sd1, sd2);
  const hi = Math.max(m1, m2) + 4 * Math.max(sd1, sd2);
  const x = (v: number) => ((v - lo) / (hi - lo)) * (W - 40) + 20;
  const peak = Math.max(normalPdf(m1, m1, sd1), normalPdf(m2, m2, sd2));
  const y = (d: number) => H - 28 - (d / peak) * (H - 60);
  const path = (mean: number, sd: number) => {
    const pts = Array.from({ length: 81 }, (_, i) => {
      const v = lo + ((hi - lo) * i) / 80;
      return `${i === 0 ? "M" : "L"}${x(v).toFixed(1)} ${y(normalPdf(v, mean, sd)).toFixed(1)}`;
    });
    return pts.join(" ");
  };
  const overlap = m1 + 1.96 * sd1 - (m2 - 1.96 * sd2);
  const area = (mean: number, sd: number) => `${path(mean, sd)} L${x(hi)} ${y(0)} L${x(lo)} ${y(0)} Z`;

  return (
    <figure className={styles.fig}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        className={styles.svg}
        aria-label={`Two bell curves, control around ${pct(m1)} and treated around ${pct(m2)}, with ${n} people per group. Less overlap means a clearer test.`}
      >
        <path d={area(m1, sd1)} className={styles.areaA} />
        <path d={area(m2, sd2)} className={styles.areaB} />
        <path d={path(m1, sd1)} className={styles.lineA} />
        <path d={path(m2, sd2)} className={styles.lineB} />
        <line x1={x(m1)} x2={x(m1)} y1={y(0)} y2={y(normalPdf(m1, m1, sd1))} className={styles.tick} />
        <line x1={x(m2)} x2={x(m2)} y1={y(0)} y2={y(normalPdf(m2, m2, sd2))} className={styles.tick} />
        <line x1={20} x2={W - 20} y1={y(0)} y2={y(0)} className={styles.axis} />
        <text x={x(m1)} y={H - 8} textAnchor="middle" className={styles.lab}>control {pct(m1)}</text>
        <text x={x(m2)} y={H - 8} textAnchor="middle" className={styles.lab}>treated {pct(m2)}</text>
      </svg>
      <figcaption className={styles.cap}>Less overlap means a clearer answer. {n.toLocaleString()} people per group.</figcaption>
      <TextVersion>
        <p>
          Control converts at {pct(m1)} and treated at {pct(m2)}, a lift of {pp(delta)}. With {n.toLocaleString()} people per
          group, each rate is uncertain by about {pp(1.96 * Math.max(sd1, sd2))} either way.
        </p>
        <p>
          {overlap > 0
            ? `The two 95% ranges overlap by ${pp(overlap)}, so one run could still mislead.`
            : "The two 95% ranges do not overlap, so one run should separate them."}
        </p>
      </TextVersion>
    </figure>
  );
}

// How the people needed grows as the lift you want to detect shrinks.
export function SampleCurve({ baseline, delta }: { baseline: number; delta: number }) {
  const W = 560;
  const H = 190;
  const lifts = Array.from({ length: 37 }, (_, i) => 0.01 + i * 0.0025).filter((d) => baseline + d < 0.95);
  const ns = lifts.map((d) => sampleSizePerGroup({ baseline, delta: d }));
  const maxN = Math.max(...ns);
  const x = (d: number) => 44 + ((d - 0.01) / (lifts[lifts.length - 1] - 0.01)) * (W - 64);
  const y = (n: number) => H - 30 - (Math.min(n, maxN) / maxN) * (H - 56);
  const d = lifts.map((l, i) => `${i === 0 ? "M" : "L"}${x(l).toFixed(1)} ${y(ns[i]).toFixed(1)}`).join(" ");
  const here = sampleSizePerGroup({ baseline, delta });

  return (
    <figure className={styles.fig}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        className={styles.svg}
        aria-label={`People needed per group falls as the lift to detect grows. At ${pct(delta)} lift you need ${here}.`}
      >
        <line x1={44} x2={44} y1={16} y2={H - 30} className={styles.axis} />
        <line x1={44} x2={W - 20} y1={H - 30} y2={H - 30} className={styles.axis} />
        <path d={d} pathLength={1} className={`${styles.lineA} ${styles.drawn}`} />
        <circle cx={x(delta)} cy={y(here)} r={6} className={styles.dot} />
        <text x={Math.min(x(delta) + 10, W - 120)} y={Math.max(y(here) - 10, 24)} className={styles.lab}>{here.toLocaleString()} per group</text>
        <text x={44} y={H - 8} className={styles.lab}>smaller lift</text>
        <text x={W - 20} y={H - 8} textAnchor="end" className={styles.lab}>larger lift</text>
        <text x={50} y={22} className={styles.lab}>people</text>
      </svg>
      <figcaption className={styles.cap}>Halve the lift you want to see and you need about four times the people.</figcaption>
      <TextVersion>
        <table className={styles.table}>
          <thead>
            <tr><th scope="col">Lift to detect</th><th scope="col">People per group</th></tr>
          </thead>
          <tbody>
            {[0.01, 0.02, 0.03, 0.04, 0.05, 0.08, 0.1]
              .filter((l) => baseline + l < 0.95)
              .map((l) => (
                <tr key={l}>
                  <td>{pp(l)}</td>
                  <td>{sampleSizePerGroup({ baseline, delta: l }).toLocaleString()}</td>
                </tr>
              ))}
            <tr className={styles.here}>
              <td>{pp(delta)} (your setting)</td>
              <td>{here.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </TextVersion>
    </figure>
  );
}

// Before and after versus a holdout. The shaded band is the part a before-and-after view wrongly credits to the feature.
export function SimChart({ result, launchDay }: { result: SimResult; launchDay: number }) {
  const W = 640;
  const H = 260;
  const s = result.series;
  const rates = s.flatMap((d) => [d.pooled, d.treated ?? d.pooled, d.holdout ?? d.pooled]);
  const lo = Math.min(...rates) - 0.01;
  const hi = Math.max(...rates) + 0.01;
  const x = (day: number) => 46 + (day / (s.length - 1)) * (W - 66);
  const y = (r: number) => H - 34 - ((r - lo) / (hi - lo)) * (H - 60);
  const smooth = (vals: (number | null)[], from: number) => {
    const out: [number, number][] = [];
    for (let i = from; i < vals.length; i++) {
      const w = vals.slice(Math.max(from, i - 6), i + 1).filter((v): v is number => v !== null);
      if (w.length) out.push([i, w.reduce((a, b) => a + b, 0) / w.length]);
    }
    return out;
  };
  const line = (pts: [number, number][]) => pts.map(([i, v], k) => `${k === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const all = smooth(s.map((d) => d.pooled), 0);
  const treated = smooth(s.map((d) => d.treated), launchDay);
  const holdout = smooth(s.map((d) => d.holdout), launchDay);
  const postAll = all.filter(([i]) => i >= launchDay);
  const blocks = Array.from({ length: Math.ceil(s.length / 7) }, (_, i) => {
    const days = s.slice(i * 7, i * 7 + 7);
    const avg = (vals: (number | null)[]) => {
      const v = vals.filter((x): x is number => x !== null);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    };
    return {
      start: days[0].day,
      end: days[days.length - 1].day,
      all: avg(days.map((d) => d.pooled)) ?? 0,
      treated: avg(days.map((d) => d.treated)),
      holdout: avg(days.map((d) => d.holdout)),
    };
  });
  const band = holdout.length
    ? `${line(postAll)} ${[...holdout].reverse().map(([i, v]) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ")} Z`
    : "";

  return (
    <figure className={styles.fig}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        className={styles.svg}
        aria-label={`Conversion over ${s.length} days with launch on day ${launchDay}. Before and after reports a lift of ${pct(result.naiveLift)}. The randomized holdout reports ${pct(result.randomized.diff)}. Invented data.`}
      >
        <line x1={46} x2={46} y1={14} y2={H - 34} className={styles.axis} />
        <line x1={46} x2={W - 20} y1={H - 34} y2={H - 34} className={styles.axis} />
        <line x1={x(launchDay)} x2={x(launchDay)} y1={14} y2={H - 34} className={styles.launch} />
        <text x={x(launchDay) + 6} y={26} className={styles.lab}>launch</text>
        {band && <path d={band} className={styles.gap} />}
        <path d={line(all)} className={styles.lineAll} />
        {treated.length > 0 && <path d={line(treated)} pathLength={1} className={`${styles.lineB} ${styles.drawn}`} />}
        {holdout.length > 0 && <path d={line(holdout)} pathLength={1} className={`${styles.lineA} ${styles.drawn}`} />}
        <text x={W - 24} y={26} textAnchor="end" className={styles.labStrong}>
          gap {(result.gap * 100).toFixed(1)} pp
        </text>
        <text x={W - 24} y={42} textAnchor="end" className={styles.lab}>
          before and after minus holdout
        </text>
        <text x={46} y={H - 10} className={styles.lab}>day 0</text>
        <text x={W - 20} y={H - 10} textAnchor="end" className={styles.lab}>day {s.length - 1}</text>
      </svg>
      <ul className={styles.legend}>
        <li><i className={styles.swAll} />Everyone (before and after)</li>
        <li><i className={styles.swB} />Treated</li>
        <li><i className={styles.swA} />Holdout</li>
      </ul>
      <TextVersion>
        <p>
          Launch is on day {launchDay}. Before and after reports {pp(result.naiveLift)}. The randomized holdout reports{" "}
          {pp(result.randomized.diff)}. The gap of {pp(result.gap)} is drift and launch bump, not the feature.
        </p>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">Days</th>
              <th scope="col">Everyone</th>
              <th scope="col">Treated</th>
              <th scope="col">Holdout</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((b) => (
              <tr key={b.start}>
                <td>{b.start} to {b.end}</td>
                <td>{pct(b.all)}</td>
                <td>{b.treated === null ? "none" : pct(b.treated)}</td>
                <td>{b.holdout === null ? "none" : pct(b.holdout)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TextVersion>
    </figure>
  );
}
