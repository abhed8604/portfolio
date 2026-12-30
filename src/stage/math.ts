export type Vec3 = [number, number, number];
export type Quat = [number, number, number, number];
/** Linear-light RGB, each channel 0 to 1. */
export type LinearColor = [number, number, number];

export const TAU = Math.PI * 2;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const smooth = (t: number) => t * t * (3 - 2 * t);

const linearCache = new Map<string, LinearColor>();

/** Convert "#rrggbb" to linear-light RGB, which is what three.js expects in colour buffers. */
export function linearColor(hex: string): LinearColor {
  let color = linearCache.get(hex);
  if (!color) {
    const [r, g, b] = hexToRgb(hex).map(channelToLinear);
    color = [r, g, b];
    linearCache.set(hex, color);
  }
  return color;
}

export function channelToLinear(value: number) {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function hexToRgb(hex: string): Vec3 {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** Evenly spread directions on a sphere, for building balls out of blocks. */
export function spherePoint(index: number, total: number) {
  const y = 1 - (2 * (index + 0.5)) / total;
  const angle = index * 2.39996;
  const ring = Math.sqrt(1 - y * y);
  return { x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring, angle };
}

export interface Random {
  value(): number;
  range(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  /** The numbers 0 to count - 1 in random order. */
  shuffle(count: number): number[];
  /** A random rotation. `amount` 1 is any angle, 0 is none. */
  rotation(amount?: number): Quat;
}

/** Seeded random numbers, so the blocks land in the same places on every visit. */
export function createRandom(seed: number): Random {
  let state = seed;
  const value = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const range = (min: number, max: number) => min + (max - min) * value();
  return {
    value,
    range,
    pick: (items) => items[Math.floor(value() * items.length)],
    shuffle: (count) => {
      const items = Array.from({ length: count }, (_, i) => i);
      for (let i = count - 1; i > 0; i--) {
        const j = Math.floor(value() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      return items;
    },
    rotation: (amount = 1) => {
      const axis = [range(-1, 1), range(-1, 1), range(-1, 1)];
      const length = Math.hypot(...axis) || 1;
      const half = (range(0, Math.PI) * amount) / 2;
      const s = Math.sin(half) / length;
      return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(half)];
    },
  };
}
