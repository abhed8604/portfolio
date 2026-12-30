import type { SceneId } from "@/stage/scene-ids";

export interface Chapter {
  /** Also the section's id, so /#warehouse links to it. */
  id: string;
  label: string;
  /** Background colour. Text switches between ink and white to suit it. */
  ground: string;
  /** The 3D scene the chapter opens with. Projects add one more for each step. */
  scene: SceneId;
}

/** The sections of the page, in order. */
export const chapters = {
  top: { id: "top", label: "Start", ground: "#ffb71b", scene: "mess" },
  work: { id: "work", label: "Land valuation", ground: "#0b4a3a", scene: "land-raw" },
  warehouse: { id: "warehouse", label: "Data warehouse", ground: "#86cbf5", scene: "warehouse-raw" },
  agents: { id: "agents", label: "AI agents", ground: "#ff8f78", scene: "agents-question" },
  churn: { id: "churn", label: "Customer churn", ground: "#2d1560", scene: "churn-customers" },
  about: { id: "about", label: "About", ground: "#dcd6f7", scene: "gears" },
  contact: { id: "contact", label: "Contact", ground: "#ffb71b", scene: "mailbox" },
  end: { id: "end", label: "Links", ground: "#86cbf5", scene: "delhi" },
} satisfies Record<string, Chapter>;

export type ChapterId = keyof typeof chapters;

export interface Step {
  scene: SceneId;
  /** Block groups to light up, named in src/stage/scenes. Omit to light them all. */
  highlight?: string[];
}

/** Attributes the 3D stage reads to line itself up with a section. */
export const chapterProps = ({ id, ground, scene }: Chapter, steps: Step[] = []) => ({
  id,
  "data-chapter": id,
  "data-ground": ground,
  "data-steps": [{ scene }, ...steps].map((step: Step) => [step.scene, ...(step.highlight ?? [])].join(" ")).join(","),
});
