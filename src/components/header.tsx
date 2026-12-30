"use client";

import { useRef } from "react";
import { chapters } from "@/content/chapters";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import styles from "./header.module.css";
import { useActiveChapter } from "./use-active-chapter";

const links = [...projects.map(({ chapter }) => chapters[chapter]), chapters.about, chapters.contact];

export function Header() {
  const active = useActiveChapter();
  const menu = useRef<HTMLDialogElement>(null);

  const items = links.map(({ id, label }) => (
    <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined}>
      {label}
    </a>
  ));
  const resume = (
    <a href={site.resume} target="_blank" rel="noopener">
      Resume
    </a>
  );

  return (
    <header className={styles.header} data-top={active === "top" || undefined}>
      <a className={styles.skip} href="#content">
        Skip to content
      </a>
      <a className={styles.name} href="#top">
        {site.name}
      </a>
      <nav className={styles.nav} aria-label="Main">
        {items}
        {resume}
      </nav>

      <button className={styles.menuButton} type="button" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        Menu
      </button>
      <dialog
        ref={menu}
        className={styles.menu}
        aria-label="Menu"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) menu.current?.close();
        }}
      >
        <div className={styles.menuTop}>
          <span className={styles.name}>{site.name}</span>
          <button className={styles.menuButton} type="button" onClick={() => menu.current?.close()}>
            Close
          </button>
        </div>
        <nav className={styles.menuLinks} aria-label="Main">
          {items}
          {resume}
        </nav>
      </dialog>
    </header>
  );
}
