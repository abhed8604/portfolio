import { createRandom, TAU } from "../math";
import { BLUE, INK, RED } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

interface Gear {
  x: number;
  y: number;
  teeth: number;
  rings: number[];
  toothRings: number[];
  face: string;
  core: string;
  offset: number;
  /** Radians per second. */
  speed: number;
  hasSpokes?: boolean;
}

const LAYERS = 4;

/** Three meshed gears: one with 20 teeth driving two with 10. */
export function buildGears() {
  const random = createRandom(59);
  const builder = new SceneBuilder(
    "gears",
    "about",
    { azimuth: 0.38, elevation: 0.1, halfWidth: 5.4, halfHeight: 5.2, lookAt: 5.3 },
    random.shuffle(BLOCK_COUNT),
  );
  const gearOf = new Map<number, Gear>();

  const buildGear = (gear: Gear) => {
    const put = (radius: number, angle: number, width: number, height: number) => {
      for (let layer = 0; layer < LAYERS; layer++) {
        const isFace = layer === 0 || layer === LAYERS - 1;
        const block = builder.add(
          [gear.x + Math.cos(angle) * radius, gear.y + Math.sin(angle) * radius, (layer - (LAYERS - 1) / 2) * 0.24],
          [width, height, 0.22],
          isFace ? gear.face : gear.core,
          [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)],
        );
        if (block >= 0) gearOf.set(block, gear);
      }
    };
    for (const radius of gear.rings) {
      const count = Math.round((TAU * radius) / 0.24);
      for (let i = 0; i < count; i++) put(radius, (i / count) * TAU, 0.22, 0.22);
    }
    for (let tooth = 0; tooth < gear.teeth; tooth++) {
      for (const radius of gear.toothRings) {
        for (const side of [-1, 1]) {
          put(radius, gear.offset + (tooth / gear.teeth) * TAU + (side * 0.115) / radius, 0.23, 0.21);
        }
      }
    }
    if (gear.hasSpokes) {
      for (let spoke = 0; spoke < 5; spoke++) {
        for (let radius = 0.95; radius < 1.9; radius += 0.24) {
          for (const side of [-1, 1]) put(radius, (spoke / 5) * TAU + (side * 0.115) / radius, 0.22, 0.21);
        }
      }
    }
  };

  const [x, y] = [-0.7, 5.45];
  buildGear({
    x, y, teeth: 20, rings: [0.45, 0.7, 2, 2.25, 2.5], toothRings: [2.75, 3],
    face: INK, core: "#5a4b8a", offset: 0, speed: 0.16, hasSpokes: true,
  });
  const small = { teeth: 10, rings: [0.35, 0.6, 0.85, 1.1], toothRings: [1.35, 1.6], speed: -0.32 };
  for (const [angle, face, core] of [[0.62832, RED, "#ffb3a6"], [-0.94248, BLUE, "#aab8ff"]] as const) {
    buildGear({
      ...small, face, core,
      x: x + Math.cos(angle) * 4.33,
      y: y + Math.sin(angle) * 4.33,
      offset: angle + Math.PI + Math.PI / 10,
    });
  }

  const scene = builder.finish([x, y, 0], INK);
  scene.isMoving = () => true;
  scene.animate = (block, pose, { time }) => {
    const gear = gearOf.get(block);
    if (!gear) return;
    const angle = gear.speed * time;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [dx, dy] = [pose.x - gear.x, pose.y - gear.y];
    pose.x = gear.x + dx * cos - dy * sin;
    pose.y = gear.y + dx * sin + dy * cos;
    // Turn the block itself by the same angle around the z axis.
    const [c, s] = [Math.cos(angle / 2), Math.sin(angle / 2)];
    const { qx, qy, qz, qw } = pose;
    pose.qx = c * qx - s * qy;
    pose.qy = c * qy + s * qx;
    pose.qz = c * qz + s * qw;
    pose.qw = c * qw - s * qz;
  };
  return scene;
}
