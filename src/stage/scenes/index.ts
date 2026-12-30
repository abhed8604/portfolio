import type { Scene } from "../scene";
import { SCENE_IDS } from "../scene-ids";
import { buildAgents } from "./agents";
import { buildChurn } from "./churn";
import { buildDelhi } from "./delhi";
import { buildGears } from "./gears";
import { buildLand } from "./land";
import { buildMailbox } from "./mailbox";
import { buildMess } from "./mess";
import { buildWarehouse } from "./warehouse";

/** Builds every scene, in the order the page scrolls through them. */
export function buildScenes(): Scene[] {
  const scenes = [
    buildMess(),
    ...buildLand(),
    ...buildWarehouse(),
    ...buildAgents(),
    ...buildChurn(),
    buildGears(),
    buildMailbox(),
    buildDelhi(),
  ];
  return SCENE_IDS.map((id) => {
    const scene = scenes.find((candidate) => candidate.id === id);
    if (!scene) throw new Error(`No 3D scene called "${id}"`);
    return scene;
  });
}
