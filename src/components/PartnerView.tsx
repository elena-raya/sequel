"use client";

import { useMemo, useState } from "react";
import { products } from "@/data/company";
import { clients, firm } from "@/data/partner";
import { recommend } from "@/lib/engine";
import { Glyph, IconPaths, type IconName } from "./icons";
import { Depth } from "./motion";
import { signalMeta } from "./SignalBars";
import styles from "./PartnerView.module.css";

const W = 520;
const H = 340;
const CX = W / 2;
const CY = H / 2;

function place(i: number, n: number) {
  const a = ((i / n) * 360 - 90) * (Math.PI / 180);
  return { x: CX + Math.cos(a) * 190, y: CY + Math.sin(a) * 112 };
}

// One firm, five clients. Each client gets its own next step from the same rules, and the firm sees only what the client shares.
export function PartnerView() {
  const [selected, setSelected] = useState(clients[1].id);
  const results = useMemo(
    () => clients.map((c) => ({ client: c, rec: recommend({ signals: c.signals, adopted: c.adopted, dismissed: [] }) })),
    [],
  );
  const current = results.find((r) => r.client.id === selected) ?? results[0];
  const product = products.find((p) => p.id === current.rec.product);
  const withStep = results.filter((r) => r.rec.product !== "none").length;

  return (
    <Depth as="section" className={styles.wrap} data-tour="partner-view" aria-labelledby="partner-h" tilt={0}>
      <div className={styles.head}>
        <h2 id="partner-h" className={styles.h2}><Glyph name="users" size={20} /> Partner-led view</h2>
        <p className={styles.hint}><Glyph name="hand" size={16} /> Tap a client.</p>
      </div>

      <div className={styles.cols}>
        <figure className={styles.fig}>
          <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={`${firm.name}, an invented ${firm.kind.toLowerCase()}, and its ${clients.length} clients`} className={styles.svg}>
            {results.map(({ client }, i) => {
              const { x, y } = place(i, clients.length);
              return <line key={`l-${client.id}`} x1={CX} y1={CY} x2={x} y2={y} className={`${styles.line} ${client.id === selected ? styles.lineOn : ""}`} />;
            })}
            <circle cx={CX} cy={CY} r={42} className={styles.hub} />
            <text x={CX} y={CY - 2} textAnchor="middle" className={styles.hubText}>{firm.name}</text>
            <text x={CX} y={CY + 13} textAnchor="middle" className={styles.hubSub}>invented firm</text>
            {results.map(({ client, rec }, i) => {
              const { x, y } = place(i, clients.length);
              const on = client.id === selected;
              const recName = products.find((p) => p.id === rec.product)?.name ?? "nothing";
              return (
                <g
                  key={client.id}
                  transform={`translate(${x} ${y})`}
                  className={styles.client}
                  role="button"
                  tabIndex={0}
                  aria-pressed={on}
                  aria-label={`${client.name}, next step ${recName}`}
                  onClick={() => setSelected(client.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelected(client.id);
                    }
                  }}
                >
                  <circle r={30} className={`${styles.node} ${on ? styles.nodeOn : ""}`} />
                  <text textAnchor="middle" y={5} className={styles.initials}>{client.initials}</text>
                  <g transform="translate(18 -26)">
                    <circle r={13} className={styles.badge} />
                    <g transform="translate(-8 -8) scale(0.67)" className={styles.badgeIcon} aria-hidden="true">
                      {rec.product !== "none" && <IconPaths name={rec.product as IconName} />}
                    </g>
                  </g>
                  <text textAnchor="middle" y={y < CY ? -40 : 50} className={styles.label}>{client.name}</text>
                  <circle r={42} className={styles.hit} />
                </g>
              );
            })}
          </svg>
        </figure>

        <div className={styles.detail}>
          <p className={styles.who}>{current.client.name}</p>
          {product ? (
            <>
              <div className={styles.step}>
                <span className={styles.tile}><Glyph name={product.id} size={22} /></span>
                <div>
                  <small>Next step</small>
                  <strong>{product.name}</strong>
                </div>
              </div>
              <p className={styles.reason}>{current.rec.reason}</p>
            </>
          ) : (
            <p className={styles.reason}>{current.rec.reason}</p>
          )}
          <ul className={styles.shared} aria-label="What the firm can see">
            {current.client.signals
              .filter((s) => !s.offLimits)
              .slice(0, 4)
              .map((s) => (
                <li key={s.id}><Glyph name={signalMeta[s.id].icon} size={14} /> {signalMeta[s.id].label}</li>
              ))}
          </ul>
          <p className={styles.lock}><Glyph name="lock" size={14} /> The firm sees only what the client shares.</p>
          <p className={styles.tally}>{withStep} of {clients.length} clients have a next step.</p>
        </div>
      </div>
    </Depth>
  );
}
