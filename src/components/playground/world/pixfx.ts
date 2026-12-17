import * as THREE from "three";
import { hex } from "./pixelfx/color.js";
import { Rng } from "./pixelfx/math.js";
import { Painter } from "./pixelfx/painter.js";
import { Lights, P, Particles, PF, sparkle } from "./pixelfx/sim.js";

/*
 * The pixel effects layer. Fire, sparks, smoke, splashes, glints and glows
 * are drawn the way pixelfx (github.com/patch-gg/pixelfx, MIT) draws them:
 * into two buffers at the render's own resolution, `color` for pixels and
 * `light` for additive glow, with particles simulated at 120 Hz. The
 * pipeline lays both over the 3D render after grading, so every effect
 * lands on the same pixel grid as the island and hot things really glow.
 *
 * Each emitter hangs off a point in the 3D scene and draws in screen pixels
 * around it, so a fire stays on its logs while the island turns.
 */

export { P, PF, sparkle, hex };
export type { Painter, Particles, Rng };

/** Particles here run at a fraction of pixelfx's gravity: our pixels are about a quarter of its scale. */
const GRAVITY = 420;

type Frame = { w: number; h: number; ox: number; oy: number; color: Uint32Array; light: Uint32Array };

export type EmitterOptions = {
  /** What it hangs off, and where on it (in that object's local space). */
  on: THREE.Object3D;
  offset?: THREE.Vector3 | [number, number, number];
  /** SPARK and EMBER colours, hot to cool. */
  sparks?: string[];
  /** Screen y (px below the anchor) that sparks and grit bounce on. */
  ground?: number;
  seed?: number;
  /** Hide it while something solid is between it and the camera. */
  occlude?: boolean;
  /** Per-step logic, on the fixed 120 Hz clock. */
  tick?: (e: Emitter, dt: number) => void;
  /** Extra drawing, in screen px around the anchor (after the particles). */
  draw?: (p: Painter, e: Emitter) => void;
  /** Drawn before the particles: pools of light, coals. */
  drawBack?: (p: Painter, e: Emitter) => void;
  /** A burst: removed once its particles and lights are gone and it is at least this old. */
  burst?: number;
};

export class Emitter {
  readonly ps: Particles;
  readonly lights = new Lights();
  readonly R: Rng;
  /** Screen position of the anchor, in render pixels. */
  sx = 0;
  sy = 0;
  /** 0 hidden … 1 shown; eased by occlusion. */
  vis = 1;
  t = 0;
  readonly offset: THREE.Vector3;
  private seen = 1;

  constructor(readonly o: EmitterOptions) {
    this.R = new Rng(o.seed ?? Math.floor(Math.random() * 1e9));
    const ground = o.ground ?? Infinity;
    this.ps = new Particles({ rng: this.R, gravity: GRAVITY, ground: () => ground, ...(o.sparks ? { sparks: o.sparks } : {}) });
    this.offset = Array.isArray(o.offset) ? new THREE.Vector3(...o.offset) : (o.offset?.clone() ?? new THREE.Vector3());
  }

  /** Shorthand for ps.spawn with this emitter's rng-friendly defaults. */
  spawn(kind: number, x: number, y: number, vx: number, vy: number, life: number, col: string | number = "#ffffff", size = 1, delay = 0, flag = 0) {
    this.ps.spawn(kind, x, y, vx, vy, life, typeof col === "string" ? hex(col) : col, size, delay, flag);
  }

  get done() {
    return this.o.burst !== undefined && this.t >= this.o.burst && this.ps.count === 0 && this.lights.list.length === 0;
  }

  /** @internal */
  setSeen(seen: boolean, dt: number) {
    this.seen = seen ? 1 : 0;
    this.vis += (this.seen - this.vis) * Math.min(1, dt * 10);
  }
}

export class PixelFx {
  private frame: Frame = { w: 1, h: 1, ox: 0, oy: 0, color: new Uint32Array(1), light: new Uint32Array(1) };
  private painter = new Painter(this.frame);
  readonly colorTex: THREE.DataTexture;
  readonly lightTex: THREE.DataTexture;
  private emitters: Emitter[] = [];
  private v = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private occludeIn = 0;
  /** Light buffer strength: glows read stronger in the dark. */
  lightK = 1;
  /** World units per render pixel, kept up to date by the engine. */
  unit = 0.05;

  constructor() {
    this.colorTex = PixelFx.texture(this.frame.color, 1, 1);
    this.lightTex = PixelFx.texture(this.frame.light, 1, 1);
    this.ray.layers.set(0);
  }

