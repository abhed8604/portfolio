import { createRandom, lerp, TAU, type Quat, type Vec3 } from "../math";
import { BLUE, INK, RED, WHITE, YELLOW } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

/** Height of one course of stone. Most stones are two cells long. */
const CELL = 0.2;
const STONE = ["#e8ba82", "#e4b47a", "#edc28d"];
const TRIM = "#f7daad";
const RED_STONE = "#b4553a";
const SHADE = "#7a4a34";
const CARVED = "#6b3219";
const LEAF = ["#2f8a4e", "#3fa564"];
const LAWN = ["#3fa564", "#379a5a"];
const PATH = ["#f0cfa0", "#e8c290"];

/** The gate from the ground up, in the proportions of the real one. Widths and depths are in cells. */
const TIERS = [
  { rows: 1, width: 38, depth: 18, color: RED_STONE },
  { rows: 27, width: 36, depth: 16 },
  { rows: 2, width: 36, depth: 16, color: "#d9a56c" },
  { rows: 1, width: 38, depth: 18, color: TRIM },
  { rows: 1, width: 40, depth: 20, color: TRIM },
  { rows: 4, width: 36, depth: 16 },
  { rows: 3, width: 34, depth: 14 },
  { rows: 6, width: 28, depth: 12 },
  { rows: 1, width: 16, depth: 8 },
];
/** Rows where a band of pale stone runs around the piers. */
const BANDS = [14, 20];
const FRIEZE_ROW = 29;
const LETTERS_ROW = 42;

/** Openings, measured from the middle of their wall. `spring` is the row where the curve starts. */
const MAIN_ARCH = { half: 6, spring: 20 };
const SIDE_ARCH = { half: 3, spring: 13 };
const INSCRIPTION = [
  "#..#..#..###...#...##.",
  "#..##.#..#..#..#..#..#",
  "#..#.##..#..#..#..####",
  "#..#..#..#..#..#..#..#",
  "#..#..#..###...#..#..#",
];
const LETTER = 0.155;

interface Kite {
  at: Vec3;
  /** Where the person flying it stands. */
  flyer: Vec3;
  colors: [string, string];
  phase: number;
}

const KITES: Kite[] = [
  { at: [-4.2, 9.9, 0.8], flyer: [-4.1, 0, 2.6], colors: [RED, WHITE], phase: 0 },
  { at: [5.1, 8.7, 0.4], flyer: [4.9, 0, 1.6], colors: [BLUE, YELLOW], phase: 2.4 },
];
const STRING_BLOCKS = 46;

const isOpen = ({ half, spring }: typeof MAIN_ARCH, across: number, row: number) =>
  Math.abs(across) < half && (row <= spring || Math.hypot(across, row - spring) < half + 0.4);

/** Splits one course of a wall into staggered stones, leaving out the opening. */
function layCourse(width: number, row: number, opening: typeof MAIN_ARCH) {
  const stones: { across: number; length: number }[] = [];
  const middle = (width - 1) / 2;
  for (let cell = 0; cell < width; cell++) {
    if (isOpen(opening, cell - middle, row)) continue;
    const startsStone = (cell + row) % 2 === 0;
    const hasRoom = cell + 1 < width && !isOpen(opening, cell + 1 - middle, row);
    const length = startsStone && hasRoom ? 2 : 1;
    stones.push({ across: cell - middle + (length - 1) / 2, length });
    cell += length - 1;
  }
  return stones;
}

/** How far a stone stands out from the wall, in cells. The piers are thicker below the lower band. */
const relief = (row: number) => (BANDS.includes(row) ? 0.6 : row > 0 && row < BANDS[0] ? 0.25 : 0);

