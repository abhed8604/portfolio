import { channelToLinear, clamp, hexToRgb, lerp, type LinearColor, type Vec3 } from "./math";
import { INK, WHITE } from "./palette";
import { stageState, updateStage } from "./stage-state";

interface Mark {
  y: number;
  scene: number;
  ground: Vec3;
}

interface Section {
  id: string;
  top: number;
  /** Scroll position at which the section's last screenful is showing. */
  end: number;
  highlights: (ReadonlySet<string> | null)[];
}

export interface TimelinePoint {
  /** 3.4 means 40% of the way from scene 3 to scene 4. */
  scene: number;
  /** Background colour, sRGB 0 to 255. */
  ground: Vec3;
  /** Block groups to light up, or null for all of them. */
  highlight: ReadonlySet<string> | null;
}

/** Share of a step's scroll length spent moving to or from its neighbour. */
const CHANGEOVER = 0.24;

export const linearGround = (ground: Vec3) => ground.map(channelToLinear) as LinearColor;

export const luminance = (ground: Vec3) => {
  const [r, g, b] = linearGround(ground);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const INK_LUMINANCE = luminance(hexToRgb(INK));

/** Whichever of ink and white is easier to read on this background. */
export const needsLightText = (ground: Vec3) => {
  const ratio = luminance(ground) + 0.05;
  return 1.05 / ratio > ratio / (INK_LUMINANCE + 0.05);
};

/** Scroll position in the middle of one step of a pinned section. */
export function stepPosition(section: HTMLElement, step: number, count: number) {
  const top = section.getBoundingClientRect().top + window.scrollY;
  const length = Math.max(0, section.offsetHeight - window.innerHeight);
  // The first step lands on the section's own top, the same place its link goes.
  return step === 0 ? top : top + (length * (step + 0.5)) / count;
}

/**
 * Maps the scroll position to a scene number, a background colour and a step.
 * Reads the page's own markup: every `[data-chapter]` lists its steps and ground colour.
 */
export class Timeline {
  private marks: Mark[] = [];
  private sections: Section[] = [];
  private viewport = 1;
  private painted = "";
  private readonly themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

  constructor(private readonly sceneIds: readonly string[]) {}

  measure() {
    const viewport = (this.viewport = window.innerHeight);
    const overlap = viewport * 0.12;
    this.marks = [];
    this.sections = [];
    document.querySelectorAll<HTMLElement>("[data-chapter]").forEach((element, index) => {
      const steps = (element.dataset.steps ?? "").split(",").map((step) => step.split(" "));
      const scenes = steps.map(([scene]) => this.sceneIds.indexOf(scene));
      const ground = hexToRgb(element.dataset.ground ?? "#ffffff");
      const top = element.getBoundingClientRect().top + window.scrollY;
      const end = Math.max(top, top + element.offsetHeight - viewport);
      const length = (end - top) / steps.length;
      const add = (y: number, scene: number) => this.marks.push({ y, scene, ground });

      scenes.forEach((scene, step) => {
        const isFirst = step === 0;
        const isLast = step === scenes.length - 1;
        add(isFirst ? (index === 0 ? -1 : top - overlap) : top + length * (step + CHANGEOVER), scene);
        add(isLast ? end + (index === 0 ? 0 : overlap) : top + length * (step + 1 - CHANGEOVER), scene);
      });
      this.sections.push({
        id: element.dataset.chapter ?? "",
        top,
        end,
        highlights: steps.map(([, ...groups]) => (groups.length > 0 ? new Set(groups) : null)),
      });
    });
  }

  at(y: number): TimelinePoint {
    const { marks } = this;
    let i = 0;
    while (i < marks.length - 1 && marks[i + 1].y <= y) i++;
    const from = marks[i];
    const to = marks[Math.min(i + 1, marks.length - 1)];
    const t = from === to ? 0 : clamp((y - from.y) / (to.y - from.y));

    const { section, step } = this.locate(y);
    const isPinned = y >= section.top && y <= section.end + this.viewport * 0.12;
    return {
      scene: lerp(from.scene, to.scene, t),
      ground: from.ground.map((c, channel) => Math.round(lerp(c, to.ground[channel], t))) as Vec3,
      highlight: isPinned ? section.highlights[step] : null,
    };
  }

  /** The section in the middle of the screen, and the step it has reached. */
  private locate(y: number) {
    const middle = y + this.viewport / 2;
    const section = this.sections.findLast(({ top }) => top <= middle) ?? this.sections[0];
    const count = section.highlights.length;
    const progress = (y - section.top) / (section.end - section.top || 1);
    return { section, step: clamp(Math.floor(progress * count), 0, count - 1) };
  }

  /** Tells the page which section and step it is on. */
  report(y: number) {
    const { section, step } = this.locate(y);
    if (section.id !== stageState.chapter || step !== stageState.step) updateStage({ chapter: section.id, step });
  }

  /** Applies the background colour, and text that is readable on it, to the page and the mobile browser bar. */
  paint(ground: Vec3) {
    const color = `rgb(${ground.join(", ")})`;
    if (color === this.painted) return;
    this.painted = color;
    const { style } = document.documentElement;
    const isLight = needsLightText(ground);
    style.setProperty("--ground", color);
    style.setProperty("--fg", isLight ? WHITE : INK);
    style.setProperty("--on-fg", isLight ? INK : WHITE);
    this.themeColor?.setAttribute("content", color);
  }
}
