"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./motion.module.css";

// One shared observer for every reveal on the page.
let observer: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();

function observe(el: Element, cb: () => void): () => void {
  if (typeof IntersectionObserver === "undefined") {
    cb();
    return () => {};
  }
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        callbacks.get(e.target)?.();
        callbacks.delete(e.target);
        observer?.unobserve(e.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  callbacks.set(el, cb);
  observer.observe(el);
  return () => {
    observer?.unobserve(el);
    callbacks.delete(el);
  };
}

type Props = {
  children: React.ReactNode;
  as?: "div" | "li" | "section" | "article" | "figure";
  className?: string;
  delay?: number; // ms, for staggering a row of cards
  tilt?: number; // degrees of pointer tilt, 0 for none
  eager?: boolean; // above the fold: enter with a short move, never start hidden
  label?: string;
} & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children"> & { "data-tour"?: string };

// Scroll reveal and pointer tilt on one element, so there is one transform and no fight between them.
export function Depth({ children, as = "div", className = "", delay = 0, tilt = 4, eager = false, label, ...rest }: Props) {
  const ref = useRef<HTMLElement | null>(null);
  const frame = useRef(0);
  const [seen, setSeen] = useState(eager);
  const [settled, setSettled] = useState(eager);

  useEffect(() => {
    const el = ref.current;
    if (!el || eager) return undefined;
    return observe(el, () => setSeen(true));
  }, [eager]);

  // After the entrance finishes, drop the stagger delay so the tilt answers the pointer at once.
  useEffect(() => {
    if (!seen || settled) return undefined;
    const t = setTimeout(() => setSettled(true), delay + 700);
    return () => clearTimeout(t);
  }, [seen, settled, delay]);

  function move(e: React.PointerEvent) {
    if (!tilt || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(-py * tilt).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(px * tilt).toFixed(2)}deg`);
      el.style.setProperty("--lift", "1");
    });
  }

  function leave() {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--lift", "0");
  }

  const Tag = as as "div";
  return (
    <Tag
      {...(rest as React.HTMLAttributes<HTMLDivElement>)}
      ref={ref as React.Ref<HTMLDivElement>}
      data-in={seen}
      data-settled={settled}
      data-eager={eager}
      data-still={tilt === 0}
      {...(label ? { "aria-label": label } : {})}
      className={`${styles.depth} ${className}`}
      style={{ "--delay": `${delay}ms` } as React.CSSProperties}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      {children}
    </Tag>
  );
}
