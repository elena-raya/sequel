"use client";

import { useState } from "react";
import styles from "./Flip.module.css";

type Props = {
  front: React.ReactNode;
  back: React.ReactNode;
  // Kept for tests and tooling. The tile's own text, front and back, is its accessible name.
  label: string;
  className?: string;
  tone?: "pass" | "stop" | "caution" | "plain";
};

// A tile that turns over on tap. The front is a picture and one word, the back is the detail.
export function Flip({ front, back, label, className = "", tone = "plain" }: Props) {
  const [flipped, setFlipped] = useState(false);
  return (
    <button
      type="button"
      className={`${styles.flip} ${styles[tone]} ${className}`}
      aria-pressed={flipped}
      data-label={label}
      onClick={() => setFlipped((f) => !f)}
    >
      <span className={styles.inner} data-flipped={flipped}>
        <span className={styles.front}>{front}</span>{" "}
        <span className={styles.back}>{back}</span>
      </span>
    </button>
  );
}
