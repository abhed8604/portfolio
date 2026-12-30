import { createRandom, TAU } from "../math";
import { BLUE, CREAM, INK, RED, WHITE } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

const RADIUS = 4.3;
const CENTRE = 4.8;
/** Share of blocks that drift just outside the ball. */
const STRAYS = 0.02;
/** Share of blocks laid on the surface, which keeps the outline a clean circle. */
const SKIN = 0.42;

/** Opening scene: a round ball of unsorted blocks. */
export function buildMess() {
  const random = createRandom(7);
  const builder = new SceneBuilder(
    "mess",
    "top",
    { azimuth: 0.35, elevation: 0.12, halfWidth: 5, halfHeight: 6.2, lookAt: CENTRE, drop: 0.215 },
    random.shuffle(BLOCK_COUNT),
  );
  const colors = [WHITE, WHITE, CREAM, INK, INK, RED, BLUE];

  while (!builder.isFull) {
    const angle = random.value() * TAU;
    const height = random.range(-1, 1);
    const ring = Math.sqrt(1 - height * height);
    const layer = random.value();
    const isStray = layer < STRAYS;
    const isSkin = !isStray && layer < STRAYS + SKIN;
    const roll = isSkin ? 0 : random.value();
    const size = isStray
      ? random.range(0.08, 0.18)
      : roll > 0.985
        ? random.range(0.7, 1)
        : roll > 0.85
          ? random.range(0.3, 0.5)
          : random.range(0.14, 0.28);
    // Large blocks stay further in, so none of them breaks the round outline.
    const reach = isSkin ? random.range(0.96, 1) : Math.cbrt(random.value());
    const radius = isStray ? RADIUS * random.range(1.05, 1.18) : reach * (RADIUS - size * 0.7);
    builder.add(
      [Math.cos(angle) * ring * radius, CENTRE + height * radius, Math.sin(angle) * ring * radius],
      size,
      random.pick(colors),
      random.rotation(),
    );
  }

  const phase = Float32Array.from({ length: BLOCK_COUNT }, () => random.range(-6, 6));
  const { scene } = builder;
  scene.isMoving = () => true;
  scene.animate = (block, pose, { time }) => {
    pose.x += Math.sin(time * 0.35 + phase[block]) * 0.08;
    pose.y += Math.sin(time * 0.5 + phase[block] * 2) * 0.08;
    pose.z += Math.cos(time * 0.3 + phase[block]) * 0.08;
  };
  return scene;
}
