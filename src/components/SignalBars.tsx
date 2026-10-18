"use client";

import type { Signal, SignalId } from "@/lib/types";
import { Glyph, type IconName } from "./icons";
import styles from "./SignalBars.module.css";

export const signalMeta: Record<SignalId, { label: string; icon: IconName; max: number; suffix: string }> = {
  handPaidBills: { label: "Paid by hand", icon: "billpay", max: 80, suffix: "" },
  vendorCount: { label: "Vendors", icon: "users", max: 150, suffix: "" },
  cardSpendShare: { label: "On cards", icon: "cards", max: 100, suffix: "%" },
  closeDaysLate: { label: "Days late", icon: "clock", max: 12, suffix: "" },
  tripsBooked: { label: "Trips", icon: "travel", max: 25, suffix: "" },
  idleCashShare: { label: "Idle cash", icon: "coin", max: 50, suffix: "%" },
  poRequests: { label: "Requests", icon: "procurement", max: 30, suffix: "" },
  clientCount: { label: "Clients", icon: "users", max: 1, suffix: "" },
};

type Props = {
  signals: Signal[];
  values: Record<string, number>;
  cited: Set<SignalId>;
  onChange: (id: SignalId, value: number) => void;
};

// Each signal is a bar you can drag. The one the recommendation cites lights up.
export function SignalBars({ signals, values, cited, onChange }: Props) {
  return (
    <ul className={styles.list}>
      {signals.map((s) => {
        const m = signalMeta[s.id];
        if (s.offLimits) {
          return (
            <li key={s.id} className={`${styles.row} ${styles.locked}`}>
              <Glyph name="lock" size={20} className={styles.icon} />
              <span className={styles.lockText}>{m.label} are off limits and never read</span>
            </li>
          );
        }
        const value = values[s.id];
        const hot = cited.has(s.id);
        return (
          <li key={s.id} className={`${styles.row} ${hot ? styles.hot : ""}`}>
            <Glyph name={m.icon} size={20} className={styles.icon} />
            <div className={styles.stack}>
              <span className={styles.label}>{m.label}</span>
              <div className={styles.bar}>
                <span className={styles.fill} style={{ transform: `scaleX(${Math.min(1, value / m.max)})` }} />
                <input
                  type="range"
                  className={styles.input}
                  min={0}
                  max={m.max}
                  step={1}
                  value={value}
                  aria-label={`${m.label}, ${value}${m.suffix}`}
                  onChange={(e) => onChange(s.id, Number(e.target.value))}
                />
              </div>
            </div>
            <span className={styles.value} aria-hidden="true">
              {value}
              {m.suffix}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
