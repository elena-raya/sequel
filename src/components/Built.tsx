"use client";

import { useMemo, useState } from "react";
import { scenarios } from "@/data/scenarios";
import { queries } from "@/data/warehouse";
import { computeScorecard } from "@/lib/scorecard";
import script from "@/tour/script.json";
import { Flip } from "./Flip";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import styles from "./Built.module.css";

const steps: { icon: IconName; title: string; line: string }[] = [
  { icon: "log", title: "Plan", line: "Planned with Claude. I made the calls." },
  { icon: "code", title: "Build", line: "Claude Code wrote the app and tests." },
  { icon: "flask", title: "Check", line: "Tests, a fact check and a scorecard." },
  { icon: "person", title: "Steer", line: "I review and decide what stays." },
];

export function Built() {
  const card = useMemo(() => computeScorecard(scenarios), []);
  const misses = card.misses.length;
  const [copied, setCopied] = useState(false);

  const problem =
    "A finance team has to trust each new product with company money. Sequel recommends one, shows why, and plans the test that proves it worked.";

  const answer =
    "I wanted to show how I would decide which product a finance team sees next, how I would check the AI behind it, and how I would prove it worked. " +
    "I built it with Claude Code. I started from a plan drafted with Claude and made the calls on scope, wording and look. Claude wrote the code, the tests and the tour. " +
    `It runs on invented data, ${misses} of my ${scenarios.length} test cases miss and are shown on the page, and the real pilot and independent labeling are still ahead.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}\n\n${answer}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className={styles.page}>
      <header>
        <p className={styles.badge}>Something I built outside of work</p>
        <h1 className={styles.title}>How it was built</h1>
      </header>

      <Depth as="section" className={styles.problem} aria-labelledby="problem-h" eager tilt={0}>
        <span className={styles.bigIcon} aria-hidden="true"><Glyph name="target" size={26} /></span>
        <div>
          <h2 id="problem-h" className={styles.h2}>The problem</h2>
          <p className={styles.lead}>{problem}</p>
        </div>
      </Depth>

      <section aria-labelledby="flow-h" data-tour="built-story">
        <h2 id="flow-h" className={styles.h2}>How AI built it</h2>
        <ol className={styles.flow}>
          {steps.map((s, i) => (
            <Depth as="li" key={s.title} delay={i * 100} tilt={0}>
              <span className={styles.stepNum} aria-hidden="true">{i + 1}</span>
              <span className={styles.tile}><Glyph name={s.icon} size={26} /></span>
              <strong>{s.title}</strong>
              <span className={styles.stepLine}>{s.line}</span>
            </Depth>
          ))}
        </ol>
      </section>

      <section aria-labelledby="inside-h">
        <h2 id="inside-h" className={styles.h2}>The AI inside the app</h2>
        <div className={styles.three}>
          <Flip
            tone="pass"
            label="Rules, no model: every recommendation comes from fixed rules, so any answer can be traced."
            front={<><Glyph name="scale" size={26} /><strong>Rules, no model</strong></>}
            back={<span>Recommendations come from fixed rules, so any answer can be traced.</span>}
          />
          <Flip
            tone="caution"
            label="Optional wording: a model can reword a reason, and a fact check rejects any added number or claim. Off on this site."
            front={<><Glyph name="spark" size={26} /><strong>Optional wording</strong></>}
            back={<span>A model can reword a reason. A fact check rejects any added number or claim. Off on this site.</span>}
          />
          <Flip
            label="Tour voice: Kokoro, run on my own machine."
            front={<><Glyph name="eye" size={26} /><strong>Tour voice</strong></>}
            back={<span>Kokoro, run on my own machine.</span>}
          />
        </div>
      </section>

      <section aria-labelledby="checks-h">
        <h2 id="checks-h" className={styles.h2}>What checks it</h2>
        <dl className={styles.stats}>
          <Depth tilt={0}><div><Glyph name="users" size={22} /><dd>{scenarios.length}</dd><dt>invented test cases</dt></div></Depth>
          <Depth tilt={0} delay={80}><div><Glyph name="alert" size={22} /><dd>{misses}</dd><dt>misses, all shown</dt></div></Depth>
          <Depth tilt={0} delay={160}><div><Glyph name="db" size={22} /><dd>{queries.length}</dd><dt>SQL queries, each cross-checked</dt></div></Depth>
          <Depth tilt={0} delay={240}><div><Glyph name="shield" size={22} /><dd>0</dd><dt>real customer data</dt></div></Depth>
        </dl>
      </section>

      <section aria-labelledby="not-h">
        <h2 id="not-h" className={styles.h2}>Not done yet</h2>
        <ul className={styles.limits}>
          {[
            "Labels are drafts. Two independent people still check 20 of them.",
            "No real pilot or customer conversations yet.",
            "Nothing here has run at Ramp's scale.",
            "AI wording is off on this site.",
          ].map((t, i) => (
            <Depth as="li" key={t} delay={i * 80} tilt={0}>
              <Glyph name="clock" size={18} />
              <span>{t}</span>
            </Depth>
          ))}
        </ul>
      </section>

      <Depth as="section" className={styles.answer} aria-labelledby="ans-h" tilt={0}>
        <div className={styles.answerTop}>
          <h2 id="ans-h" className={styles.h2}>The short answer</h2>
          <button className={styles.copy} onClick={copy}>
            <Glyph name={copied ? "check" : "log"} size={16} /> {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <details>
          <summary>Read it</summary>
          <p>{answer}</p>
        </details>
        <p role="status" className={styles.sr}>{copied ? "Copied to the clipboard" : ""}</p>
      </Depth>
    </main>
  );
}

// The tour counts its own parts, so a test can say how many there are.
export const tourParts = script.length;
