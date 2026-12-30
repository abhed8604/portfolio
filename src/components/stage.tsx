"use client";

import { useEffect, useRef } from "react";
import { SCENE_IDS } from "@/stage/scene-ids";
import { Timeline } from "@/stage/timeline";
import styles from "./stage.module.css";

/** The fixed 3D backdrop. Text and background colours work before (and without) it. */
export function Stage() {
  const canvasLayer = useRef<HTMLDivElement>(null);
  const tagLayer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timeline = new Timeline(SCENE_IDS);
    const listeners = new AbortController();
    let stop: (() => void) | null = null;

    const paint = () => {
      timeline.paint(timeline.at(window.scrollY).ground);
      timeline.report(window.scrollY);
    };
    const refresh = () => {
      timeline.measure();
      paint();
    };
    refresh();
    window.addEventListener("scroll", paint, { passive: true, signal: listeners.signal });
    window.addEventListener("resize", refresh, { signal: listeners.signal });

    // three.js is large, so it loads after the page is readable.
    import("@/stage/engine")
      .then(({ startStage }) => {
        if (listeners.signal.aborted || !canvasLayer.current || !tagLayer.current) return;
        stop = startStage(canvasLayer.current, tagLayer.current, timeline);
      })
      .catch((error) => console.warn("The 3D backdrop could not load.", error));

    return () => {
      listeners.abort();
      stop?.();
    };
  }, []);

  return (
    <div aria-hidden="true">
      <div ref={canvasLayer} className={styles.canvas} />
      <div ref={tagLayer} className={styles.tags} />
    </div>
  );
}
