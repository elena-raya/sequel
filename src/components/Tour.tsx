"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import script from "@/tour/script.json";
import durations from "@/tour/durations.json";
import { Glyph } from "./icons";
import styles from "./Tour.module.css";

export type Phase = "welcome" | "playing" | "done";

type Props = {
  phase: Phase;
  setPhase: (p: Phase) => void;
  setTab: (id: string) => void;
};

const clips = durations as Record<string, number>;
const words = (t: string) => t.trim().split(/\s+/).length;
// With no audio file yet, a part lasts as long as it takes to read aloud.
const estimate = (text: string) => Math.max(4, words(text) * 0.42 + 0.8);
const lengthOf = (i: number) => clips[script[i].id] ?? estimate(script[i].text);
const TOTAL_SECONDS = script.reduce((s, _, i) => s + lengthOf(i), 0);
const MINUTES = Math.max(1, Math.round(TOTAL_SECONDS / 60));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function sentencesOf(text: string): string[] {
  return text.split(/(?<=[.?!])\s+/).filter(Boolean);
}

export function Tour({ phase, setPhase, setTab }: Props) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [captions, setCaptions] = useState(true);
  const [hasAudio, setHasAudio] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [spot, setSpot] = useState<React.CSSProperties | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const indexRef = useRef(0);
  const pausedRef = useRef(false);
  const hasAudioRef = useRef(true);
  const fallbackRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const goToRef = useRef<(i: number) => void>(() => {});
  const barRef = useRef<HTMLDivElement>(null);
  const playBtnRef = useRef<HTMLButtonElement>(null);

  const seg = script[index];
  const touring = phase === "playing";

  const useTimer = useCallback(() => {
    hasAudioRef.current = false;
    setHasAudio(false);
    fallbackRef.current = 0;
  }, []);

  // One audio element for the whole tour, so phones keep allowing playback after the first tap.
  useEffect(() => {
    const a = new Audio();
    a.preload = "auto";
    a.addEventListener("ended", () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => goToRef.current(indexRef.current + 1), 350);
    });
    a.addEventListener("error", useTimer);
    audioRef.current = a;
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      a.pause();
    };
  }, [useTimer]);

  const playClip = useCallback(
    (i: number) => {
      const a = audioRef.current;
      if (!a) return;
      if (timerRef.current) clearTimeout(timerRef.current);
      hasAudioRef.current = true;
      setHasAudio(true);
      fallbackRef.current = 0;
      setElapsed(0);
      a.src = `/audio/${script[i].id}.mp3`;
      a.currentTime = 0;
      a.play().catch(useTimer);
    },
    [useTimer],
  );

  const stop = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    audioRef.current?.pause();
    setSpot(null);
  }, []);

  const leave = useCallback(() => {
    stop();
    setPhase("done");
    setTab("workspace");
    window.scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" });
  }, [stop, setPhase, setTab]);

  const goTo = useCallback(
    (i: number) => {
      if (i >= script.length) return leave();
      const next = Math.max(0, i);
      indexRef.current = next;
      pausedRef.current = false;
      setIndex(next);
      setPaused(false);
      playClip(next);
    },
    [leave, playClip],
  );

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  function start() {
    indexRef.current = 0;
    pausedRef.current = false;
    setIndex(0);
    setPaused(false);
    setPhase("playing");
    playClip(0); // inside the click, so the browser allows sound
  }

  function togglePause() {
    const a = audioRef.current;
    if (paused) {
      pausedRef.current = false;
      setPaused(false);
      if (hasAudioRef.current) a?.play().catch(useTimer);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
      pausedRef.current = true;
      setPaused(true);
      a?.pause();
    }
  }

  // The clock that drives captions. It reads the audio when there is audio, and a plain timer when there is not.
  useEffect(() => {
    if (!touring) return undefined;
    const id = setInterval(() => {
      if (pausedRef.current) return;
      if (hasAudioRef.current) {
        const a = audioRef.current;
        if (a && !a.paused) setElapsed(a.currentTime);
      } else {
        fallbackRef.current += 0.1;
        setElapsed(fallbackRef.current);
        if (fallbackRef.current >= lengthOf(indexRef.current) + 0.4) goToRef.current(indexRef.current + 1);
      }
    }, 100);
    return () => clearInterval(id);
  }, [touring]);

  // Show the right tab, bring the target into view, and keep the spotlight on it.
  useEffect(() => {
    if (!touring) return undefined;
    setTab(seg.tab);
    let raf = 0;
    let scrolled = false;
    const tick = () => {
      const el = document.querySelector<HTMLElement>(`[data-tour="${seg.target}"]`);
      if (el && el.offsetParent !== null) {
        const r = el.getBoundingClientRect();
        if (!scrolled) {
          scrolled = true;
          const barH = barRef.current?.offsetHeight ?? 200;
          const room = window.innerHeight - barH - 72;
          el.scrollIntoView({ block: r.height > room ? "start" : "center", behavior: reduced() ? "auto" : "smooth" });
        }
        // Keep the spotlight inside the visible area above the control bar.
        const barH = barRef.current?.offsetHeight ?? 200;
        const pad = 8;
        const top = Math.max(8, r.top - pad);
        const bottom = Math.min(window.innerHeight - barH - 8, r.top + r.height + pad);
        const next = {
          top,
          left: Math.max(4, r.left - pad),
          width: Math.min(window.innerWidth - 8, r.width + pad * 2),
          height: Math.max(24, bottom - top),
        };
        setSpot((prev) =>
          prev && ["top", "left", "width", "height"].every((k) => Math.abs((prev as Record<string, number>)[k] - (next as Record<string, number>)[k]) < 0.5)
            ? prev
            : next,
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [touring, index, seg.tab, seg.target, setTab]);

  // Escape leaves. Arrows move between parts.
  useEffect(() => {
    if (phase === "done") return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (phase === "welcome") setPhase("done");
        else leave();
      } else if (touring && e.key === "ArrowRight") goTo(indexRef.current + 1);
      else if (touring && e.key === "ArrowLeft") goTo(indexRef.current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, touring, setPhase, leave, goTo]);

  useEffect(() => {
    if (phase === "welcome") playBtnRef.current?.focus();
  }, [phase]);

  const sentences = useMemo(() => sentencesOf(seg.text), [seg.text]);
  const caption = useMemo(() => {
    const dur = lengthOf(index);
    const total = sentences.reduce((n, s) => n + words(s), 0);
    let run = 0;
    for (let k = 0; k < sentences.length; k++) {
      run += words(sentences[k]);
      if (elapsed / dur < run / total) return sentences[k];
    }
    return sentences[sentences.length - 1];
  }, [elapsed, index, sentences]);

  if (phase === "done") return null;

  if (phase === "welcome") {
    return (
      <div className={styles.welcome} role="dialog" aria-modal="true" aria-labelledby="welcome-title">
        <div className={styles.card}>
          <p className={styles.kicker}>Built for the Growth product manager role</p>
          <h2 id="welcome-title" className={styles.h2}>Hi, I&apos;m Kamakshi, and I go by Elena.</h2>
          <p>A voiced tour, about {MINUTES} {MINUTES === 1 ? "minute" : "minutes"}, highlights each part as I talk about it.</p>
          <p className={styles.note}>Sound on works best. Pause or leave at any point.</p>
          <div className={styles.actions}>
            <button type="button" className={styles.play} ref={playBtnRef} onClick={start}>
              <span className={styles.playIcon} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="14" height="14"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
              </span>
              Play the tour
            </button>
            <button type="button" className={styles.quiet} onClick={() => { setPhase("done"); setTab("workspace"); }}>
              Skip to the app
            </button>
          </div>
        </div>
      </div>
    );
  }

  const overall = (index + Math.min(1, elapsed / lengthOf(index))) / script.length;
  const speaking = !paused && touring;

  return (
    <>
      <div className={`${styles.spot} ${spot ? "" : styles.hidden}`} style={spot ?? undefined} aria-hidden="true" />
      <div className={styles.bar} ref={barRef} role="region" aria-label="Voiceover tour controls">
        {captions && (
          <p className={styles.caption} aria-live="off">
            {caption}
          </p>
        )}
        {!hasAudio && <p className={styles.warn}>No audio for this part, so the captions keep time.</p>}
        <div className={styles.progress} aria-hidden="true"><span style={{ width: `${overall * 100}%` }} /></div>
        <div className={styles.row}>
          <span className={styles.wave} aria-hidden="true" data-on={speaking}>
            <i /><i /><i /><i /><i />
          </span>
          <span className={styles.count}>{index + 1} of {script.length}</span>
          <div className={styles.buttons}>
            <button type="button" className={styles.btn} onClick={() => goTo(index - 1)} disabled={index === 0} aria-label="Previous part" title="Previous"><Glyph name="prev" size={16} /></button>
            <button type="button" className={styles.btnPrimary} onClick={togglePause} aria-label={paused ? "Play" : "Pause"} title={paused ? "Play" : "Pause"}><Glyph name={paused ? "play" : "pause"} size={16} /></button>
            <button type="button" className={styles.btn} onClick={() => goTo(index + 1)} aria-label={index === script.length - 1 ? "Finish" : "Next part"} title={index === script.length - 1 ? "Finish" : "Next"}><Glyph name={index === script.length - 1 ? "check" : "next"} size={16} /></button>
            <button type="button" className={styles.btn} aria-pressed={captions} onClick={() => setCaptions((c) => !c)} aria-label={`Captions ${captions ? "on" : "off"}`} title={`Captions ${captions ? "on" : "off"}`}><Glyph name="captions" size={16} /></button>
            <button type="button" className={styles.btn} onClick={leave} aria-label="Leave" title="Leave"><Glyph name="exit" size={16} /></button>
          </div>
        </div>
      </div>
    </>
  );
}
