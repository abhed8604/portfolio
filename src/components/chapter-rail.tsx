"use client";

import { chapters } from "@/content/chapters";
import styles from "./chapter-rail.module.css";
import { useActiveChapter } from "./use-active-chapter";

/** A stack of blocks on the right edge: one per section, filled for the one on screen. */
export function ChapterRail() {
  const active = useActiveChapter();
  return (
    <nav className={styles.rail} aria-label="Sections">
      {Object.values(chapters).map(({ id, label }) => (
        <a key={id} href={`#${id}`} aria-label={label} aria-current={active === id ? "location" : undefined}>
          <span className={styles.label}>{label}</span>
          <span className={styles.block} />
        </a>
      ))}
    </nav>
  );
}
