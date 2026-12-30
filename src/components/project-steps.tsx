"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { ProjectPart } from "@/content/projects";
import { onStageChange, stageState } from "@/stage/stage-state";
import { stepPosition } from "@/stage/timeline";
import styles from "./project-steps.module.css";

interface Props {
  chapter: string;
  title: string;
  summary: string;
  parts: ProjectPart[];
  /** The key numbers, then the tools and link. Phones show one at a time to leave room for the blocks. */
  children: ReactNode;
}

/** The steps of a project. Scrolling moves through them, and picking one scrolls to it. */
export function ProjectSteps({ chapter, title, summary, parts, children }: Props) {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const steps: { label: string; text: string; example?: string }[] = [{ label: "Overview", text: summary }, ...parts];

  useEffect(() => {
    const follow = () => {
      if (stageState.chapter === chapter) setCurrent(stageState.step);
    };
    follow();
    return onStageChange(follow);
  }, [chapter]);

  const goTo = (step: number) => {
    const section = document.getElementById(chapter);
    if (section) window.scrollTo({ top: stepPosition(section, step, steps.length) });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const focused = tabs.current.indexOf(document.activeElement as HTMLButtonElement);
    const last = steps.length - 1;
    const next = {
      ArrowDown: Math.min(focused + 1, last),
      ArrowRight: Math.min(focused + 1, last),
      ArrowUp: Math.max(focused - 1, 0),
      ArrowLeft: Math.max(focused - 1, 0),
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    goTo(next);
    tabs.current[next]?.focus({ preventScroll: true });
  };

  return (
    <>
      <div className={styles.steps}>
        <div className={styles.tabs} role="tablist" aria-label={`Steps of: ${title}`} onKeyDown={onKeyDown}>
          {steps.map(({ label }, index) => (
            <button
              key={label}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${index}`}
              aria-controls={`${id}-panel-${index}`}
              aria-selected={current === index}
              tabIndex={current === index ? 0 : -1}
              data-done={index < current || undefined}
              onClick={() => goTo(index)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.panels}>
          {steps.map(({ label, text, example }, index) => (
            <div
              key={label}
              role="tabpanel"
              id={`${id}-panel-${index}`}
              aria-labelledby={`${id}-tab-${index}`}
              className={current === index ? undefined : styles.inactive}
            >
              <strong className={styles.heading}>{label}</strong>
              {example && <p className={styles.example}>“{example}”</p>}
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
      <div className={styles.extras} data-overview={current === 0 || undefined}>
        {children}
      </div>
    </>
  );
}
