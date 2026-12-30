import { clamp, createRandom, lerp, linearColor, smooth, TAU, type LinearColor, type Vec3 } from "../math";
import { BLUE, INK, WHITE } from "../palette";
import { BLOCK_COUNT, SceneBuilder } from "../scene";
import { stageState } from "../stage-state";

const POST_RED = "#dd2617";
const POST_RED_DARK = "#a8160b";
const GUIDE = "#dcd6e6";

const BOX = { x: 2.2, z: -0.4, radius: 1.3, slotHeight: 4.35 };
const CARD = { columns: 25, rows: 16, cell: 0.165 };

/** Where the postcard floats while it is being written. */
const DESK: Vec3 = [-1.75, 3.35, 1.2];
/** Where it lines up with the slot. */
const SLOT: Vec3 = [BOX.x, BOX.slotHeight, BOX.z + BOX.radius + 0.85];

const MESSAGE_ROWS = [12, 10, 8, 6, 4];
const MESSAGE_COLUMNS = [2, 11];
const ADDRESS_COLUMNS = [14, 22];
const NAME_ROW = 6;
const EMAIL_ROW = 4;

interface Ink {
  block: number;
  /** True when the visitor has filled in enough of the form to show this cell. */
  isShown(): boolean;
  on: LinearColor;
  off: LinearColor;
}

