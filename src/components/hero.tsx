import { chapterProps, chapters } from "@/content/chapters";
import { site } from "@/content/site";
import styles from "./hero.module.css";
import { Packed } from "./packed";

const NAME = site.name.split(" ");

export function Hero() {
  return (
    <section {...chapterProps(chapters.top)} className={styles.hero}>
      <div className={styles.name} data-behind>
        <Packed as="h1" lines={NAME} tightness={82} className={styles.packed} />
      </div>
      <div className={styles.intro} data-panel>
        <p className="lead">
          I’m a data analyst and ML engineer. I take messy data and turn it into something people can use:
          warehouses, predictive models and AI tools that answer questions.
        </p>
        <div className="row">
          <a className="button" href="#work">
            See my projects
          </a>
          <a className="link" href={site.resume} target="_blank" rel="noopener">
            Resume
          </a>
          <a className="link" href="#contact">
            Contact
          </a>
        </div>
        <p className={styles.hint}>Scroll, and the mess gets sorted.</p>
      </div>
    </section>
  );
}
