/**
 * Every 3D scene, in scroll order. Kept apart from the scenes themselves so the
 * page can use the names without loading three.js.
 */
export const SCENE_IDS = [
  "mess",
  "land-raw",
  "land-plots",
  "warehouse-raw",
  "warehouse-layers",
  "agents-question",
  "agents-team",
  "churn-customers",
  "churn-contracts",
  "churn-risk",
  "gears",
  "mailbox",
  "delhi",
] as const;

export type SceneId = (typeof SCENE_IDS)[number];
