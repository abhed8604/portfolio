import {
  BoxGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene as World,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { clamp, createRandom, lerp, smooth } from "./math";
import { INK } from "./palette";
import { BLOCK_COUNT, type Frame, type Pose, type Scene, type View } from "./scene";
import { buildScenes } from "./scenes";
import { onStageChange } from "./stage-state";
import { linearGround, luminance, type Timeline } from "./timeline";

/** Below this width the blocks sit above the text instead of beside it. Matches the CSS. */
const WIDE_LAYOUT = 860;
const INTRO_SECONDS = 1.9;
/** How far above their places the blocks start when the page loads. */
const DROP_HEIGHT = 13;
const PUSH_RADIUS = 1.1;
/** Height of the fixed page header on narrow screens. */
const HEADER_HEIGHT = 70;
/** How far blocks outside the highlighted group fade into the background. */
const FADE = 0.84;

interface TagElement {
  element: HTMLElement;
  scene: number;
  group?: string;
  at: Vector3;
  width: number;
  opacity: number;
}

/** The space a scene has above the text on narrow screens, as fractions of the canvas height. */
interface Room {
  size: number;
  centre: number;
}

const DEFAULT_ROOM: Room = { size: 0.46, centre: 0.285 };

const createPose = (): Pose => ({ x: 0, y: 0, z: 0, qx: 0, qy: 0, qz: 0, qw: 1, scale: 1 });

/** A unit cube with softened edges, so the light catches every block. */
function createBlockGeometry() {
  const geometry = new BoxGeometry(1, 1, 1, 3, 3, 3);
  const { position, normal } = geometry.attributes;
  const radius = 0.09;
  const core = 0.5 - radius;
  for (let i = 0; i < position.count; i++) {
    const vertex = [position.getX(i), position.getY(i), position.getZ(i)].map(
      (v) => Math.sign(v) * (Math.abs(v) > 0.4 ? 0.5 : core),
    );
    const inner = vertex.map((v) => clamp(v, -core, core));
    const outward = vertex.map((v, axis) => v - inner[axis]);
    const length = Math.hypot(...outward) || 1;
    const [x, y, z] = inner.map((v, axis) => v + (outward[axis] / length) * radius);
    position.setXYZ(i, x, y, z);
    normal.setXYZ(i, outward[0] / length, outward[1] / length, outward[2] / length);
  }
  return geometry;
}

/**
 * Draws the blocks behind the page. Returns a function that removes everything,
 * or null when the browser cannot do WebGL (the page still works without it).
 */
export function startStage(container: HTMLElement, tagLayer: HTMLElement, timeline: Timeline) {
  const canvas = document.createElement("canvas");
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  container.append(canvas);

  const cleanup = new AbortController();
  const { signal } = cleanup;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = buildScenes();

  /* ---------- World ---------- */
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const world = new World();
  const camera = new PerspectiveCamera(28, 1, 0.5, 120);
  // Light bouncing off the floor takes the colour of the page, so the blocks sit in it.
  const sky = new HemisphereLight(0xffffff, 0xffffff, 2.1);
  world.add(sky);

  const sun = new DirectionalLight(0xfff6e6, 3.1);
  sun.position.set(-7, 15, 9);
  sun.castShadow = true;
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 2, far: 36 });
  world.add(sun);

  const floorMaterial = new ShadowMaterial({ color: INK });
  const floor = new Mesh(new PlaneGeometry(60, 60), floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  world.add(floor);

  const blocks = new InstancedMesh(
    createBlockGeometry(),
    new MeshStandardMaterial({ roughness: 0.5, metalness: 0 }),
    BLOCK_COUNT,
  );
  const instanceColor = new InstancedBufferAttribute(new Float32Array(BLOCK_COUNT * 3), 3);
  instanceColor.setUsage(DynamicDrawUsage);
  blocks.instanceColor = instanceColor;
  blocks.instanceMatrix.setUsage(DynamicDrawUsage);
  blocks.castShadow = true;
  blocks.receiveShadow = true;
  blocks.frustumCulled = false;
  world.add(blocks);
  const matrices = blocks.instanceMatrix.array as Float32Array;
  const colors = instanceColor.array as Float32Array;

  /* ---------- Per-block variation ---------- */
  const random = createRandom(101);
  const delay = Float32Array.from({ length: BLOCK_COUNT }, () => random.value());
  const detour = Float32Array.from({ length: BLOCK_COUNT * 3 }, () => random.range(-1, 1));
  const push = new Float32Array(BLOCK_COUNT);
  const presence = new Float32Array(BLOCK_COUNT).fill(1);

  /* ---------- Labels ---------- */
  const tags: TagElement[] = scenes.flatMap((scene, index) =>
    scene.tags.map(({ text, at, group }) => {
      const element = document.createElement("span");
      element.textContent = text;
      tagLayer.append(element);
      return { element, scene: index, group, at: new Vector3(...at), width: 0, opacity: 0 };
    }),
  );
  const measureTags = () => tags.forEach((tag) => (tag.width = tag.element.offsetWidth));

  /* ---------- Pointer ---------- */
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0, isNear: false };
  const pointerPosition = new Vector2();
  const raycaster = new Raycaster();
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    window.addEventListener(
      "pointermove",
      (event) => {
        pointer.x = (event.clientX / width) * 2 - 1;
        pointer.y = (event.clientY / height) * 2 - 1;
        pointer.isNear = true;
        wake();
      },
      { passive: true, signal },
    );
    document.documentElement.addEventListener("pointerleave", () => (pointer.isNear = false), { signal });
  }

  /* ---------- Drawing ---------- */
  let width = 1;
  let height = 1;
  let isWide = true;
  let rooms: Room[] = scenes.map(() => DEFAULT_ROOM);
  let current: number | null = null;
  let previousTime = 0;
  let time = 0;
  let intro = 0;
  let isRunning = false;
  let animationFrame = 0;
  const poseA = createPose();
  const poseB = createPose();
  const lookAt = new Vector3();
  const projected = new Vector3();

  function readPose(scene: Scene, block: number, pose: Pose, frame: Frame) {
    const p = block * 3;
    const q = block * 4;
    pose.x = scene.positions[p];
    pose.y = scene.positions[p + 1];
    pose.z = scene.positions[p + 2];
    pose.qx = scene.rotations[q];
    pose.qy = scene.rotations[q + 1];
    pose.qz = scene.rotations[q + 2];
    pose.qw = scene.rotations[q + 3];
    pose.scale = 1;
    scene.animate?.(block, pose, frame);
  }

  /** Finds the gap between the header and each chapter's text, so no scene is hidden behind it. */
  function measureRooms() {
    rooms = scenes.map(({ chapter }) => {
      const panel = document.getElementById(chapter)?.querySelector<HTMLElement>("[data-panel]");
      if (isWide || !panel) return DEFAULT_ROOM;
      // The opening blocks may cover the foot of the name, but not all of it.
      const name = document.getElementById(chapter)?.querySelector<HTMLElement>("[data-behind]");
      const top = name ? name.offsetTop + name.offsetHeight * 0.8 : HEADER_HEIGHT;
      const bottom = Math.max(panel.offsetTop + 14, top + 120);
      return { size: (bottom - top) / height, centre: (bottom + top) / 2 / height };
    });
  }

  function placeCamera(index: number, nextIndex: number, t: number) {
    const [from, to] = [scenes[index].view, scenes[nextIndex].view];
    const mix = (key: keyof View) => lerp(from[key] ?? 0, to[key] ?? 0, t);
    const roomSize = lerp(rooms[index].size, rooms[nextIndex].size, t);
    const roomCentre = lerp(rooms[index].centre, rooms[nextIndex].centre, t);
    const fitWidth = isWide ? 0.48 : 0.94;
    const fitHeight = isWide ? 0.8 : roomSize;
    const tangent = Math.tan((camera.fov * Math.PI) / 360);
    const distance = Math.max(
      mix("halfHeight") / (tangent * fitHeight),
      mix("halfWidth") / (((tangent * width) / height) * fitWidth),
    );
    const azimuth = mix("azimuth") + pointer.easedX * 0.12;
    const elevation = Math.max(0.03, mix("elevation") + pointer.easedY * 0.05);
    lookAt.set(0, mix("lookAt"), 0);
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      lookAt.y + Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    camera.lookAt(lookAt);
    camera.aspect = width / height;
    // Slide the picture beside the text on wide screens, above it on narrow ones.
    camera.setViewOffset(
      width,
      height,
      isWide ? -width * 0.225 : 0,
      height * (isWide ? -mix("drop") : 0.5 - roomCentre),
      width,
      height,
    );
    camera.updateMatrixWorld();
  }

  /** Draws scene number `position` and returns true if the picture is still changing. */
  function draw(position: number, frame: Frame, ground: readonly number[]) {
    const index = Math.min(Math.floor(position), scenes.length - 1);
    const from = scenes[index];
    const nextIndex = Math.min(index + 1, scenes.length - 1);
    const to = scenes[nextIndex];
    const t = position - index;
    const isBetween = t > 0.0001;
    let isChanging = Boolean(from.isMoving?.(frame) || (isBetween && to.isMoving?.(frame)));
    from.update?.(frame);
    if (isBetween) to.update?.(frame);

    placeCamera(index, nextIndex, smooth(t));

    let origin: Vector3 | undefined;
    let direction: Vector3 | undefined;
    if (pointer.isNear) {
      raycaster.setFromCamera(pointerPosition.set(pointer.x, -pointer.y), camera);
      ({ origin, direction } = raycaster.ray);
    }

    // Blocks scatter widely between chapters and take a short hop inside one.
    const scatter = from.chapter === to.chapter ? 0.5 : 1.5;
    const nearest = t < 0.5 ? from : to;
    const presenceSpeed = 1 - Math.exp(-frame.delta * 9);

    for (let block = 0; block < BLOCK_COUNT; block++) {
      const p = block * 3;
      const m = block * 16;
      const u = isBetween ? smooth(clamp(t * 1.45 - delay[block] * 0.45)) : 0;

      readPose(from, block, poseA, frame);
      let { x, y, z, qx, qy, qz, qw, scale } = poseA;
      if (isBetween) {
        readPose(to, block, poseB, frame);
        const arc = Math.sin(u * Math.PI) * scatter;
        x = lerp(x, poseB.x, u) + detour[p] * arc;
        y = lerp(y, poseB.y, u) + (detour[p + 1] * 0.6 + 0.7) * arc;
        z = lerp(z, poseB.z, u) + detour[p + 2] * arc;
        const sign = qx * poseB.qx + qy * poseB.qy + qz * poseB.qz + qw * poseB.qw < 0 ? -1 : 1;
        qx = lerp(qx, poseB.qx * sign, u);
        qy = lerp(qy, poseB.qy * sign, u);
        qz = lerp(qz, poseB.qz * sign, u);
        qw = lerp(qw, poseB.qw * sign, u);
        scale = lerp(scale, poseB.scale, u);
      }

      // On load the blocks fall into the scene.
      if (intro < 1) {
        const fall = clamp(intro * 1.7 - delay[block] * 0.7);
        y += (1 - fall) ** 3 * DROP_HEIGHT;
        scale *= Math.min(1, fall * 6);
      }

      // The pointer nudges nearby blocks out of its way.
      if (origin && direction) {
        const [vx, vy, vz] = [x - origin.x, y - origin.y, z - origin.z];
        const along = vx * direction.x + vy * direction.y + vz * direction.z;
        const dx = vx - direction.x * along;
        const dy = vy - direction.y * along;
        const dz = vz - direction.z * along;
        const distance = Math.hypot(dx, dy, dz) || 1;
        push[block] += (Math.max(0, 1 - distance / PUSH_RADIUS) - push[block]) * 0.14;
        if (push[block] > 0.002) {
          const shove = (push[block] * 0.75) / distance;
          x += dx * shove;
          y += Math.max(dy * shove, 0.1 - y);
          z += dz * shove;
          isChanging = true;
        }
      } else {
        push[block] = 0;
      }
      y = Math.max(y, 0.02);

      const length = 1 / (Math.hypot(qx, qy, qz, qw) || 1);
      qx *= length;
      qy *= length;
      qz *= length;
      qw *= length;
      const sx = lerp(from.sizes[p], to.sizes[p], u) * scale;
      const sy = lerp(from.sizes[p + 1], to.sizes[p + 1], u) * scale;
      const sz = lerp(from.sizes[p + 2], to.sizes[p + 2], u) * scale;

      matrices[m] = (1 - 2 * (qy * qy + qz * qz)) * sx;
      matrices[m + 1] = 2 * (qx * qy + qw * qz) * sx;
      matrices[m + 2] = 2 * (qx * qz - qw * qy) * sx;
      matrices[m + 4] = 2 * (qx * qy - qw * qz) * sy;
      matrices[m + 5] = (1 - 2 * (qx * qx + qz * qz)) * sy;
      matrices[m + 6] = 2 * (qy * qz + qw * qx) * sy;
      matrices[m + 8] = 2 * (qx * qz + qw * qy) * sz;
      matrices[m + 9] = 2 * (qy * qz - qw * qx) * sz;
      matrices[m + 10] = (1 - 2 * (qx * qx + qy * qy)) * sz;
      matrices[m + 12] = x;
      matrices[m + 13] = y;
      matrices[m + 14] = z;
      matrices[m + 15] = 1;

      const group = nearest.groups[block];
      const isLit = !frame.highlight || (group !== undefined && frame.highlight.has(group));
      const gap = (isLit ? 1 : 0) - presence[block];
      if (Math.abs(gap) > 0.004) {
        presence[block] += gap * presenceSpeed;
        isChanging = true;
      }
      const faded = (1 - presence[block]) * FADE;
      for (let channel = 0; channel < 3; channel++) {
        const color = lerp(from.colors[p + channel], to.colors[p + channel], u);
        colors[p + channel] = lerp(color, ground[channel], faded);
      }
    }
    blocks.instanceMatrix.needsUpdate = true;
    instanceColor.needsUpdate = true;

    for (const tag of tags) {
      const isHidden = frame.highlight && tag.group && !frame.highlight.has(tag.group);
      const opacity = isHidden || intro < 1 ? 0 : clamp(1 - Math.abs(position - tag.scene) * 5);
      if (opacity === 0 && tag.opacity === 0) continue;
      tag.opacity = opacity;
      projected.copy(tag.at).project(camera);
      const left = clamp(((projected.x + 1) / 2) * width - tag.width / 2, 6, width - tag.width - 6);
      const top = ((1 - projected.y) / 2) * height - 14;
      tag.element.style.opacity = String(opacity);
      tag.element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    }

    renderer.render(world, camera);
    return isChanging;
  }

  function render(now: number) {
    const isCalm = reducedMotion.matches;
    // With reduced motion each change is drawn once, already finished.
    const delta = isCalm ? 10 : Math.min(0.05, (now - previousTime) / 1000 || 0.016);
    previousTime = now;

    const point = timeline.at(window.scrollY);
    const target = point.scene;
    const goal = isCalm ? Math.round(target) : target;
    if (current === null || isCalm) current = goal;
    else current += (goal - current) * (1 - Math.exp(-delta * 7));
    if (Math.abs(goal - current) < 0.0004) current = goal;

    if (isCalm) {
      intro = 1;
    } else {
      time += delta;
      intro = clamp(intro + delta / INTRO_SECONDS);
      pointer.easedX += (pointer.x - pointer.easedX) * 0.06;
      pointer.easedY += (pointer.y - pointer.easedY) * 0.06;
    }

    timeline.paint(point.ground);
    const ground = linearGround(point.ground);
    sky.groundColor.setRGB(lerp(ground[0], 1, 0.3), lerp(ground[1], 1, 0.3), lerp(ground[2], 1, 0.3));
    // A shadow needs to be stronger to show on a dark floor.
    floorMaterial.opacity = lerp(0.5, 0.2, clamp(luminance(point.ground) * 4));
    const isChanging = draw(current, { time, delta, highlight: point.highlight }, ground);
    const isPointerSettling = Math.hypot(pointer.x - pointer.easedX, pointer.y - pointer.easedY) > 0.002;

    // Stop asking for frames once nothing moves, to spare the visitor's battery.
    if (!isCalm && (isChanging || isPointerSettling || current !== goal || intro < 1)) {
      animationFrame = requestAnimationFrame(render);
    } else {
      isRunning = false;
    }
  }

  function wake() {
    if (isRunning) return;
    isRunning = true;
    previousTime = performance.now();
    animationFrame = requestAnimationFrame(render);
  }

  function fit() {
    timeline.measure();
    const { clientWidth, clientHeight } = container;
    if (clientWidth !== width || clientHeight !== height) {
      width = clientWidth;
      height = clientHeight;
      isWide = width >= WIDE_LAYOUT;
      const shadowSize = isWide ? 2048 : 1024;
      if (sun.shadow.mapSize.width !== shadowSize) {
        sun.shadow.mapSize.set(shadowSize, shadowSize);
        sun.shadow.map?.dispose();
        sun.shadow.map = null;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isWide ? 1.75 : 1.5));
      renderer.setSize(width, height, false);
    }
    measureRooms();
    measureTags();
    wake();
  }

  window.addEventListener("scroll", wake, { passive: true, signal });
  window.addEventListener("resize", fit, { signal });
  reducedMotion.addEventListener("change", wake, { signal });
  const unsubscribe = onStageChange(wake);
  const resizeObserver = new ResizeObserver(fit);
  resizeObserver.observe(document.body);
  document.fonts?.ready.then(() => {
    if (!signal.aborted) fit();
  });
  fit();

  return () => {
    cleanup.abort();
    unsubscribe();
    resizeObserver.disconnect();
    cancelAnimationFrame(animationFrame);
    blocks.geometry.dispose();
    blocks.material.dispose();
    blocks.dispose();
    floor.geometry.dispose();
    floorMaterial.dispose();
    sun.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    tags.forEach((tag) => tag.element.remove());
  };
}