const turnZ = (angle: number): Quat => [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
const turnX = (angle: number): Quat => [Math.sin(angle / 2), 0, 0, Math.cos(angle / 2)];

/** India Gate in New Delhi, with kites over the lawn. */
export function buildDelhi() {
  const random = createRandom(83);
  const builder = new SceneBuilder(
    "delhi",
    "end",
    { azimuth: 0.52, elevation: 0.08, halfWidth: 5.4, halfHeight: 5.4, lookAt: 5 },
    random.shuffle(BLOCK_COUNT),
  );

  /* ---------- Walls ---------- */
  const joint = 0.012;
  const course = CELL - joint;
  let row = 0;
  for (const { rows, width, depth, color } of TIERS) {
    const front = (depth / 2 - 0.5) * CELL;
    const side = (width / 2 - 0.5) * CELL;
    for (let level = 0; level < rows; level++, row++) {
      const y = (row + 0.5) * CELL;
      const out = relief(row) * CELL;
      const stone = () => color ?? (BANDS.includes(row) ? TRIM : random.pick(STONE));
      for (const { across, length } of layCourse(width, row, MAIN_ARCH)) {
        builder.add([across * CELL, y, front + out / 2], [length * CELL - joint, course, course + out], stone());
      }
      // The front wall already covers the corner, so this one starts a cell back.
      for (const { across, length } of layCourse(depth - 1, row, SIDE_ARCH)) {
        builder.add([side + out / 2, y, (across - 0.5) * CELL], [course + out, course, length * CELL - joint], stone());
      }
      // The far side is never seen, so a few long stones are enough to cast its shadow.
      for (const part of [-1, 1]) {
        builder.add([-side, y, (part * depth * CELL) / 4], [course, course, (depth / 2) * CELL], random.pick(STONE));
      }
    }
    // A solid core above the arch, so no sky shows through the joints and no light falls inside.
    const base = Math.max(row - rows, MAIN_ARCH.spring + MAIN_ARCH.half + 1);
    if (row > base) {
      const span = ((width - 1) * CELL) / 4;
      for (let part = 0; part < 4; part++) {
        builder.add(
          [(part - 1.5) * span, ((row + base) / 2) * CELL, 0],
          [span * 1.04, (row - base) * CELL - joint, (depth - 1) * CELL],
          color ?? STONE[1],
        );
      }
    }
  }

  // The shallow dome.
  const top = row * CELL;
  for (const [radius, count, y] of [[0.56, 14, 0.06], [0.3, 8, 0.13], [0, 1, 0.16]]) {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * TAU;
      builder.add([Math.cos(angle) * radius, top + y, Math.sin(angle) * radius], [0.28, 0.16, 0.28], TRIM, [
        0, Math.sin(-angle / 2), 0, Math.cos(-angle / 2),
      ]);
    }
  }

  /* ---------- Arches ---------- */
  const face = 8 * CELL;
  const crown = (MAIN_ARCH.spring + 0.5) * CELL;
  const lining = (x: number, y: number, angle: number, length: number) => {
    for (let part = 0; part < 4; part++) {
      builder.add([x, y, (part - 1.5) * 3.5 * CELL], [CELL, length, 3.5 * CELL - joint], random.pick(STONE), turnZ(angle));
    }
  };
  const reach = (MAIN_ARCH.half + 0.5) * CELL;
  for (let level = 0; level <= MAIN_ARCH.spring; level++) {
    for (const x of [-reach, reach]) lining(x, (level + 0.5) * CELL, 0, course);
  }
  for (let i = 1; i < 20; i++) {
    const angle = (i / 20) * Math.PI;
    lining(Math.cos(angle) * reach, crown + Math.sin(angle) * reach, angle, 0.24);
  }
  // Shaped stones around each curve, which also hide the stepped edge of the wall.
  for (let i = 0; i < 25; i++) {
    const angle = ((i + 0.5) / 25) * Math.PI;
    const radius = (MAIN_ARCH.half + 0.55) * CELL;
    const isKeystone = i === 12;
    builder.add(
      [Math.cos(angle) * radius, crown + Math.sin(angle) * (radius + (isKeystone ? 0.06 : 0)), face - 0.03],
      [isKeystone ? 0.46 : 0.31, isKeystone ? 0.24 : 0.158, isKeystone ? 0.28 : 0.18],
      TRIM,
      turnZ(angle),
    );
  }
  const wall = 18 * CELL;
  for (let i = 0; i < 13; i++) {
    const angle = ((i + 0.5) / 13) * Math.PI;
    const radius = (SIDE_ARCH.half + 0.5) * CELL;
    builder.add(
      [wall, (SIDE_ARCH.spring + 0.5) * CELL + Math.sin(angle) * radius, Math.cos(angle) * radius - CELL * 0.5],
      [0.16, 0.16, 0.26],
      TRIM,
      turnX(-angle),
    );
  }
  // The side arch opens into shadow, with a lit edge on its far side.
  for (let level = 0; level < SIDE_ARCH.spring + SIDE_ARCH.half + 1; level++) {
    const y = (level + 0.5) * CELL;
    builder.add([wall - CELL * 2.6, y, -CELL * 0.5], [CELL, CELL, CELL * 9], SHADE);
    builder.add([wall - CELL * 1.5, y, -CELL * 4], [CELL * 2, course, course], STONE[1]);
  }

  /* ---------- Carving ---------- */
  const disc = (x: number, y: number, z: number, radius: number) => {
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * TAU;
      builder.add([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z], [0.07, radius * 0.41, 0.1], TRIM, turnZ(angle));
    }
    // Four crossed slabs make a round centre. Each is a hair thicker, so their faces never flicker.
    for (let i = 0; i < 4; i++) {
      builder.add([x, y, z], [radius * 1.4, radius * 0.58, 0.05 + i * 0.004], TRIM, turnZ((i / 8) * TAU));
    }
  };
  for (const side of [-1, 1]) disc(side * 12.4 * CELL, 25.2 * CELL, face + 0.02, 0.36);

  // A row of suns under the ledge.
  for (let i = 0; i < 14; i++) {
    builder.add([(i - 6.5) * 0.51, FRIEZE_ROW * CELL, face + 0.02], [0.2, 0.2, 0.08], TRIM, turnZ(TAU / 8));
  }
  for (let i = 0; i < 6; i++) {
    builder.add([wall + 0.02, FRIEZE_ROW * CELL, (i - 2.5) * 0.51], [0.08, 0.2, 0.2], TRIM, turnX(TAU / 8));
  }

  const carved = 6 * CELL;
  INSCRIPTION.forEach((line, index) => {
    [...line].forEach((mark, column) => {
      if (mark !== "#") return;
      const x = (column - (line.length - 1) / 2) * LETTER;
      builder.add([x, LETTERS_ROW * CELL + (2 - index) * LETTER, carved + 0.01], [LETTER, LETTER, 0.04], CARVED);
    });
  });

  /* ---------- Pots of greenery along the base ---------- */
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = side * (1.75 + i * 0.25);
      builder.add([x, 0.09, 2.02], [0.15, 0.14, 0.15], "#c4623c");
      builder.add([x, 0.25, 2.02], [0.2, 0.18, 0.2], LEAF[i % 2]);
    }
  }

  /* ---------- Lawn and path ---------- */
  for (let i = -11; i <= 11; i++) {
    for (let j = -6; j <= 8; j++) {
      if ((i / 11.4) ** 2 + ((j - 1) / 7.4) ** 2 > 1) continue;
      const isPath = Math.abs(i) <= 2;
      builder.add([i * 0.5, 0.02, j * 0.5], [0.47, 0.05, 0.47], (isPath ? PATH : LAWN)[Math.abs(i + j) % 2]);
    }
  }

  /* ---------- People ---------- */
  const person = ([x, , z]: Vec3, shirt: string) => {
    builder.add([x, 0.14, z], [0.13, 0.22, 0.11], INK);
    builder.add([x, 0.35, z], [0.18, 0.22, 0.13], shirt);
    builder.add([x, 0.53, z], 0.13, "#8a5434");
  };
  for (const { flyer, colors } of KITES) person(flyer, colors[0]);
  person([-0.5, 0, 3.3], WHITE);
  person([-0.2, 0, 3.4], RED);
  person([0.7, 0, 2.2], BLUE);
  person([2.5, 0, 3.5], YELLOW);
  person([-2.2, 0, 2.5], WHITE);

  /* ---------- Kites ---------- */
  /** Offset from the kite's middle, or how far along the string from hand to kite. */
  const flying = new Map<number, { kite: Kite; offset?: Vec3; along?: number }>();
  const diamond = turnZ(TAU / 8);
  for (const kite of KITES) {
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        const [u, v] = [(i - 2) * 0.2, (j - 2) * 0.2];
        const offset: Vec3 = [(u - v) * Math.SQRT1_2, (u + v) * Math.SQRT1_2, 0];
        const block = builder.add(kite.at, [0.195, 0.195, 0.06], kite.colors[i === j || i + j === 4 ? 1 : 0], diamond);
        flying.set(block, { kite, offset });
      }
    }
    for (let i = 0; i < 5; i++) {
      const block = builder.add(kite.at, i % 2 ? 0.09 : 0.13, kite.colors[i % 2]);
      flying.set(block, { kite, offset: [0, -0.85 - i * 0.2, 0] });
    }
    for (let i = 0; i < STRING_BLOCKS; i++) {
      flying.set(builder.add(kite.at, 0.04, INK), { kite, along: i / STRING_BLOCKS });
    }
  }

  const scene = builder.finish([0, 1, 0], STONE[0]);
  scene.isMoving = () => true;
  scene.animate = (block, pose, { time }) => {
    const part = flying.get(block);
    if (!part) return;
    const { kite, offset, along } = part;
    const t = time + kite.phase;
    const x = kite.at[0] + Math.sin(t * 0.7) * 0.22;
    const y = kite.at[1] + Math.sin(t * 1.1) * 0.16;
    if (offset) {
      // The tail trails behind the kite as it sways.
      const tail = Math.max(0, -offset[1] - 0.7);
      pose.x = x + offset[0] + Math.sin(t * 2.2 - tail * 4) * tail * 0.22;
      pose.y = y + offset[1];
    } else if (along !== undefined) {
      const sag = Math.sin(along * Math.PI) * 0.5;
      pose.x = lerp(kite.flyer[0], x, along) + Math.sign(kite.at[0]) * sag * 0.5;
      pose.y = lerp(0.45, y, along) - sag;
      pose.z = lerp(kite.flyer[2], kite.at[2] - 0.2, along);
    }
  };
  return scene;
}
