import * as THREE from "three";

/** Seeded random numbers (mulberry32), so the world is the same on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Smooth value noise in [0, 1]. */
export function noise(x: number, z: number) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const u = fx * fx * (3 - 2 * fx);
  const v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export const fbm = (x: number, z: number) => noise(x, z) * 0.6 + noise(x * 2.1 + 5, z * 2.1 + 3) * 0.3 + noise(x * 4.3, z * 4.3) * 0.1;

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Shortest turn from angle a to angle b. */
export const angleDelta = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

type StdOptions = { rough?: number; metal?: number; flat?: boolean };

/**
 * A small toolbox for building the world: one shared unit cube scaled into
 * every box, materials cached by colour, and everything it hands out is
 * tracked so the world can be disposed in one call.
 */
export class Kit {
  private mats = new Map<string, THREE.MeshStandardMaterial>();
  private owned: { dispose(): void }[] = [];
  readonly unit: THREE.BoxGeometry;

  constructor() {
    this.unit = this.own(new THREE.BoxGeometry(1, 1, 1));
  }

  own<T extends { dispose(): void }>(thing: T): T {
    this.owned.push(thing);
    return thing;
  }

  std(color: THREE.ColorRepresentation, o: StdOptions = {}) {
    const key = `${new THREE.Color(color).getHexString()}|${o.rough ?? 0.9}|${o.metal ?? 0}|${o.flat ?? false}`;
    let m = this.mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.9, metalness: o.metal ?? 0, flatShading: o.flat ?? false });
      this.mats.set(key, m);
    }
    return m;
  }

  /** An unlit material for things that give off light. Not shared: callers change its colour. */
  glow(color: THREE.ColorRepresentation) {
    return this.own(new THREE.MeshBasicMaterial({ color }));
  }

  box(w: number, h: number, d: number, material: THREE.Material, x = 0, y = 0, z = 0, parent?: THREE.Object3D) {
    const m = new THREE.Mesh(this.unit, material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent?.add(m);
    return m;
  }

  dispose() {
    for (const m of this.mats.values()) m.dispose();
    for (const o of this.owned) o.dispose();
    this.mats.clear();
    this.owned = [];
  }
}

/** Draws a string bitmap ("X" = pixel) into a crisp texture. */
export function bitmapTexture(rows: string[], color: string) {
  const c = document.createElement("canvas");
  c.width = rows[0].length;
  c.height = rows.length;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = color;
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === "X" && ctx.fillRect(x, y, 1, 1)));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