  private static texture(buf: Uint32Array, w: number, h: number) {
    const t = new THREE.DataTexture(new Uint8Array(buf.buffer), w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.magFilter = t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.flipY = false;
    t.needsUpdate = true;
    return t;
  }

  setSize(w: number, h: number) {
    if (w === this.frame.w && h === this.frame.h) return;
    this.frame = { w, h, ox: 0, oy: 0, color: new Uint32Array(w * h), light: new Uint32Array(w * h) };
    this.painter = new Painter(this.frame);
    for (const [tex, buf] of [
      [this.colorTex, this.frame.color],
      [this.lightTex, this.frame.light],
    ] as const) {
      tex.image = { data: new Uint8Array(buf.buffer), width: w, height: h };
      tex.dispose();
      tex.needsUpdate = true;
    }
  }

  add(o: EmitterOptions) {
    const e = new Emitter(o);
    this.emitters.push(e);
    return e;
  }

  /** A one-off effect at a point in world space: `setup` spawns its particles. */
  burst(point: THREE.Vector3, setup: (e: Emitter) => void, o: Omit<EmitterOptions, "on" | "offset" | "burst"> & { hold?: number } = {}) {
    const anchor = new THREE.Object3D();
    anchor.position.copy(point);
    anchor.updateMatrixWorld();
    const e = this.add({ ...o, on: anchor, burst: o.hold ?? 0.1 });
    setup(e);
    return e;
  }

  remove(e: Emitter) {
    const i = this.emitters.indexOf(e);
    if (i >= 0) this.emitters.splice(i, 1);
  }

  /** Steps every emitter on a fixed 120 Hz clock, like pixelfx's createFx. */
  update(dt: number) {
    const n = Math.max(1, Math.ceil(dt * 120 - 1e-9));
    const h = dt / n;
    for (let i = this.emitters.length - 1; i >= 0; i--) {
      const e = this.emitters[i];
      for (let k = 0; k < n; k++) {
        e.t += h;
        e.o.tick?.(e, h);
        e.ps.update(h);
        e.lights.update(h);
      }
      if (e.done) this.emitters.splice(i, 1);
    }
  }

  /** Screen position (render px) of a point in an object's local space. */
  project(obj: THREE.Object3D, local: THREE.Vector3, camera: THREE.Camera, out = { x: 0, y: 0, z: 0 }) {
    const v = this.v.copy(local).applyMatrix4(obj.matrixWorld).project(camera);
    out.x = (v.x * 0.5 + 0.5) * this.frame.w;
    out.y = (0.5 - v.y * 0.5) * this.frame.h;
    out.z = v.z;
    return out;
  }

  /** Draws every emitter into the buffers and hands them to the GPU. */
  render(camera: THREE.Camera, blockers: THREE.Object3D[], dt: number) {
    const f = this.frame;
    f.color.fill(0);
    f.light.fill(0);
    const p = this.painter;
    const pos = { x: 0, y: 0, z: 0 };

    this.occludeIn -= dt;
    const checkOcclusion = this.occludeIn <= 0;
    if (checkOcclusion) this.occludeIn = 0.2;

    for (const e of this.emitters) {
      this.project(e.o.on, e.offset, camera, pos);
      e.sx = pos.x;
      e.sy = pos.y;
      if (e.o.occlude && checkOcclusion) e.setSeen(this.visible(e, camera, blockers), 0.2);
      else if (!e.o.occlude) e.vis = 1;
      if (e.vis < 0.02) continue;

      p.reset();
      p.place(e.sx, e.sy);
      p.fade = e.vis;
      p.lightK = this.lightK;
      e.o.drawBack?.(p, e);
      e.ps.draw(p, "back");
      e.ps.draw(p, "front");
      e.lights.draw(p);
      e.o.draw?.(p, e);
    }
    this.colorTex.needsUpdate = true;
    this.lightTex.needsUpdate = true;
  }

  private visible(e: Emitter, camera: THREE.Camera, blockers: THREE.Object3D[]) {
    const world = this.v.copy(e.offset).applyMatrix4(e.o.on.matrixWorld);
    const ndc = world.clone().project(camera);
    this.ray.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), camera);
    const target = this.ray.ray.origin.distanceTo(world);
    const hit = this.ray.intersectObjects(blockers, false).find((h) => h.object.visible);
    return !hit || hit.distance > target - 0.5;
  }

  dispose() {
    this.emitters.length = 0;
    this.colorTex.dispose();
    this.lightTex.dispose();
  }
}

/* --------------------------------------------------------- shared looks */

/** Fresh water: white crest, pale blue, deep blue. */
export const WATER = ["#ffffff", "#d9f3ff", "#93d3f2", "#4b8fbf"];
/** Electric arc: white core to violet. */
export const ARC = ["#ffffff", "#d8ecff", "#8fb8ff", "#6a6cff"];

