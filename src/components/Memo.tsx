"use client";

import { experiments, memo, plan } from "@/data/memo";
import { sampleSizePerGroup } from "@/lib/stats";
import { Flip } from "./Flip";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import styles from "./Memo.module.css";

const planIcon: IconName[][] = [
  ["users", "db", "target"],
  ["flask", "scale", "eye"],
  ["flag", "log", "users"],
];

function Pips({ value, label }: { value: number; label: string }) {
  return (
    <span className={styles.pips} role="img" aria-label={`${label} ${value} of 5`}>
      <small>{label}</small>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= value ? styles.on : undefined} />
      ))}
    </span>
  );
}

export function Memo() {
  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <div>
          <p className={styles.badge}>Decision memo · built from public information, invented data, not affiliated with Ramp</p>
          <h1 className="sr">{memo.title}</h1>
        </div>
        <button className={`${styles.print} noprint`} onClick={() => window.print()}>
          <Glyph name="log" size={18} /> Print
        </button>
      </header>

      <div className={styles.group} data-tour="memo-rec">
      <Depth as="section" className={styles.rec} aria-labelledby="rec-h" eager tilt={2}>
        <span className={styles.bigIcon} aria-hidden="true"><Glyph name="spark" size={20} /></span>
        <div>
          <h2 id="rec-h" className={styles.h2}>Recommendation</h2>
          <p className={styles.lead}>{memo.recommendation}</p>
        </div>
      </Depth>

      <section aria-labelledby="why-h">
        <h2 id="why-h" className={styles.h2}>Why</h2>
        <div className={styles.three}>
          {memo.why.map((w, i) => (
            <Depth key={w.text} delay={i * 90} tilt={6}>
              <div className={styles.card}>
                <Glyph name={w.icon as IconName} size={22} className={styles.accent} />
                <p>{w.text}</p>
              </div>
            </Depth>
          ))}
        </div>
      </section>

      <section aria-labelledby="alt-h">
        <h2 id="alt-h" className={styles.h2}>Rejected</h2>
        <div className={styles.three}>
          {memo.alternatives.map((a, i) => (
            <Depth key={a.name} delay={i * 90} tilt={6}>
              <div className={`${styles.card} ${styles.rejected}`}>
                <Glyph name="cross" size={22} className={styles.stopIcon} />
                <strong>{a.name}</strong>
                <p>{a.rejected}</p>
              </div>
            </Depth>
          ))}
        </div>
      </section>
      </div>

      <div className={styles.group} data-tour="memo-risks">
      <section aria-labelledby="risk-h">
        <h2 id="risk-h" className={styles.h2}>Risks</h2>
        <ul className={styles.risks}>
          {memo.risks.map((r, i) => (
            <Depth as="li" key={r.risk} delay={i * 90} tilt={3}>
              <span className={styles.riskIn}><Glyph name="alert" size={22} className={styles.warnIcon} />{r.risk}</span>
              <Glyph name="arrow" size={20} className={styles.arrow} />
              <span className={styles.riskOut}><Glyph name="shield" size={22} className={styles.goodIcon} />{r.answer}</span>
            </Depth>
          ))}
        </ul>
      </section>

      <section aria-labelledby="stop-h">
        <h2 id="stop-h" className={styles.h2}>What would make me stop</h2>
        <div className={styles.four}>
          {memo.stop.map((s, i) => (
            <Depth key={s} delay={i * 80} tilt={6}>
              <div className={`${styles.card} ${styles.stopCard}`}>
                <Glyph name="stop" size={24} className={styles.stopIcon} />
                <p>{s}</p>
              </div>
            </Depth>
          ))}
        </div>
      </section>
      </div>

      <div className={styles.group} data-tour="memo-experiments">
      <Depth as="section" className={styles.ask} aria-labelledby="ask-h" tilt={2}>
        <span className={styles.bigIcon} aria-hidden="true"><Glyph name="users" size={20} /></span>
        <div>
          <h2 id="ask-h" className={styles.h2}>The ask</h2>
          <p className={styles.lead}>{memo.ask}</p>
        </div>
      </Depth>

      <section aria-labelledby="exp-h">
        <h2 id="exp-h" className={styles.h2}>Two experiments, ready to run</h2>
        <div className={styles.two}>
          {experiments.map((e, i) => {
            const n = sampleSizePerGroup({ baseline: e.baselinePct / 100, delta: e.liftPp / 100 });
            return (
              <Depth key={e.id} delay={i * 110} tilt={4}>
                <article className={styles.exp}>
                  <div className={styles.expTop}>
                    <span className={styles.bigIcon} aria-hidden="true"><Glyph name="flask" size={18} /></span>
                    <div>
                      <h3 className={styles.expName}>{e.name}</h3>
                      <span className={styles.hyp}>{e.hypothesis}</span>
                    </div>
                  </div>
                  <p className={styles.n}><b>{n.toLocaleString()}</b> per group</p>
                  <p className={styles.metric}><Glyph name="target" size={16} /> {e.metric}</p>
                  <p className={styles.chips}>
                    {e.guardrails.map((g) => <span key={g}><Glyph name="shield" size={13} /> {g}</span>)}
                  </p>
                  <div className={styles.score}>
                    <Pips value={e.impact} label="Impact" />
                    <Pips value={e.confidence} label="Confidence" />
                    <Pips value={e.ease} label="Ease" />
                  </div>
                  <Flip
                    className={styles.ruleTile}
                    label={`Decision rule: ${e.rule}`}
                    front={<><Glyph name="scale" size={24} /><strong>Decision rule</strong></>}
                    back={<span>{e.rule}</span>}
                  />
                </article>
              </Depth>
            );
          })}
        </div>
      </section>
      </div>

      <section aria-labelledby="plan-h" data-tour="memo-plan">
        <h2 id="plan-h" className={styles.h2}>The first 90 days</h2>
        <div className={styles.timeline}>
          {plan.map((p, i) => (
            <Depth key={p.days} delay={i * 120} tilt={5}>
              <div className={styles.phase}>
                <p className={styles.days}>{p.days}<small> days</small></p>
                <h3 className={styles.theme}>{p.theme}</h3>
                <ul>
                  {p.items.map((it, k) => (
                    <li key={it.text} title={`Posting: ${it.posting}`}>
                      <Glyph name={planIcon[i][k]} size={20} />
                      <span>{it.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Depth>
          ))}
        </div>
      </section>

      <section aria-labelledby="q-h" data-tour="memo-questions">
        <h2 id="q-h" className={styles.h2}>Three questions for your team</h2>
        <ol className={styles.bubbles}>
          {memo.questions.map((q, i) => (
            <Depth as="li" key={q} delay={i * 90} tilt={6}>
              <span className={styles.qnum}>{i + 1}</span>
              <p>{q}</p>
            </Depth>
          ))}
        </ol>
      </section>
    </main>
  );
}
