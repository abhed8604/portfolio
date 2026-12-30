import { chapterProps, chapters } from "@/content/chapters";
import { site } from "@/content/site";
import chapter from "./chapter.module.css";
import { CopyEmail } from "./copy-email";
import styles from "./footer.module.css";
import { Packed } from "./packed";

const TITLE = ["Based in", "New Delhi"];

export function Footer() {
  return (
    <footer {...chapterProps(chapters.end)} className={styles.footer}>
      <div className={chapter.pin}>
        <div className={chapter.panel} data-panel>
          <Packed lines={TITLE} />
          <div className={styles.address}>
            <a className={styles.email} href={`mailto:${site.email}`}>
              {site.email}
            </a>
          </div>
          <div className="row">
            <CopyEmail email={site.email} />
            <a className="link" href={site.linkedin} target="_blank" rel="noopener">
              LinkedIn
            </a>
            <a className="link" href={site.github} target="_blank" rel="noopener">
              GitHub
            </a>
            <a className="link" href={site.resume} target="_blank" rel="noopener">
              Resume
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
