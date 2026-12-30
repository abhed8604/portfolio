import { createRandom, lerp, spherePoint } from "../math";
import { BLUE, CREAM, INK, LILAC, WHITE, YELLOW } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";

/** One question splits into a supervisor and four specialist agents. */
export function buildAgents() {
  const random = createRandom(31);
  const order = random.shuffle(BLOCK_COUNT);

  const question = new SceneBuilder(
    "agents-question",
    "agents",
    { azimuth: -0.3, elevation: 0.16, halfWidth: 4.4, halfHeight: 4, lookAt: 4 },
    order,
  );
  question.tag("Your question", [0, 6.75, 0]);
  for (let i = 0; i < BLOCK_COUNT; i++) {
    const p = spherePoint(i, BLOCK_COUNT);
    const radius = 2.35 - (i % 3) * 0.22;
    question.add(
      [p.x * radius, 4 + p.y * radius, p.z * radius],
      0.17,
      i % 9 === 0 ? WHITE : i % 9 === 4 ? YELLOW : INK,
      random.rotation(0.3),
    );
  }

  const team = new SceneBuilder(
    "agents-team",
    "agents",
    { azimuth: 0.42, elevation: 0.16, halfWidth: 5.9, halfHeight: 4.7, lookAt: 4 },
    order,
  );
  team
    .tag("Supervisor", [0, 5.45, 0], "supervisor")
    .tag("SQL", [-3.9, 7.75, 0], "sql")
    .tag("Documents", [3.9, 7.75, 0], "documents")
    .tag("Web search", [-3.9, 3.05, 0], "web")
    .tag("General", [3.9, 3.05, 0], "general");

  team.group("supervisor");
  for (let i = 0; i < 1000; i++) {
    team.add(
      [((i % 10) - 4.5) * 0.22, 4 + ((Math.floor(i / 10) % 10) - 4.5) * 0.22, (Math.floor(i / 100) - 4.5) * 0.22],
      0.195,
      INK,
    );
  }

  // SQL: a three-disc database.
  team.group("sql");
  for (let disc = 0; disc < 3; disc++) {
    for (let level = 0; level < 2; level++) {
      for (let i = -5; i <= 5; i++) {
        for (let j = -5; j <= 5; j++) {
          const distance = i * i + j * j;
          const isTop = disc === 2 && level === 1;
          if (distance < 27 && (distance > 11 || isTop)) {
            team.add([-3.9 + i * 0.2, 5.55 + disc * 0.62 + level * 0.2, j * 0.2], 0.18, BLUE);
          }
        }
      }
    }
  }

  // Documents: nine sheets, one for each PDF.
  team.group("documents");
  for (let sheet = 0; sheet < 9; sheet++) {
    for (let i = 0; i < 35; i++) {
      team.add(
        [3.9 + ((i % 5) - 2) * 0.3 + (sheet % 2) * 0.09, 5.5 + sheet * 0.19, (Math.floor(i / 5) - 3) * 0.3],
        [0.29, 0.07, 0.29],
        sheet % 3 === 1 ? "#ffe3dc" : WHITE,
      );
    }
  }

  // Web search: a globe.
  team.group("web");
  for (let i = 0; i < 330; i++) {
    const p = spherePoint(i, 330);
    team.add(
      [-3.9 + p.x * 1.15, 1.65 + p.y * 1.15, p.z * 1.15],
      0.17,
      Math.sin(p.angle * 3 + p.y * 5) > 0.1 ? YELLOW : CREAM,
    );
  }

  // General: a speech bubble.
  team.group("general");
  for (let z = 0; z < 2; z++) {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 11; x++) {
        const isCorner = x % 10 === 0 && y % 6 === 0;
        const isDot = z === 1 && y === 3 && (x === 3 || x === 5 || x === 7);
        if (!isCorner) team.add([3.9 + (x - 5) * 0.22, 1.35 + y * 0.22, (z - 0.5) * 0.22], 0.2, isDot ? INK : LILAC);
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    team.add([3.3 + (i % 2) * 0.22 - (i > 2 ? 0.1 : 0), 1.13 - Math.floor(i / 2) * 0.2, 0], 0.19, LILAC);
  }

  // Lines from the supervisor to each specialist. `linkStep` drives the pulse along them.
  const linkStep = new Map<number, number>();
  const links = { sql: [-2.75, 5.7], documents: [2.95, 5.7], web: [-2.8, 2.2], general: [2.65, 2.5] };
  for (const [agent, [x, y]] of Object.entries(links)) {
    team.group(`${agent}-link`);
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13;
      const block = team.add([lerp(Math.sign(x) * 1.05, x, t), lerp(4 + Math.sign(y - 4) * 0.8, y, t), 0], 0.1, INK);
      linkStep.set(block, t);
    }
  }

  const { scene } = team;
  scene.isMoving = ({ highlight }) => highlight !== null;
  scene.animate = (block, pose, { highlight, time }) => {
    const step = linkStep.get(block);
    if (step === undefined || !highlight?.has(scene.groups[block] ?? "")) return;
    const wave = (time * 1.1) % 1.5;
    pose.scale *= 1.25 + Math.max(0, 1 - Math.abs(wave - step) * 5) * 1.4;
  };
  return [question.finish([0, 4, 0], INK), team.finish([0, 4, 0], INK)];
}
