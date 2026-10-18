import { IconPaths } from "./icons";
import styles from "./Hero.module.css";

const stages = [
  { name: "Spot", line: "Find the next product", icon: "spot" as const, tint: "var(--sky)" },
  { name: "Spend", line: "Say yes with a reason", icon: "spend" as const, tint: "var(--lilac)" },
  { name: "Grow", line: "Prove it worked", icon: "grow" as const, tint: "var(--mint)" },
];

// A business card moves through three stages in 3D. Pure CSS, so it costs no script.
export function Hero() {
  return (
    <div className={styles.scene} role="img" aria-label="A business card moves through three stages: spot, spend, grow.">
      <div className={styles.parallax}>
        <div className={styles.stage}>
          {stages.map((s, i) => (
            <div key={s.name} className={styles.panel} style={{ "--i": i, "--tint": s.tint } as React.CSSProperties}>
              <svg viewBox="0 0 24 24" width="26" height="26" className={styles.icon} aria-hidden="true">
                <IconPaths name={s.icon} />
              </svg>
              <p className={styles.name}>{s.name}</p>
              <p className={styles.line}>{s.line}</p>
              <span className={styles.step} aria-hidden="true">{i + 1}</span>
            </div>
          ))}
          <div className={styles.rail} aria-hidden="true" />
          <div className={styles.card} aria-hidden="true">
            <span className={styles.chip} />
            <span className={styles.lines}>
              <i />
              <i />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
