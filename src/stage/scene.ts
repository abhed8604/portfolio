import { linearColor, type Quat, type Vec3 } from "./math";

/** Every scene is built from the same set of blocks. */
export const BLOCK_COUNT = 2500;

/** How the camera frames a scene. */
export interface View {
  /** Camera angle around the scene, in radians. */
  azimuth: number;
  /** Camera angle above the ground, in radians. */
  elevation: number;
  /** Half the width and height that must fit on screen, in scene units. */
  halfWidth: number;
  halfHeight: number;
  /** Height the camera looks at. */
  lookAt: number;
  /** How far below the middle the scene sits on wide screens, as a fraction of the height. */
  drop?: number;
}

export interface Tag {
  text: string;
  at: Vec3;
  /** Tags in a group hide when a different group is highlighted. */
  group?: string;
}

/** Position, rotation and scale of one block at one moment. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  scale: number;
}

export interface Frame {
  /** Seconds since the stage started. */
  time: number;
  /** Seconds since the last frame. */
  delta: number;
  /** Block groups the visitor has asked to see, or null for all of them. */
  highlight: ReadonlySet<string> | null;
}

export interface Scene {
  id: string;
  chapter: string;
  view: View;
  tags: Tag[];
  positions: Float32Array;
  sizes: Float32Array;
  rotations: Float32Array;
  colors: Float32Array;
  groups: (string | undefined)[];
  /** Advance the scene's own animation, once per frame. */
  update?(frame: Frame): void;
  /** Move a single block away from its resting pose. */
  animate?(block: number, pose: Pose, frame: Frame): void;
  /** True while the scene needs new frames even when nobody is scrolling. */
  isMoving?(frame: Frame): boolean;
}

const NO_ROTATION: Quat = [0, 0, 0, 1];

/** Fills a scene one block at a time. */
export class SceneBuilder {
  readonly scene: Scene;
  private used = 0;
  private currentGroup: string | undefined;

  /**
   * @param order Which block to use next. Scenes that share an order hand each
   *   block to the matching spot in the next scene, so transitions look intended.
   */
  constructor(
    id: string,
    chapter: string,
    view: View,
    private readonly order: number[],
  ) {
    this.scene = {
      id,
      chapter,
      view,
      tags: [],
      positions: new Float32Array(BLOCK_COUNT * 3),
      sizes: new Float32Array(BLOCK_COUNT * 3),
      rotations: new Float32Array(BLOCK_COUNT * 4),
      colors: new Float32Array(BLOCK_COUNT * 3),
      groups: new Array(BLOCK_COUNT),
    };
  }

  get isFull() {
    return this.used >= BLOCK_COUNT;
  }

  tag(text: string, at: Vec3, group?: string) {
    this.scene.tags.push({ text, at, group });
    return this;
  }

  /** Blocks added after this call belong to the named group. */
  group(name: string | undefined) {
    this.currentGroup = name;
    return this;
  }

  /** Adds a block and returns its index, or -1 when every block is in use. */
  add(position: Vec3, size: number | Vec3, color: string, rotation: Quat = NO_ROTATION) {
    if (this.isFull) return -1;
    const block = this.order[this.used++];
    const dimensions = typeof size === "number" ? [size, size, size] : size;
    this.scene.positions.set(position, block * 3);
    this.scene.sizes.set(dimensions, block * 3);
    this.scene.colors.set(linearColor(color), block * 3);
    this.scene.rotations.set(rotation, block * 4);
    this.scene.groups[block] = this.currentGroup;
    return block;
  }

  /** Shrinks the unused blocks out of sight at the given point. */
  finish(restingPoint: Vec3, color: string) {
    this.group(undefined);
    while (!this.isFull) this.add(restingPoint, 0.001, color);
    return this.scene;
  }
}
