import { createRandom } from "../math";
import { WHITE } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

const COLUMNS = 47;
const ROWS = 46;
const CELL = 0.25;
const PLOTS = 129;
const REPEATS = 92; // 221 scraped listings - 129 comparable plots

const POCKET_CENTRES = [[8, 9], [24, 6], [40, 12], [12, 27], [29, 24], [41, 34], [22, 40]];
const POCKET_COLORS = ["#4f9a5b", "#79b45a", "#3f8a6d", "#92bd4d", "#5fa873", "#a9c45c", "#6aa04a"];
const PLOT_COLORS = [WHITE, "#fff3c9", "#ffd23f", WHITE, "#ff8a5c", "#fff3c9", "#ffd23f"];
const PLOT_HEIGHTS = [1.5, 0.8, 1.9, 0.6, 2.3, 1, 1.4];

interface Cell {
  column: number;
  row: number;
  pocket: number;
  /** Distance to the border with the next pocket. Small values are roads. */
  edge: number;
}

/** Listings hang over a map of seven pockets, then settle into the real plots. */
export function buildLand() {
  const random = createRandom(11);
  const order = random.shuffle(BLOCK_COUNT);
  const view = { azimuth: 0.62, elevation: 0.62, halfWidth: 8.1, halfHeight: 5.6, lookAt: 0.8 };

  const raw = new SceneBuilder("land-raw", "work", { ...view, azimuth: 0.5, elevation: 0.5, lookAt: 1.4 }, order);
  raw.tag("221 scraped listings", [0, 5.2, 0]);
  const plots = new SceneBuilder("land-plots", "work", view, order);
  plots.tag("129 comparable plots, heights illustrative", [0, 5.6, 0]);

  const cells: Cell[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const [nearest, second] = POCKET_CENTRES.map(([cx, cy], pocket) => ({
        pocket,
        distance: Math.hypot(cx - column, cy - row) + Math.sin(column * 0.5 + pocket) * 0.8,
      })).sort((a, b) => a.distance - b.distance);
      cells.push({ column, row, pocket: nearest.pocket, edge: second.distance - nearest.distance });
    }
  }
  const place = ({ column, row }: Cell) =>
    [(column - (COLUMNS - 1) / 2) * CELL, (row - (ROWS - 1) / 2) * CELL] as const;

  // Pick plots that stand clear of roads, the map edge and each other.
  const buildable = cells.filter(
    (c) => c.edge > 1.6 && c.column > 1 && c.column < COLUMNS - 2 && c.row > 1 && c.row < ROWS - 2,
  );
  const chosen: Cell[] = [];
  for (let attempt = 0; chosen.length < PLOTS && attempt < 90_000; attempt++) {
    const cell = random.pick(buildable);
    const gap = attempt < 40_000 ? 3 : 2;
    const isClear = chosen.every(
      (other) => Math.max(Math.abs(other.column - cell.column), Math.abs(other.row - cell.row)) >= gap,
    );
    if (isClear) chosen.push(cell);
  }

  const listings = [
    ...chosen.map((cell) => ({ cell, isRepeat: false })),
    ...Array.from({ length: REPEATS }, () => ({ cell: random.pick(chosen), isRepeat: true })),
  ];
  for (const { cell, isRepeat } of listings) {
    const [x, z] = place(cell);
    const height = PLOT_HEIGHTS[cell.pocket] * random.range(0.55, 1.25);
    const scatter = () => (isRepeat ? random.range(-0.9, 0.9) : 0);
    raw
      .group("listings")
      .add([x + scatter(), random.range(1.6, 4.4), z + scatter()], [0.46, 0.6, 0.07], isRepeat ? "#fbe9e2" : WHITE, random.rotation(0.35));
    if (isRepeat) plots.group("plots").add([x, 0.3, z], 0.05, PLOT_COLORS[cell.pocket]);
    else plots.group("plots").add([x, 0.1 + height / 2, z], [0.4, height, 0.4], PLOT_COLORS[cell.pocket]);
  }

  for (const cell of cells) {
    const [x, z] = place(cell);
    const isRoad = cell.edge < 1.1;
    for (const builder of [raw, plots]) {
      builder
        .group(isRoad ? "roads" : "pockets")
        .add(
          [x, isRoad ? 0.02 : 0.06, z],
          isRoad ? [CELL, 0.04, CELL] : [CELL * 0.94, 0.12, CELL * 0.94],
          isRoad ? "#eef3dc" : POCKET_COLORS[cell.pocket],
        );
    }
  }
  return [raw.finish([0, 0.05, 0], POCKET_COLORS[0]), plots.finish([0, 0.05, 0], POCKET_COLORS[0])];
}
