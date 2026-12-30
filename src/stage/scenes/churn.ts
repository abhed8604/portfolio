import { createRandom } from "../math";
import { WHITE } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

const LEAVING = "#e8291c";

/** One block is 0.1% of a contract group, so 427 red blocks are the real 42.7%. */
const CONTRACTS = [
  { centre: -3.1, leaving: 427 },
  { centre: 3.1, leaving: 28 },
];
/** Share of leavers the Random Forest catches on held-out customers. */
const RECALL = 0.749;

/** Churn rate for customers with 0, 1, 2, 3, 4 and 5 risk factors (notebook 03 of the churn repo). */
const CHURN_BY_RISK = [0.02, 0.116, 0.159, 0.291, 0.469, 0.658];
const TOWER = { side: 5, levels: 16, block: 0.24 };

export function buildChurn() {
  const random = createRandom(43);
  const order = random.shuffle(BLOCK_COUNT);
  const view = { azimuth: 0.5, elevation: 0.5, halfWidth: 7.8, halfHeight: 5, lookAt: 1.5 };

  const customers = new SceneBuilder("churn-customers", "churn", { ...view, azimuth: 0.75, elevation: 0.75, lookAt: 0.3 }, order);
  customers.tag("Monthly contract", [-3.1, 0.9, 0]).tag("Two-year contract", [3.1, 0.9, 0]);

  const contracts = new SceneBuilder("churn-contracts", "churn", view, order);
  contracts.tag("Monthly: 42.7% leave", [-3.1, 5.3, 0]).tag("Two-year: 2.8% leave", [3.1, 5.3, 0]);

  for (const { centre, leaving } of CONTRACTS) {
    const picked = random.shuffle(1000).slice(0, leaving);
    const leavers = new Set(picked);
    const caught = new Set(picked.slice(0, Math.round(leaving * RECALL)));
    for (let i = 0; i < 1000; i++) {
      const x = centre + ((i % 25) - 12) * 0.215;
      const z = (Math.floor(i / 25) - 19.5) * 0.215;
      customers.add([x, 0.15, z], [0.195, 0.3, 0.195], WHITE);
      if (leavers.has(i)) {
        contracts
          .group(caught.has(i) ? "caught" : "missed")
          .add([x, random.range(1.4, 4.6), z], 0.195, LEAVING, random.rotation(0.5));
      } else {
        contracts.group("staying").add([x, 0.15, z], [0.195, 0.3, 0.195], WHITE);
      }
    }
  }

  // Six equal towers, filled from the bottom with the share of customers who left.
  const risk = new SceneBuilder(
    "churn-risk",
    "churn",
    { azimuth: 0.3, elevation: 0.22, halfWidth: 6.3, halfHeight: 3.8, lookAt: 2.5 },
    order,
  );
  risk.tag("Share who left, from 0 to 5 risk factors", [0, 5.75, 0]);
  const perLevel = TOWER.side ** 2;
  CHURN_BY_RISK.forEach((rate, factors) => {
    const centre = (factors - 2.5) * 1.95;
    const leaving = Math.round(rate * perLevel * TOWER.levels);
    risk.tag(`${Math.round(rate * 100)}%`, [centre, TOWER.levels * TOWER.block + 0.65, 0]);
    for (let i = 0; i < perLevel * TOWER.levels; i++) {
      const isLeaving = i < leaving;
      risk
        .group(isLeaving ? "leaving" : "staying")
        .add(
          [
            centre + ((i % TOWER.side) - 2) * TOWER.block,
            (Math.floor(i / perLevel) + 0.5) * TOWER.block,
            (2 - (Math.floor(i / TOWER.side) % TOWER.side)) * TOWER.block,
          ],
          TOWER.block * 0.92,
          isLeaving ? LEAVING : WHITE,
        );
    }
  });

  return [customers.finish([0, 0.1, 0], WHITE), contracts.finish([0, 0.1, 0], WHITE), risk.finish([0, 0.1, 0], WHITE)];
}
