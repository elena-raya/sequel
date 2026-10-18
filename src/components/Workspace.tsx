"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { company, dana, products } from "@/data/company";
import { recommend } from "@/lib/engine";
import type { NotNowReason, ProductId, Signal, SignalId } from "@/lib/types";
import { Flip } from "./Flip";
import { Hero } from "./Hero";
import { Glyph, type IconName } from "./icons";
import { Depth } from "./motion";
import { ProductMap } from "./ProductMap";
import { SignalBars } from "./SignalBars";
import styles from "./Workspace.module.css";

const reasons: { id: NotNowReason; label: string; icon: IconName }[] = [
  { id: "wrongTime", label: "Wrong time", icon: "clock" },
  { id: "needApproval", label: "Need approval", icon: "person" },
  { id: "cantAuditYet", label: "Can't audit yet", icon: "eye" },
  { id: "alreadyCovered", label: "Already covered", icon: "check" },
];

const week: { day: string; word: string; icon: IconName }[] = [
  { day: "Day 1", word: "Connect", icon: "db" },
  { day: "Day 3", word: "Review", icon: "eye" },
  { day: "Day 5", word: "Approve", icon: "shield" },
];

const startValues = Object.fromEntries(dana.map((s) => [s.id, s.value])) as Record<string, number>;

