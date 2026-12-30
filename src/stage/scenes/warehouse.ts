import { createRandom, TAU } from "../math";
import { INK, WHITE, YELLOW } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

const BRONZE = ["#b0602a", "#c97a3c", "#a35423"];

/** Six heaps of raw rows, then the same rows in bronze, silver and gold layers. */
export function buildWarehouse() {
  const random = createRandom(23);
  const order = random.shuffle(BLOCK_COUNT);

  const heaps = new SceneBuilder(
    "warehouse-raw",
    "warehouse",
    { azimuth: 0.35, elevation: 0.5, halfWidth: 6.2, halfHeight: 4.2, lookAt: 0.6 },
    order,
  );
  heaps.tag("6 raw CSV files", [0, 3, 0]);
  const heapColors = ["#b0602a", "#c97a3c", "#8c4a20", INK, "#f1dcc4"];
  for (let i = 0; i < BLOCK_COUNT; i++) {
    const heap = i % 6;
    const radius = 1.6 * Math.sqrt(random.value());
    const angle = random.value() * TAU;
    heaps.add(
      [
        ((heap % 3) - 1) * 3.7 + Math.cos(angle) * radius,
        0.14 + (1.65 - radius) * random.value() * 1.15,
        (heap > 2 ? 1 : -1) * 1.8 + Math.sin(angle) * radius,
      ],
      random.range(0.16, 0.34),
      random.pick(heapColors),
      random.rotation(),
    );
  }

  const layers = new SceneBuilder(
    "warehouse-layers",
    "warehouse",
    { azimuth: 0.6, elevation: 0.36, halfWidth: 6.6, halfHeight: 5, lookAt: 3 },
    order,
  );
  layers
    .tag("Bronze: raw", [-4.7, 1.25, 3], "bronze")
    .tag("Silver: cleaned", [-4.4, 3.75, 2.9], "silver")
    .tag("Gold: fact_sales", [0, 7.5, 0], "gold")
    .tag("dim_customers", [-3.7, 5.95, 0], "gold")
    .tag("dim_products", [3.7, 6.1, 0], "gold");

  layers.group("bronze");
  const jitter = () => random.range(-0.05, 0.05);
  for (let i = 0; i < 1040; i++) {
    layers.add(
      [((i % 40) - 19.5) * 0.24 + jitter(), 0.7 + random.range(-0.12, 0.14), (Math.floor(i / 40) - 12.5) * 0.24 + jitter()],
      random.range(0.17, 0.27),
      random.pick(BRONZE),
      random.rotation(0.5),
    );
  }

  layers.group("silver");
  for (let i = 0; i < 900; i++) {
    layers.add(
      [((i % 36) - 17.5) * 0.25, 3.2, (Math.floor(i / 36) - 12) * 0.25],
      [0.22, 0.2, 0.22],
      (i % 36) % 6 === 0 ? "#aebccb" : WHITE,
    );
  }

  layers.group("gold");
  const table = (centre: number, side: number, color: string) => {
    for (let level = 0; level < 2; level++) {
      for (let i = 0; i < side * side; i++) {
        layers.add(
          [centre + ((i % side) - (side - 1) / 2) * 0.25, 5.5 + level * 0.25, (Math.floor(i / side) - (side - 1) / 2) * 0.25],
          0.225,
          color,
        );
      }
    }
  };
  table(0, 12, YELLOW);
  table(-3.7, 8, "#ffe08a");
  table(3.7, 8, "#ffe08a");
  // Keys joining the fact table to its two dimensions.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) layers.add([side * (1.68 + i * 0.13), 5.6, 0], [0.11, 0.1, 0.1], INK);
  }

  return [heaps.finish([0, 0.1, 0], INK), layers.finish([0, 5.5, 0], YELLOW)];
}
