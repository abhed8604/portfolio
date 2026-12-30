import { about, experience, skills } from "@/content/about";
import { chapterProps, chapters } from "@/content/chapters";
import { projects } from "@/content/projects";
import styles from "./about.module.css";
import { Packed } from "./packed";

export function About() {
  return (
    <section {...chapterProps(chapters.about)} aria-labelledby="about-title" className={styles.about}>
      <div className={styles.content}>
        <Packed id="about-title" lines={about.title} />
        <p className="lead">{about.intro}</p>

        <h3>Along the way</h3>
        <ol className={styles.timeline}>
          {experience.map(({ date, title, text }) => (
            <li key={title}>
              <span className={styles.date}>{date}</span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <h3 id="skills-title">What I work with, and where I used it</h3>
        <div className={styles.skills}>
          <div className={styles.columns} aria-hidden="true">
            {projects.map(({ chapter }) => (
              <span key={chapter}>{chapters[chapter].label}</span>
            ))}
          </div>
          <ul aria-labelledby="skills-title">
            {skills.map(({ name, items, usedIn }) => (
              <li key={name}>
                <div className={styles.skill}>
                  <strong>{name}</strong>
                  <p>{items}</p>
                </div>
                {projects.map(({ chapter }) =>
                  usedIn.includes(chapter) ? (
                    <a key={chapter} href={`#${chapter}`} title={chapters[chapter].label}>
                      <span className={styles.block} />
                      <span className={styles.label}>
                        <span className="visually-hidden">Used in </span>
                        {chapters[chapter].label}
                      </span>
                    </a>
                  ) : (
                    <span key={chapter} className={styles.unused} aria-hidden="true" />
                  ),
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
