/** Where things are on an island, so actors know where they can walk and what stands on what. */

export type Obstacle = { x: number; z: number; r: number };
export type Ellipse = { x: number; z: number; rx: number; rz: number };
/** A raised, walkable rectangle such as a platform or a track bed. */
export type Rect = { x0: number; x1: number; z0: number; z1: number; h: number };

export type Layout = {
  /** Half the island's width. Everything lives in x, z ∈ [-half, half]. */
  half: number;
  obstacles: Obstacle[];
  water: Ellipse[];
  raised: Rect[];
};

export const inRect = (r: Rect, x: number, z: number, pad = 0) =>
  x > r.x0 - pad && x < r.x1 + pad && z > r.z0 - pad && z < r.z1 + pad;

export const ellipseValue = (e: Ellipse, x: number, z: number, pad = 0) =>
  ((x - e.x) / (e.rx + pad)) ** 2 + ((z - e.z) / (e.rz + pad)) ** 2;

export const inWater = (l: Layout, x: number, z: number, pad = 0) => l.water.some((e) => ellipseValue(e, x, z, pad) < 1);

export function groundY(l: Layout, x: number, z: number) {
  let y = 0;
  for (const r of l.raised) if (inRect(r, x, z)) y = Math.max(y, r.h);
  return y;
}

export function canPlant(l: Layout, x: number, z: number) {
  if (Math.abs(x) > l.half - 0.25 || Math.abs(z) > l.half - 0.25) return false;
  if (l.raised.some((r) => inRect(r, x, z, 0.12)) || inWater(l, x, z, 0.12)) return false;
  return !l.obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + 0.1);
}

/** The walkable spot nearest to (x, z). */
export function resolveSpot(l: Layout, x: number, z: number, pad = 0.3) {
  let px = Math.max(-l.half + 0.4, Math.min(l.half - 0.4, x));
  let pz = Math.max(-l.half + 0.4, Math.min(l.half - 0.4, z));
  for (const e of l.water) {
    if (ellipseValue(e, px, pz, pad) < 1) {
      const a = Math.atan2((pz - e.z) / e.rz, (px - e.x) / e.rx);
      px = e.x + Math.cos(a) * (e.rx + pad + 0.05);
      pz = e.z + Math.sin(a) * (e.rz + pad + 0.05);
    }
  }
  for (const o of l.obstacles) {
    const dx = px - o.x;
    const dz = pz - o.z;
    const d = Math.hypot(dx, dz);
    const min = o.r + pad;
    if (d < min) {
      if (d < 1e-4) px = o.x + min;
      else {
        px = o.x + (dx / d) * min;
        pz = o.z + (dz / d) * min;
      }
    }
  }
  return { x: px, z: pz };
}
