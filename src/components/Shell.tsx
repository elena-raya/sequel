"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Built } from "./Built";
import { Designer } from "./Designer";
import { Glyph, type IconName } from "./icons";
import { GrowthMap } from "./GrowthMap";
import { Match } from "./Match";
import { Memo } from "./Memo";
import { Scorecard } from "./Scorecard";
import { SqlLab } from "./SqlLab";
import { Tour, type Phase } from "./Tour";
import { Workspace } from "./Workspace";
import styles from "./Shell.module.css";

const tabs: readonly { id: string; label: string; icon: IconName }[] = [
  { id: "workspace", label: "Workspace", icon: "spot" },
  { id: "match", label: "Posting match", icon: "flag" },
  { id: "scorecard", label: "Scorecard", icon: "chart" },
  { id: "experiment", label: "Prove it", icon: "flask" },
  { id: "sql", label: "Ask the data", icon: "db" },
  { id: "growth", label: "Growth map", icon: "grow" },
  { id: "built", label: "How it was built", icon: "code" },
  { id: "memo", label: "Memo", icon: "log" },
] as const;

type TabId = "workspace" | "match" | "scorecard" | "experiment" | "sql" | "growth" | "memo" | "built";

export function Shell() {
  const [active, setActive] = useState<TabId>("workspace");
  const [phase, setPhase] = useState<Phase>("welcome");
  // A tab's contents mount the first time it opens and then stay, so the page loads fast and keeps state.
  const [visited, setVisited] = useState<Set<TabId>>(() => new Set<TabId>(["workspace"]));
  const go = useCallback((id: TabId) => {
    setActive(id);
    setVisited((v) => (v.has(id) ? v : new Set(v).add(id)));
  }, []);
  // Opening a query from another tab remounts the SQL tab on that query.
  const [sqlOpen, setSqlOpen] = useState({ id: "q1", n: 0 });

  // Stable, so the tour's effects do not restart every time this component renders.
  const setTab = useCallback(
    (id: string) => {
      if (tabs.some((t) => t.id === id)) go(id as TabId);
    },
    [go],
  );
  const openQuery = (id: string) => {
    setSqlOpen((s) => ({ id, n: s.n + 1 }));
    go("sql");
  };
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // On a phone the tab bar scrolls sideways, so keep the chosen tab in view.
  useEffect(() => {
    refs.current[active]?.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [active]);

  function onKey(e: React.KeyboardEvent, index: number) {
    let next = index;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (index + 1) % tabs.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    go(tabs[next].id as TabId);
    refs.current[tabs[next].id]?.focus();
  }

  return (
    <>
      <Tour phase={phase} setPhase={setPhase} setTab={setTab} />
      <div className={`${styles.app} ${phase === "welcome" ? styles.blurred : ""} ${phase === "playing" ? styles.touring : ""}`}>
        <aside className={styles.side}>
          <div className={styles.brand} data-tour="header">
            <span className={styles.mark} aria-hidden="true"><Glyph name="check" size={16} strokeWidth={2.2} /></span>
            <div>
              <strong>Sequel</strong>
              <small>The next step, with its reason.</small>
            </div>
          </div>
          <nav className={styles.nav} aria-label="Sections" data-tour="nav">
            <div role="tablist" aria-orientation="vertical" className={styles.tabs}>
              {tabs.map((t, i) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    refs.current[t.id] = el;
                  }}
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={active === t.id}
                  aria-controls={`panel-${t.id}`}
                  tabIndex={active === t.id ? 0 : -1}
                  className={styles.tab}
                  onClick={() => go(t.id as TabId)}
                  onKeyDown={(e) => onKey(e, i)}
                >
                  <Glyph name={t.icon} size={17} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
            {phase === "done" && (
              <button className={styles.tourBtn} onClick={() => setPhase("welcome")}>
                <Glyph name="play" size={14} /> Take the tour
              </button>
            )}
          </nav>
        </aside>
        <div className={styles.content}>
      {/* Both panels stay mounted so the workspace keeps its state when you switch. */}
      <div role="tabpanel" id="panel-workspace" aria-labelledby="tab-workspace" hidden={active !== "workspace"}>
        <Workspace />
      </div>
      <div role="tabpanel" id="panel-match" aria-labelledby="tab-match" hidden={active !== "match"}>
        {visited.has("match") || active === "match" ? <Match onOpen={(tab) => go(tab)} /> : null}
      </div>
      <div role="tabpanel" id="panel-scorecard" aria-labelledby="tab-scorecard" hidden={active !== "scorecard"}>
        {visited.has("scorecard") || active === "scorecard" ? <Scorecard /> : null}
      </div>
      <div role="tabpanel" id="panel-experiment" aria-labelledby="tab-experiment" hidden={active !== "experiment"}>
        {visited.has("experiment") || active === "experiment" ? <Designer onNavigate={(tab) => go(tab)} /> : null}
      </div>
      <div role="tabpanel" id="panel-sql" aria-labelledby="tab-sql" hidden={active !== "sql"}>
        {visited.has("sql") || active === "sql" ? <SqlLab key={sqlOpen.n} active={active === "sql"} initialQuery={sqlOpen.id} /> : null}
      </div>
      <div role="tabpanel" id="panel-growth" aria-labelledby="tab-growth" hidden={active !== "growth"}>
        {visited.has("growth") || active === "growth" ? <GrowthMap onOpenQuery={openQuery} /> : null}
      </div>
      <div role="tabpanel" id="panel-memo" aria-labelledby="tab-memo" hidden={active !== "memo"}>
        {visited.has("memo") || active === "memo" ? <Memo /> : null}
      </div>
      <div role="tabpanel" id="panel-built" aria-labelledby="tab-built" hidden={active !== "built"}>
        {visited.has("built") || active === "built" ? <Built /> : null}
      </div>
        </div>
      </div>
    </>
  );
}
