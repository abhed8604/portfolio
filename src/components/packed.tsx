"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import styles from "./packed.module.css";

interface Props {
  as?: "h1" | "h2" | "p";
  id?: string;
  /** Each entry becomes one line, stretched to the full width. */
  lines: readonly string[];
  /** Letter width of the longest line, 50 (narrow) to 150 (wide). Lower makes the whole block taller. */
  tightness?: number;
  className?: string;
}

/** Letter widths the typeface was drawn at. Between them, line length changes evenly. */
const DRAWN = [50, 100, 150];
const PROBE_SIZE = 100;

/**
 * Packs lines of text into a solid block by changing the width of the letters.
 * Sizes are saved relative to the container, so it only measures once per font load.
 */
export function Packed({ as: Tag = "h2", id, lines, tightness = 68, className = "" }: Props) {
  const root = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const element = root.current;
    if (!element) return;
    let isCurrent = true;

    const pack = () => {
      if (!isCurrent) return;
      const probe = document.createElement("span");
      probe.className = styles.probe;
      probe.setAttribute("aria-hidden", "true");
      element.append(probe);
      const lengths = lines.map((line) => {
        probe.textContent = line;
        return DRAWN.map((width) => {
          probe.style.fontStretch = `${width}%`;
          return probe.getBoundingClientRect().width / PROBE_SIZE;
        });
      });
      probe.remove();

      const lengthAt = ([narrow, normal, wide]: number[], width: number) =>
        width <= 100 ? narrow + ((normal - narrow) * (width - 50)) / 50 : normal + ((wide - normal) * (width - 100)) / 50;
      const longest = Math.max(...lengths.map((length) => lengthAt(length, tightness)));
      if (!longest) return;

      lines.forEach((_, index) => {
        const line = element.children[index] as HTMLElement;
        const [narrow, normal, wide] = lengths[index];
        const goal = Math.min(longest, wide);
        const width = goal <= normal ? 50 + ((goal - narrow) / (normal - narrow)) * 50 : 100 + ((goal - normal) / (wide - normal)) * 50;
        line.style.fontStretch = `${width.toFixed(2)}%`;
        // A line too short to fill the block at full width grows taller instead.
        line.style.fontSize = `${(100 / goal).toFixed(3)}cqi`;
      });
    };

    pack();
    document.fonts.ready.then(pack);
    document.fonts.addEventListener("loadingdone", pack);
    return () => {
      isCurrent = false;
      document.fonts.removeEventListener("loadingdone", pack);
    };
  }, [lines, tightness]);

  const longest = Math.max(...lines.map((line) => line.length));
  return (
    <Tag ref={root} id={id} className={`${styles.packed} ${className}`} style={{ "--letters": longest } as CSSProperties}>
      {lines.map((line) => (
        <span key={line} className={styles.line}>
          {line}{" "}
        </span>
      ))}
    </Tag>
  );
}
