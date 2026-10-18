import type { Product, ProductId } from "@/lib/types";
import { IconPaths } from "./icons";
import styles from "./ProductMap.module.css";

type Props = {
  products: Product[];
  adopted: ProductId[];
  recommended: ProductId | "none";
  companyName: string;
  // Tapping a product switches it on or off, and the recommendation follows.
  onToggle?: (id: ProductId) => void;
};

const W = 600;
const H = 400;
const CX = W / 2;
const CY = H / 2;

function place(i: number, n: number) {
  const a = ((i / n) * 360 - 90) * (Math.PI / 180);
  return { x: CX + Math.cos(a) * 215, y: CY + Math.sin(a) * 125 };
}

export function ProductMap({ products, adopted, recommended, companyName, onToggle }: Props) {
  const status = (id: ProductId) =>
    adopted.includes(id) ? "on" : id === recommended ? "next" : "off";
  const summary = `Product map for ${companyName}. On: ${
    adopted.map((id) => products.find((p) => p.id === id)?.name).join(", ") || "none"
  }. Recommended next: ${
    recommended === "none" ? "none" : products.find((p) => p.id === recommended)?.name
  }.`;

  return (
    <figure className={styles.figure}>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={summary} className={styles.svg}>
        {products.map((p, i) => {
          const { x, y } = place(i, products.length);
          const s = status(p.id);
          return (
            <line
              key={`l-${p.id}`}
              x1={CX}
              y1={CY}
              x2={x}
              y2={y}
              pathLength={1}
              className={`${styles.line} ${styles[`line-${s}`]}`}
              style={{ animationDelay: s === "next" ? "900ms" : `${i * 90}ms` }}
            />
          );
        })}
        <g>
          <circle cx={CX} cy={CY} r={46} className={styles.hub} />
          <text x={CX} y={CY - 2} textAnchor="middle" className={styles.hubText}>
            {companyName.split(" ")[0]}
          </text>
          <text x={CX} y={CY + 16} textAnchor="middle" className={styles.hubSub}>
            invented
          </text>
        </g>
        {products.map((p, i) => {
          const { x, y } = place(i, products.length);
          const s = status(p.id);
          return (
            <g key={p.id} transform={`translate(${x} ${y})`}>
              <g
                className={`${styles.product} ${onToggle ? styles.tap : ""}`}
                role={onToggle ? "button" : undefined}
                tabIndex={onToggle ? 0 : undefined}
                aria-pressed={onToggle ? s === "on" : undefined}
                aria-label={`${p.name}, ${s === "on" ? "on" : s === "next" ? "recommended" : "off"}`}
                onClick={() => onToggle?.(p.id)}
                onKeyDown={(e) => {
                  if (onToggle && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onToggle(p.id);
                  }
                }}
              >
                <ellipse cy={32} rx={30} ry={8} className={styles.ground} />
                <g className={styles.lift}>
                  <circle cy={6} r={28} className={`${styles.side} ${styles[`side-${s}`]}`} />
                  {s === "next" && <circle r={36} className={styles.halo} />}
                  <circle r={28} className={`${styles.node} ${styles[`node-${s}`]}`} />
                  <g
                    transform="translate(-14 -14) scale(1.17)"
                    className={`${styles.icon} ${styles[`mono-${s}`]}`}
                    aria-hidden="true"
                  >
                    <IconPaths name={s === "on" ? "check" : p.id} />
                  </g>
                </g>
                <text textAnchor="middle" y={y < CY ? -40 : 52} className={styles.label}>
                  {p.name}
                </text>
                <circle r={40} className={styles.hit} />
              </g>
            </g>
          );
        })}
      </svg>
      <figcaption className={styles.legend}>
        <span className={styles.key}><i className={styles.dotOn} />On</span>
        <span className={styles.key}><i className={styles.dotNext} />Recommended</span>
        <span className={styles.key}><i className={styles.dotOff} />Off</span>
      </figcaption>
    </figure>
  );
}
