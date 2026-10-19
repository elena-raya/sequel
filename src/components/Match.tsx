"use client";

import { groupLabel, rows, statusLabel, type Group, type Status } from "@/data/posting";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import styles from "./Match.module.css";

type TabId = "workspace" | "scorecard" | "experiment" | "sql" | "growth" | "built" | "memo";

const statusIcon: Record<Status, IconName> = { shown: "check", partly: "clock", resume: "person" };
const groups: Group[] = ["do", "need"];

export function Match({ onOpen }: { onOpen: (tab: TabId) => void }) {
  const count = (s: Status) => rows.filter((r) => r.status === s).length;

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>Ramp, Product Manager | Growth · every line of the posting</p>
        <h1 className="sr">Posting match</h1>
        <ul className={styles.summary} aria-label="Summary">
          {(["shown", "partly", "resume"] as Status[]).map((s) => (
            <li key={s} className={styles[s]}>
              <Glyph name={statusIcon[s]} size={14} /> <b>{count(s)}</b> {statusLabel[s].toLowerCase()}
            </li>
          ))}
        </ul>
      </header>

      <div className={styles.cols} data-tour="match-list">
        {groups.map((g) => (
          <section key={g} aria-labelledby={`g-${g}`}>
            <h2 id={`g-${g}`} className={styles.h2}>{groupLabel[g]}</h2>
            <ul className={styles.list}>
              {rows
                .filter((r) => r.group === g)
                .map((r, i) => (
                  <Depth as="li" key={r.line} delay={i * 40} tilt={0} className={`${styles.row} ${styles[r.status]}`}>
                    <span className={styles.icon} aria-hidden="true"><Glyph name={statusIcon[r.status]} size={16} /></span>
                    <div className={styles.text}>
                      <strong>{r.line}</strong>
                      <span>{r.where}</span>
                    </div>
                    <span className={styles.chip}>{statusLabel[r.status]}</span>
                    {r.tab ? (
                      <button className={styles.open} onClick={() => onOpen(r.tab as TabId)} aria-label={`Open: ${r.where}`}>
                        <Glyph name="arrow" size={16} />
                      </button>
                    ) : (
                      <span className={styles.openSpace} aria-hidden="true" />
                    )}
                  </Depth>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