export function Workspace() {
  const [values, setValues] = useState<Record<string, number>>(startValues);
  const [adopted, setAdopted] = useState<ProductId[]>(["cards"]);
  const [dismissed, setDismissed] = useState<{ product: ProductId; reason: NotNowReason }[]>([]);
  const [asking, setAsking] = useState(false);
  const [trying, setTrying] = useState(false);
  const [why, setWhy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [aiOn, setAiOn] = useState(false);
  const [wording, setWording] = useState<{ key: string; mode: string; text?: string; rejected?: string[] } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstChipRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);

  // The signals are the ones the visitor has dragged to, so the recommendation answers them live.
  const signals: Signal[] = useMemo(() => dana.map((s) => ({ ...s, value: values[s.id] ?? s.value })), [values]);
  const rec = useMemo(() => recommend({ signals, adopted, dismissed }), [signals, adopted, dismissed]);
  const reqKey = JSON.stringify({ values, adopted, dismissed });
  const edited = JSON.stringify(values) !== JSON.stringify(startValues);

  // Move focus to where the change happened, so keyboard and screen reader users are not left behind.
  useEffect(() => {
    if (focusTick > 0) headingRef.current?.focus();
  }, [focusTick]);
  useEffect(() => {
    if (asking) firstChipRef.current?.focus();
  }, [asking]);
  useEffect(() => {
    if (trying) doneRef.current?.focus();
  }, [trying]);

  // The key lives on the server. The browser only learns whether wording is available.
  useEffect(() => {
    fetch("/api/reword")
      .then((r) => r.json())
      .then((d) => setAiAvailable(Boolean(d.available)))
      .catch(() => {});
  }, []);

  // The server rewords from its own data, so reword only applies while the signals are the untouched ones.
  useEffect(() => {
    if (!aiOn || rec.product === "none" || edited) return;
    let live = true;
    fetch("/api/reword", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ adopted, dismissed }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (live) setWording({ key: reqKey, ...d });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [aiOn, reqKey, adopted, dismissed, rec.product, edited]);

  const product = products.find((p) => p.id === rec.product);
  const cited = new Set<SignalId>(rec.citedSignals);
  const needsApprovalFlag = dismissed.some((d) => d.product === rec.product && d.reason === "needApproval");
  const shown = aiOn && !edited && wording?.key === reqKey ? wording : null;
  const pending = aiOn && !edited && !shown;
  const reasonText = shown?.mode === "ai" && shown.text ? shown.text : rec.reason;

  function dismiss(reason: NotNowReason) {
    if (!product) return;
    setDismissed((d) => [...d, { product: product.id, reason }]);
    setAsking(false);
    setTrying(false);
    setFocusTick((n) => n + 1);
    setNote(`Noted: ${reasons.find((r) => r.id === reason)?.label.toLowerCase()}. The suggestion moved on.`);
  }

  function adopt() {
    if (!product) return;
    setAdopted((a) => [...a, product.id]);
    setTrying(false);
    setFocusTick((n) => n + 1);
    setNote(`${product.name} is on.`);
  }

  function toggle(id: ProductId) {
    setAdopted((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
    setTrying(false);
    setAsking(false);
    setNote(null);
  }

  function reset() {
    setValues(startValues);
    setAdopted(["cards"]);
    setDismissed([]);
    setAsking(false);
    setTrying(false);
    setWhy(false);
    setNote(null);
  }

  return (
    <main className={styles.page}>
      <header className={styles.header} data-tour="header">
        <div className={styles.headText}>
          <p className={styles.badge}>Prototype · built from public information, invented data, not affiliated with Ramp</p>
          <h1 className={styles.title}>Sequel</h1>
          <p className={styles.tagline}>The next step, with its reason.</p>
        </div>
        <Hero />
      </header>

      <section className={styles.grid} aria-label="Workspace">
        <div className={styles.world}>
          <div className={styles.who} data-tour="who">
            <span className={styles.avatar} aria-hidden="true">D</span>
            <div className={styles.whoText}>
              <p className={styles.whoName}>{company.name}</p>
              <p className={styles.whoSub}>{company.adminRole}: {company.admin} · {company.employees} people</p>
            </div>
            <button className={styles.iconBtn} onClick={reset} aria-label="Reset the demo" title="Reset">
              <Glyph name="reset" size={20} />
            </button>
          </div>

          <Depth eager delay={60} tilt={0} data-tour="map">
            <ProductMap products={products} adopted={adopted} recommended={rec.product} companyName={company.name} onToggle={toggle} />
          </Depth>
          <p className={styles.hint}>
            <Glyph name="hand" size={18} /> Tap a product. Drag a bar.
          </p>

          <div className={styles.signals} data-tour="reason">
            <SignalBars
              signals={signals}
              values={values}
              cited={cited}
              onChange={(id, v) => setValues((s) => ({ ...s, [id]: v }))}
            />
          </div>
        </div>

        <Depth as="article" className={styles.card} eager delay={120} tilt={3}>
          {product ? (
            <>
              <div className={styles.top}>
                <span className={styles.tile} aria-hidden="true">
                  <Glyph name={product.id} size={28} strokeWidth={1.7} />
                </span>
                <div className={styles.topText}>
                  <p className={styles.eyebrow}>Next for {company.admin}</p>
                  <h2 className={styles.product} ref={headingRef} tabIndex={-1}>{product.name}</h2>
                </div>
                <div className={styles.ring} role="img" aria-label={`Match ${rec.matchScore} out of 100`}>
                  <svg viewBox="0 0 44 44" width="60" height="60">
                    <circle cx="22" cy="22" r="18" className={styles.ringBg} />
                    <circle cx="22" cy="22" r="18" className={styles.ringFg} pathLength={100} strokeDasharray={`${rec.matchScore} 100`} />
                  </svg>
                  <span>{rec.matchScore}</span>
                </div>
              </div>

              <p className={styles.reason}>{reasonText}</p>

              <p className={styles.tagRow}>
                <span className={styles.tag}>illustrative data</span>
                {aiOn && !edited && (
                  <span className={styles.tag}>
                    {pending ? "Rewording" : shown?.mode === "ai" ? "Reworded by AI, fact-checked" : shown?.rejected ? "AI wording rejected, plain kept" : "Plain wording"}
                  </span>
                )}
                {needsApprovalFlag && (
                  <span className={styles.flag}>
                    <Glyph name="person" size={14} /> Needs approval: {product.approver}
                  </span>
                )}
              </p>

              <div className={styles.tiles} data-tour="controls" role="region" aria-label={`What ${product.name} will and will not do`}>
                <Flip tone="pass" label={`Will: ${product.does}`} front={<><Glyph name="check" size={24} className={styles.pass} /><strong>Will</strong></>} back={<span>{product.does}</span>} />
                <Flip tone="stop" label={`Never: ${product.neverDoes}`} front={<><Glyph name="cross" size={24} className={styles.stop} /><strong>Never</strong></>} back={<span>{product.neverDoes}</span>} />
                <Flip label={`Reads: ${product.reads.join(", ")}`} front={<><Glyph name="db" size={24} /><strong>Reads</strong></>} back={<span>{product.reads.join(", ")}</span>} />
                <Flip label={`Approves: ${product.approver} signs off`} front={<><Glyph name="person" size={24} /><strong>Approves</strong></>} back={<span>{product.approver} signs off</span>} />
                <Flip label="Records: every action goes in an audit trail" front={<><Glyph name="log" size={24} /><strong>Records</strong></>} back={<span>Every action goes in an audit trail</span>} />
              </div>

              {trying && (
                <div className={styles.week}>
                  <ol className={styles.steps}>
                    {week.map((w) => (
                      <li key={w.day}>
                        <span className={styles.stepIcon}><Glyph name={w.icon} size={22} /></span>
                        <strong>{w.day}</strong>
                        <span>{w.word}</span>
                      </li>
                    ))}
                  </ol>
                  <button className={styles.primary} ref={doneRef} onClick={adopt} aria-label="Done, show the next one">
                    Done <Glyph name="arrow" size={18} />
                  </button>
                </div>
              )}

              {asking && (
                <div className={styles.chips} role="group" aria-label="Why not now">
                  {reasons.map((r, i) => (
                    <button key={r.id} ref={i === 0 ? firstChipRef : undefined} className={styles.chip} onClick={() => dismiss(r.id)}>
                      <Glyph name={r.icon} size={26} />
                      <span>{r.label}</span>
                    </button>
                  ))}
                </div>
              )}

              {!trying && !asking && (
                <div className={styles.actions} data-tour="actions">
                  <button className={styles.primary} onClick={() => setTrying(true)}>
                    <Glyph name="play" size={16} /> Try it
                  </button>
                  <button className={styles.ghost} onClick={() => setAsking(true)}>
                    <Glyph name="clock" size={16} /> Not now
                  </button>
                  {aiAvailable && (
                    <button className={styles.iconBtn} aria-pressed={aiOn} onClick={() => setAiOn((v) => !v)} aria-label="Reword with AI" title="Reword with AI">
                      <Glyph name="spark" size={20} />
                    </button>
                  )}
                  <button className={styles.iconBtn} aria-expanded={why} onClick={() => setWhy((w) => !w)} aria-label="Why am I seeing this" title="Why am I seeing this">
                    <Glyph name="info" size={20} />
                  </button>
                </div>
              )}

              {why && (
                <p className={styles.whyBox}>
                  <Glyph name="shield" size={18} /> A fixed rule matched the lit bar. Nothing off limits was read.
                </p>
              )}
            </>
          ) : (
            <div className={styles.empty}>
              <span className={styles.tile} aria-hidden="true"><Glyph name="check" size={28} /></span>
              <h2 className={styles.product}>Nothing to suggest</h2>
              <p className={styles.reason}>{rec.reason}</p>
              <button className={styles.ghost} onClick={reset}>
                <Glyph name="reset" size={16} /> Start over
              </button>
            </div>
          )}

          <div role="status">{note && <p className={styles.note}>{note}</p>}</div>
        </Depth>
      </section>

      <footer className={styles.footer}>
        <p>Built from public information, invented data, not affiliated with Ramp.</p>
      </footer>
    </main>
  );
}
