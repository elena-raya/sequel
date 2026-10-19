import type { ProductId } from "@/lib/types";

// One line-icon family: 24 by 24 grid, 2px stroke, round caps. Drawn here, not copied.
export type IconName =
  | ProductId
  | "check" | "cross" | "spot" | "spend" | "grow"
  | "db" | "person" | "users" | "shield" | "clock" | "stop" | "bolt" | "flag" | "bulb"
  | "target" | "lock" | "eye" | "spark" | "flask" | "scale" | "alert" | "arrow" | "repeat"
  | "coin" | "chart" | "play" | "pause" | "prev" | "next" | "captions" | "exit" | "info" | "reset" | "hand" | "log" | "table" | "code";

const paths: Record<IconName, React.ReactNode> = {
  spot: (<><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>),
  spend: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></>),
  grow: (<><path d="M3 20h18" /><path d="M5 16l4-4 3 3 6-7" /><path d="M14 8h4v4" /></>),
  cards: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></>),
  billpay: (<><path d="M7 3h8l4 4v14H7z" /><path d="M15 3v4h4M10 12h6M10 16h6" /></>),
  travel: (<><path d="M21 4 3 11l7 3 3 7z" /><path d="M10 14 21 4" /></>),
  procurement: (<><path d="m3 7 9-4 9 4v10l-9 4-9-4z" /><path d="m3 7 9 4 9-4M12 11v10" /></>),
  accounting: (<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 8h8M8 12h3M13 12h3M8 16h3M13 16h3" /></>),
  treasury: <path d="m3 10 9-6 9 6zM5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  cross: <path d="M6 6l12 12M18 6 6 18" />,
  db: (<><ellipse cx="12" cy="6" rx="7" ry="3" /><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6" /></>),
  person: (<><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" /><circle cx="17" cy="9" r="2.5" /><path d="M18 14c2.5.3 4 2.3 4 5" /></>),
  shield: (<><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="m9 12 2 2 4-4" /></>),
  clock: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>),
  stop: (<><path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z" /><path d="M8 12h8" /></>),
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  bulb: (<><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" /></>),
  target: (<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.5" /></>),
  lock: (<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  eye: (<><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  spark: <path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />,
  flask: (<><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3" /><path d="M7 15h10" /></>),
  scale: (<><path d="M12 4v16M5 20h14M5 7h14" /><path d="M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z" /></>),
  alert: (<><path d="M12 3 2 20h20z" /><path d="M12 10v4M12 17v.5" /></>),
  arrow: <path d="M4 12h16M14 6l6 6-6 6" />,
  repeat: (<><path d="M20 11a8 8 0 0 0-14-4M4 4v4h4" /><path d="M4 13a8 8 0 0 0 14 4M20 20v-4h-4" /></>),
  coin: (<><circle cx="12" cy="12" r="9" /><path d="M12 7v10M9.5 9.5c.5-1 1.5-1.5 2.5-1.5 1.5 0 2.5.8 2.5 2s-1 1.8-2.5 2-2.5.8-2.5 2 1 2 2.5 2c1 0 2-.5 2.5-1.5" /></>),
  chart: <path d="M4 20V10M10 20V4M16 20v-8M22 20H2" />,
  play: <path d="M8 5.5v13l11-6.5z" />,
  pause: <path d="M8 5v14M16 5v14" />,
  prev: <path d="M18 5v14L8 12zM6 5v14" />,
  next: <path d="M6 5v14l10-7zM18 5v14" />,
  captions: (<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 10.5a2 2 0 1 0 0 3M16 10.5a2 2 0 1 0 0 3" /></>),
  exit: <path d="M6 6l12 12M18 6 6 18" />,
  info: (<><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></>),
  reset: (<><path d="M4 12a8 8 0 1 0 3-6.2" /><path d="M4 4v5h5" /></>),
  hand: (<><path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v7M15 11V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7S6 18.500 5 15l-2-4a1.500 1.500 0 0 1 2.500-1.500L9 13" /></>),
  log: (<><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>),
  table: (<><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16" /></>),
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />,
};

export function IconPaths({ name }: { name: IconName }) {
  return <>{paths[name]}</>;
}

export function Glyph({ name, size = 24, className, strokeWidth = 1.8 }: { name: IconName; size?: number; className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <IconPaths name={name} />
    </svg>
  );
}
