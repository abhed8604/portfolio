import type { CSSProperties } from "react";
import { chapterProps, chapters, type Chapter } from "@/content/chapters";
import type { Project } from "@/content/projects";
import chapterStyles from "./chapter.module.css";
import { Packed } from "./packed";
import styles from "./project-chapter.module.css";
import { ProjectSteps } from "./project-steps";

export function ProjectChapter({ project }: { project: Project }) {
  const chapter: Chapter = chapters[project.chapter];
  return (
    <section
      {...chapterProps(chapter, project.parts)}
      aria-labelledby={`${chapter.id}-title`}
      className={chapterStyles.chapter}
      style={{ "--steps": project.parts.length + 1 } as CSSProperties}
    >
      <div className={chapterStyles.pin}>
        <div className={chapterStyles.panel} data-panel>
          <Packed id={`${chapter.id}-title`} lines={project.title} />
          <ProjectSteps chapter={chapter.id} title={project.title.join(" ")} summary={project.summary} parts={project.parts}>
            <dl className={styles.facts}>
              {project.facts.map(({ value, label }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <div className={styles.meta}>
              <p>
                {project.tools}. {project.date}.
              </p>
              {project.repository && (
                <a className="button outline" href={project.repository.url} target="_blank" rel="noopener">
                  {project.repository.label}
                </a>
              )}
            </div>
          </ProjectSteps>
        </div>
      </div>
    </section>
  );
}