/** An India Post letter box and a postcard that mirrors the contact form. */
export function buildMailbox() {
  const random = createRandom(71);
  const builder = new SceneBuilder(
    "mailbox",
    "contact",
    { azimuth: 0.16, elevation: 0.13, halfWidth: 4.8, halfHeight: 4.1, lookAt: 3.2 },
    random.shuffle(BLOCK_COUNT),
  );

  /* ---------- Letter box ---------- */
  const boxBlocks = new Set<number>();
  const ring = (y: number, radius: number, color: (angle: number) => string, height = 0.24, bulge = 0) => {
    const count = Math.max(4, Math.round((TAU * radius) / 0.24));
    for (let i = 0; i < count; i++) {
      // Angle 0 faces the front.
      let angle = (i / count) * TAU;
      if (angle > Math.PI) angle -= TAU;
      const reach = radius + (Math.abs(angle) < 0.75 ? bulge : 0);
      const block = builder.add(
        [BOX.x + Math.sin(angle) * reach, y, BOX.z + Math.cos(angle) * reach],
        [0.24, height * 0.97, 0.24],
        color(angle),
        [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
      );
      boxBlocks.add(block);
    }
  };

  for (let level = 0; level < 3; level++) ring(0.12 + level * 0.24, BOX.radius + 0.16, () => INK);
  for (let level = 0; level < 18; level++) {
    const y = 0.84 + level * 0.24;
    const isSlot = Math.abs(y - BOX.slotHeight) < 0.13;
    const isHood = Math.abs(y - BOX.slotHeight - 0.24) < 0.13;
    const plateRow = Math.round((y - 2.28) / 0.24); // 0 to 4 on the notice plate
    ring(
      y,
      BOX.radius,
      (angle) => {
        const distance = Math.abs(angle);
        if (isSlot && distance < 0.72) return INK;
        if (isHood && distance < 0.75) return POST_RED_DARK;
        if (plateRow >= 0 && plateRow <= 4 && distance < 0.5) {
          return plateRow % 2 === 1 && distance < 0.4 ? INK : WHITE;
        }
        return POST_RED;
      },
      0.24,
      isHood ? 0.16 : 0,
    );
  }
  ring(5.22, BOX.radius + 0.22, () => POST_RED_DARK);
  ring(5.44, BOX.radius + 0.22, () => POST_RED);
  for (const [radius, y] of [[1.28, 5.62], [1.04, 5.78], [0.78, 5.9], [0.5, 5.99], [0.2, 6.04]]) {
    ring(y, radius, () => POST_RED);
  }

  /* ---------- Paving ---------- */
  for (let i = -9; i <= 9; i++) {
    for (let j = -5; j <= 5; j++) {
      if ((i / 9.4) ** 2 + (j / 5.4) ** 2 > 1) continue;
      builder.add([0.3 + i * 0.46, 0.02, 0.4 + j * 0.46], [0.43, 0.05, 0.43], (i + j) % 2 === 0 ? "#ffd467" : "#ffcb48");
    }
  }

  /* ---------- Postcard ---------- */
  const cardOffset = new Map<number, [x: number, y: number]>();
  const inks: Ink[] = [];
  const within = (x: number, [from, to]: number[]) => x >= from && x <= to;
  const progress = (x: number, [from, to]: number[]) => (x - from + 1) / (to - from + 1);

  for (let row = 0; row < CARD.rows; row++) {
    for (let column = 0; column < CARD.columns; column++) {
      const isBorder = row === 0 || column === 0 || row === CARD.rows - 1 || column === CARD.columns - 1;
      let color = WHITE;
      let ink: Omit<Ink, "block"> | undefined;
      const guide = (on: string, isShown: () => boolean) => {
        color = GUIDE;
        ink = { on: linearColor(on), off: linearColor(GUIDE), isShown };
      };

      if (isBorder) {
        color = [POST_RED, WHITE, BLUE, WHITE][Math.floor((row + column) / 2) % 4];
      } else if (MESSAGE_ROWS.includes(row) && within(column, MESSAGE_COLUMNS)) {
        const share = (MESSAGE_ROWS.indexOf(row) + progress(column, MESSAGE_COLUMNS)) / MESSAGE_ROWS.length;
        guide(INK, () => stageState.draft.message >= share - 1e-6);
      } else if (row === NAME_ROW && within(column, ADDRESS_COLUMNS)) {
        guide(INK, () => stageState.draft.name >= progress(column, ADDRESS_COLUMNS) - 1e-6);
      } else if (row === EMAIL_ROW && within(column, ADDRESS_COLUMNS)) {
        guide(INK, () => stageState.draft.email >= progress(column, ADDRESS_COLUMNS) - 1e-6);
      } else if (row >= 9 && row <= 13 && column >= 19 && column <= 22) {
        const isPicture = row > 9 && row < 13 && column > 19 && column < 22;
        guide(isPicture ? "#ffd23f" : BLUE, () => stageState.draft.ready);
      }

      const block = builder.add([0, 0, 0], [CARD.cell * 0.96, CARD.cell * 0.96, 0.09], color);
      cardOffset.set(block, [(column - (CARD.columns - 1) / 2) * CARD.cell, (row - (CARD.rows - 1) / 2) * CARD.cell]);
      if (ink) inks.push({ block, ...ink });
    }
  }

  /* ---------- Posting it ---------- */
  const scene = builder.finish([BOX.x, 1, BOX.z], POST_RED);
  let arrival = 1; // 0 above the page, 1 on the desk
  let approach = 0; // 0 on the desk, 1 lined up with the slot
  let delivery = 0; // 0 at the slot, 1 inside the box
  let sinceDelivery = Infinity;
  const card = { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, scale: 1 };
  let squash = 1;

  scene.isMoving = () => true;
  scene.update = ({ time, delta }) => {
    const { mail } = stageState;
    if (mail === "writing" && delivery > 0) {
      // A fresh card for the next message.
      arrival = approach = delivery = 0;
      sinceDelivery = Infinity;
    }
    arrival = clamp(arrival + delta / 0.7);
    approach = clamp(approach + (mail === "writing" ? -delta / 0.7 : delta / 0.9));
    if (mail === "sent" && approach === 1 && delivery < 1) {
      delivery = clamp(delivery + delta / 0.5);
      if (delivery === 1) sinceDelivery = 0;
    } else if (delivery === 1) {
      sinceDelivery += delta;
    }

    const a = smooth(approach);
    const d = smooth(delivery);
    const bob = Math.sin(time * 1.3) * 0.09 * (1 - d);
    card.x = lerp(DESK[0], SLOT[0], a);
    card.y = lerp(DESK[1], SLOT[1], a) + Math.sin(a * Math.PI) * 0.8 + bob * (1 - a * 0.7) + (1 - smooth(arrival)) * 6;
    card.z = lerp(DESK[2], SLOT[2], a) - d * 1.7;
    // It tips flat so it can slide through the slot.
    card.pitch = -a * (Math.PI / 2) + (1 - a) * (Math.sin(time * 0.9) * 0.05 - 0.04);
    card.yaw = (1 - a) * (0.2 + Math.sin(time * 0.7) * 0.05);
    card.scale = delivery === 1 ? 0 : lerp(1, 0.42, a);

    squash = sinceDelivery < 1.2 ? 1 - Math.sin(sinceDelivery * 16) * 0.05 * Math.exp(-sinceDelivery * 4) : 1;

    const speed = 1 - Math.exp(-delta * 14);
    for (const { block, isShown, on, off } of inks) {
      const target = isShown() ? on : off;
      for (let channel = 0; channel < 3; channel++) {
        const index = block * 3 + channel;
        scene.colors[index] += (target[channel] - scene.colors[index]) * speed;
      }
    }
  };

  scene.animate = (block, pose) => {
    const offset = cardOffset.get(block);
    if (offset) {
      const [x, y] = offset;
      const [cosPitch, sinPitch] = [Math.cos(card.pitch), Math.sin(card.pitch)];
      const [cosYaw, sinYaw] = [Math.cos(card.yaw), Math.sin(card.yaw)];
      const lift = y * cosPitch * card.scale;
      const depth = y * sinPitch * card.scale;
      const across = x * card.scale;
      pose.x = card.x + across * cosYaw + depth * sinYaw;
      pose.y = card.y + lift;
      pose.z = card.z - across * sinYaw + depth * cosYaw;
      const [sp, cp] = [Math.sin(card.pitch / 2), Math.cos(card.pitch / 2)];
      const [sy, cy] = [Math.sin(card.yaw / 2), Math.cos(card.yaw / 2)];
      pose.qx = cy * sp;
      pose.qy = sy * cp;
      pose.qz = -sy * sp;
      pose.qw = cy * cp;
      pose.scale = card.scale;
    } else if (squash !== 1 && boxBlocks.has(block)) {
      pose.y *= squash;
      pose.x = BOX.x + (pose.x - BOX.x) * (2 - squash);
      pose.z = BOX.z + (pose.z - BOX.z) * (2 - squash);
    }
  };
  return scene;
}