/**
 * A splash where something hits water: a white hit, a crown of droplets
 * that arc out and plink back, a puff of mist, a flash of light.
 */
export function splash(e: Emitter, size: number) {
  const R = e.R;
  e.lights.add(0, -1, 6 + size * 10, "#cfefff", 0.55, 0.35);
  e.spawn(P.STAR, 0, -1, 0, 0, 0.22, "#ffffff", 1.4 + size * 1.5);
  const n = Math.round(6 + size * 14);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + R.range(-1.15, 1.15);
    const sp = R.range(40, 70 + size * 70);
    e.spawn(P.SPARK, R.range(-1, 1), -0.5, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.35, 0.7));
  }
  for (let i = 0; i < 2 + size * 3; i++) e.spawn(P.VAPOUR, R.range(-2, 2), -1, R.range(-8, 8), R.range(-14, -4), R.range(0.4, 0.8), "#e6f6ff", R.range(1.5, 2.5));
}

/** A lamp's light, drawn as pixelfx light: a soft pool, a hot core, and moths at night. */
export function lampGlow(fx: PixelFx, on: THREE.Object3D, level: () => number, color = "#ffc98a") {
  const c = hex(color);
  const moth = hex("#fff1cf");
  return fx.add({
    on,
    occlude: true,
    draw: (p, e) => {
      const k = level();
      if (k < 0.02) return;
      const fl = 0.94 + Math.sin(e.t * 23) * 0.03 + Math.sin(e.t * 9.7) * 0.03;
      p.glow(0, 0, 26, c, 0.16 * k * fl);
      p.glow(0, 0, 9, c, 0.42 * k * fl);
      p.glow(0, 0, 3, hex("#fff6e0"), 0.8 * k);
      for (let i = 0; i < 2; i++) {
        const a = e.t * (2.1 + i * 0.9) + i * 2;
        const x = Math.cos(a) * (4 + i * 2) + Math.sin(e.t * 7 + i) * 0.8;
        const y = 2 + Math.sin(a * 1.3) * (2.5 + i);
        if (Math.sin(e.t * 13 + i * 5) > -0.6) p.px(x, y, moth);
        p.light(x, y, c, 0.5 * k);
      }
    },
  });
}

/**
 * Fireflies, the pixelfx way: each glows up and fades on its own rhythm,
 * trails a little light and lights the grass beneath it.
 */
export function fireflies(fx: PixelFx, on: THREE.Object3D, anchors: [number, number, number][], night: () => number, n = 26, camera: () => THREE.Camera) {
  const base = Array.from({ length: n }, (_, i) => {
    const [ax, az, r] = anchors[i % anchors.length];
    const a = Math.random() * Math.PI * 2;
    const d = Math.sqrt(Math.random()) * r;
    return { x: ax + Math.cos(a) * d, y: 0.35 + Math.random() * 1.5, z: az + Math.sin(a) * d, ph: Math.random() * 100, sp: 0.6 + Math.random() * 0.8 };
  });
  const body = hex("#f3ff9a");
  const glow = hex("#c8ff5a");
  const pool = hex("#9fdc3a");
  const v = new THREE.Vector3();
  const s = { x: 0, y: 0, z: 0 };
  const g = { x: 0, y: 0, z: 0 };
  return fx.add({
    on,
    draw: (p, e) => {
      const k = night();
      if (k < 0.03) return;
      p.place(0, 0);
      const t = e.t;
      for (const f of base) {
        const lx = f.x + Math.sin(t * 0.4 * f.sp + f.ph) * 0.55;
        const ly = f.y + Math.sin(t * 0.9 * f.sp + f.ph * 2) * 0.3;
        const lz = f.z + Math.cos(t * 0.35 * f.sp + f.ph * 3) * 0.55;
        const pulse = Math.max(0, Math.sin(t * (0.7 + f.sp * 0.6) + f.ph)) ** 3 * k;
        if (pulse < 0.04) continue;
        fx.project(on, v.set(lx, ly, lz), camera(), s);
        fx.project(on, v.set(lx, 0.05, lz), camera(), g);
        p.glow(g.x, g.y, 5, pool, 0.12 * pulse);
        p.glow(s.x, s.y, 5, glow, 0.5 * pulse);
        p.dot(s.x, s.y, body, Math.min(1, pulse * 1.6));
        // a short trail of light behind it
        const tx = f.x + Math.sin((t - 0.12) * 0.4 * f.sp + f.ph) * 0.55;
        const tz = f.z + Math.cos((t - 0.12) * 0.35 * f.sp + f.ph * 3) * 0.55;
        fx.project(on, v.set(tx, ly, tz), camera(), g);
        p.light(g.x, g.y, glow, 0.35 * pulse);
      }
    },
  });
}
